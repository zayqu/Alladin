<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminPurchaseOrderController extends Controller
{
    public function getPurchaseOrders(Request $request)
    {
        try {
            $q = DB::table('purchase_orders as po')
                ->join('suppliers as s', 'po.supplier_id', '=', 's.id')
                ->whereNull('po.deleted_at')
                ->select(
                    'po.*',
                    's.company_name as supplier_name',
                    's.code as supplier_code'
                )
                ->orderByDesc('po.id');

            if ($request->filled('status')) {
                $q->where('po.status', $request->status);
            }
            if ($request->filled('search')) {
                $st = '%'.$request->search.'%';
                $q->where(function ($qq) use ($st) {
                    $qq->where('po.reference', 'like', $st)
                        ->orWhere('s.company_name', 'like', $st);
                });
            }

            $rows = $q->paginate(min(max((int) $request->input('per_page', 30), 1), 200));

            return response()->json(['message' => 'Purchase orders fetched', 'purchase_orders' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getPurchaseOrders: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching purchase orders'], 500);
        }
    }

    public function getPurchaseOrder(int $id)
    {
        try {
            $po = DB::table('purchase_orders as po')
                ->join('suppliers as s', 'po.supplier_id', '=', 's.id')
                ->whereNull('po.deleted_at')
                ->where('po.id', $id)
                ->select('po.*', 's.company_name as supplier_name', 's.email as supplier_email', 's.phone as supplier_phone')
                ->first();

            if (! $po) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $items = DB::table('purchase_order_items as pi')
                ->where('pi.purchase_order_id', $id)
                ->whereNull('pi.deleted_at')
                ->orderBy('pi.id')
                ->get();

            return response()->json([
                'message' => 'Purchase order fetched',
                'purchase_order' => $po,
                'items' => $items,
            ], 200);
        } catch (Exception $e) {
            Log::error('getPurchaseOrder: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching purchase order'], 500);
        }
    }

    public function addPurchaseOrder(Request $request)
    {
        try {
            $data = $request->validate([
                'supplier_id' => 'required|integer|exists:suppliers,id',
                'warehouse_id' => 'nullable|integer|exists:warehouses,id',
                'currency_id' => 'nullable|integer|exists:currencies,id',
                'status' => 'nullable|string|max:32|in:draft,ordered,partial,received,cancelled',
                'expected_date' => 'nullable|date',
                'notes' => 'nullable|string|max:5000',
                'items' => 'required|array|min:1',
                'items.*.product_id' => 'required|integer|exists:products,id',
                'items.*.quantity_ordered' => 'required|integer|min:1',
                'items.*.unit_cost_tzs' => 'required|numeric|min:0',
            ]);

            $po = DB::transaction(function () use ($data) {
                $subtotal = 0;
                $lines = [];
                foreach ($data['items'] as $row) {
                    $p = Product::query()->whereNull('deleted_at')->find($row['product_id']);
                    if (! $p) {
                        throw new \RuntimeException('Product not found');
                    }
                    $qty = (int) $row['quantity_ordered'];
                    $cost = (float) $row['unit_cost_tzs'];
                    $lineTotal = round($qty * $cost, 2);
                    $subtotal += $lineTotal;
                    $lines[] = [
                        'product' => $p,
                        'quantity_ordered' => $qty,
                        'unit_cost_tzs' => $cost,
                        'line_total_tzs' => $lineTotal,
                    ];
                }

                $tax = 0;
                $total = $subtotal + $tax;

                $order = PurchaseOrder::query()->create([
                    'reference' => null,
                    'supplier_id' => $data['supplier_id'],
                    'warehouse_id' => $data['warehouse_id'] ?? null,
                    'currency_id' => $data['currency_id'] ?? null,
                    'status' => $data['status'] ?? 'draft',
                    'subtotal_tzs' => $subtotal,
                    'tax_tzs' => $tax,
                    'total_tzs' => $total,
                    'ordered_at' => ($data['status'] ?? 'draft') !== 'draft' ? now() : null,
                    'expected_date' => $data['expected_date'] ?? null,
                    'notes' => $data['notes'] ?? null,
                ]);

                $ref = sprintf('PO-%s-%05d', date('Y'), $order->id);
                $order->reference = $ref;
                $order->save();

                foreach ($lines as $L) {
                    PurchaseOrderItem::query()->create([
                        'purchase_order_id' => $order->id,
                        'product_id' => $L['product']->id,
                        'product_name' => $L['product']->name,
                        'sku' => $L['product']->sku,
                        'quantity_ordered' => $L['quantity_ordered'],
                        'quantity_received' => 0,
                        'unit_cost_tzs' => $L['unit_cost_tzs'],
                        'line_total_tzs' => $L['line_total_tzs'],
                    ]);
                }

                return $order->fresh();
            });

            return response()->json(['message' => 'Purchase order created', 'purchase_order' => $po], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        } catch (Exception $e) {
            Log::error('addPurchaseOrder: '.$e->getMessage());

            return response()->json(['error' => 'Error creating purchase order'], 500);
        }
    }

    public function updatePurchaseOrder(Request $request, int $id)
    {
        try {
            $order = PurchaseOrder::query()->whereNull('deleted_at')->find($id);
            if (! $order) {
                return response()->json(['error' => 'Not found'], 404);
            }

            if ($order->status !== 'draft') {
                return response()->json(['error' => 'Only draft orders can be edited via this endpoint'], 422);
            }

            $data = $request->validate([
                'supplier_id' => 'sometimes|integer|exists:suppliers,id',
                'warehouse_id' => 'nullable|integer|exists:warehouses,id',
                'currency_id' => 'nullable|integer|exists:currencies,id',
                'status' => 'nullable|string|max:32|in:draft,ordered,partial,received,cancelled',
                'expected_date' => 'nullable|date',
                'notes' => 'nullable|string|max:5000',
                'items' => 'sometimes|array|min:1',
                'items.*.product_id' => 'required|integer|exists:products,id',
                'items.*.quantity_ordered' => 'required|integer|min:1',
                'items.*.unit_cost_tzs' => 'required|numeric|min:0',
            ]);

            DB::transaction(function () use ($order, $data) {
                foreach (['supplier_id', 'warehouse_id', 'currency_id', 'status', 'expected_date', 'notes'] as $f) {
                    if (array_key_exists($f, $data)) {
                        $order->{$f} = $data[$f];
                    }
                }

                if (! empty($data['items'])) {
                    DB::table('purchase_order_items')->where('purchase_order_id', $order->id)->delete();

                    $subtotal = 0;
                    foreach ($data['items'] as $row) {
                        $p = Product::query()->whereNull('deleted_at')->find($row['product_id']);
                        if (! $p) {
                            throw new \RuntimeException('Product not found');
                        }
                        $qty = (int) $row['quantity_ordered'];
                        $cost = (float) $row['unit_cost_tzs'];
                        $lineTotal = round($qty * $cost, 2);
                        $subtotal += $lineTotal;

                        PurchaseOrderItem::query()->create([
                            'purchase_order_id' => $order->id,
                            'product_id' => $p->id,
                            'product_name' => $p->name,
                            'sku' => $p->sku,
                            'quantity_ordered' => $qty,
                            'quantity_received' => 0,
                            'unit_cost_tzs' => $cost,
                            'line_total_tzs' => $lineTotal,
                        ]);
                    }

                    $order->subtotal_tzs = $subtotal;
                    $order->tax_tzs = 0;
                    $order->total_tzs = $subtotal;
                }

                if (isset($data['status']) && $data['status'] !== 'draft' && ! $order->ordered_at) {
                    $order->ordered_at = now();
                }

                $order->save();
            });

            return response()->json(['message' => 'Purchase order updated', 'purchase_order' => $order->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (\RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        } catch (Exception $e) {
            Log::error('updatePurchaseOrder: '.$e->getMessage());

            return response()->json(['error' => 'Error updating purchase order'], 500);
        }
    }

    public function deletePurchaseOrder(int $id)
    {
        try {
            $order = PurchaseOrder::query()->find($id);
            if (! $order) {
                return response()->json(['error' => 'Not found'], 404);
            }

            PurchaseOrderItem::query()->where('purchase_order_id', $id)->delete();
            $order->delete();

            return response()->json(['message' => 'Purchase order deleted'], 200);
        } catch (Exception $e) {
            Log::error('deletePurchaseOrder: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting purchase order'], 500);
        }
    }

    public function deletePurchaseOrdersBatch(Request $request)
    {
        $data = $request->validate([
            'purchase_order_ids' => 'required|array|list|max:500',
            'purchase_order_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = DB::transaction(function () use ($data) {
            PurchaseOrderItem::query()->whereIn('purchase_order_id', $data['purchase_order_ids'])->delete();

            return PurchaseOrder::query()->whereKey($data['purchase_order_ids'])->delete();
        });

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['purchase_order_ids']) - $deleted,
        ]);
    }
}
