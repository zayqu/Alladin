<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\WarehouseProduct;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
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
                'supplier_id' => ['required', 'integer', self::open('suppliers')],
                'warehouse_id' => ['nullable', 'integer', self::open('warehouses')],
                'currency_id' => 'nullable|integer|exists:currencies,id',
                'status' => 'nullable|string|in:draft,ordered',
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
                        self::refuse('One of the products is gone. Choose another.');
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

                self::fits($subtotal);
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
                        'sku' => (string) $L['product']->sku,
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

            $data = $request->validate([
                'supplier_id' => ['sometimes', 'integer', self::open('suppliers')],
                'warehouse_id' => ['nullable', 'integer', self::open('warehouses')],
                'currency_id' => 'nullable|integer|exists:currencies,id',
                'status' => 'nullable|string|in:draft,ordered',
                'expected_date' => 'nullable|date',
                'notes' => 'nullable|string|max:5000',
                'items' => 'sometimes|array|min:1',
                'items.*.product_id' => 'required|integer|exists:products,id',
                'items.*.quantity_ordered' => 'required|integer|min:1',
                'items.*.unit_cost_tzs' => 'required|numeric|min:0',
            ]);

            DB::transaction(function () use (&$order, $data) {
                $order = PurchaseOrder::query()->lockForUpdate()->findOrFail($order->id);
                if ($order->status !== 'draft') {
                    self::refuse('This order was already sent to the supplier, so it can no longer be changed.');
                }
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
                            self::refuse('One of the products is gone. Choose another.');
                        }
                        $qty = (int) $row['quantity_ordered'];
                        $cost = (float) $row['unit_cost_tzs'];
                        $lineTotal = round($qty * $cost, 2);
                        $subtotal += $lineTotal;

                        PurchaseOrderItem::query()->create([
                            'purchase_order_id' => $order->id,
                            'product_id' => $p->id,
                            'product_name' => $p->name,
                            'sku' => (string) $p->sku,
                            'quantity_ordered' => $qty,
                            'quantity_received' => 0,
                            'unit_cost_tzs' => $cost,
                            'line_total_tzs' => $lineTotal,
                        ]);
                    }

                    self::fits($subtotal);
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
        } catch (Exception $e) {
            Log::error('updatePurchaseOrder: '.$e->getMessage());

            return response()->json(['error' => 'Error updating purchase order'], 500);
        }
    }

    /** Only suppliers and warehouses that are in use can get a new order. */
    private static function open(string $table)
    {
        return Rule::exists($table, 'id')->whereNull('deleted_at')->where('is_active', true);
    }

    /**
     * POST /admin/receivePurchaseOrder/{id}: pieces that really arrived, counted by a person, per line. The status follows
     * from the count. `before` is what the page showed, so the same delivery sent twice is not counted twice.
     */
    public function receivePurchaseOrder(Request $request, int $id)
    {
        $data = $request->validate([
            'lines' => 'required|array|min:1|max:500',
            'lines.*.id' => 'required|integer|distinct',
            'lines.*.before' => 'required|integer|min:0',
            'lines.*.arrived' => 'required|integer|min:0',
            'add_to_stock' => 'required|boolean',
        ]);
        $order = DB::transaction(function () use ($id, $data) {
            $order = PurchaseOrder::query()->lockForUpdate()->findOrFail($id);
            if (! in_array($order->status, ['ordered', 'partial'], true)) {
                self::refuse($order->status === 'draft' ? 'This is still a draft. First mark it as ordered.' : 'Nothing more can arrive for this order.');
            }
            $items = PurchaseOrderItem::query()->where('purchase_order_id', $id)->orderBy('product_id')->lockForUpdate()->get()->keyBy('id');
            $came = collect($data['lines'])->keyBy('id')->filter(fn ($line) => $line['arrived'] > 0);
            if ($came->isEmpty()) {
                self::refuse('Write how many pieces arrived.');
            }
            foreach ($came as $itemId => $line) {
                $item = $items[$itemId] ?? null;
                if (! $item || $item->quantity_received !== (int) $line['before']) {
                    self::refuse('This order just changed. Load the page again and look at what arrived.');
                }
                $left = $item->quantity_ordered - $item->quantity_received;
                if ($line['arrived'] > $left) {
                    self::refuse("{$item->product_name}: only {$left} pieces were still to come. Write the extra pieces in a new order.");
                }
            }
            foreach ($items->only($came->keys()->all()) as $item) {
                $pieces = (int) $came[$item->id]['arrived'];
                $item->increment('quantity_received', $pieces);
                if ($order->warehouse_id) {
                    WarehouseProduct::query()->firstOrCreate(['warehouse_id' => $order->warehouse_id, 'product_id' => $item->product_id], ['quantity' => 0])->increment('quantity', $pieces);
                }
                if ($data['add_to_stock']) {
                    Product::withTrashed()->whereKey($item->product_id)->increment('stock_quantity', $pieces);
                }
            }
            $all = $items->every(fn (PurchaseOrderItem $item) => $item->quantity_received >= $item->quantity_ordered);
            $order->update(['status' => $all ? 'received' : 'partial', 'received_at' => $all ? now() : null]);
            Log::info('Purchase order received', ['purchase_order_id' => $id, 'by_user_id' => request()->user()?->id, 'pieces' => $came->map(fn ($line) => $line['arrived'])->all(), 'added_to_stock' => $data['add_to_stock']]);

            return $order;
        });

        return response()->json(['message' => $order->status === 'received' ? 'Everything arrived' : 'Saved. The rest is still to come', 'purchase_order' => $order]);
    }

    /** POST /admin/endPurchaseOrder/{id}: nothing more will come. What arrived stays counted. */
    public function endPurchaseOrder(int $id)
    {
        $order = DB::transaction(function () use ($id) {
            $order = PurchaseOrder::query()->lockForUpdate()->findOrFail($id);
            if (! in_array($order->status, ['ordered', 'partial'], true)) {
                self::refuse('Only an order that is on its way can be ended.');
            }
            $order->update(['status' => $order->status === 'partial' ? 'closed' : 'cancelled']);

            return $order;
        });

        return response()->json(['message' => $order->status === 'closed' ? 'Ended. What arrived stays counted' : 'Order cancelled', 'purchase_order' => $order]);
    }

    private static function fits(float $total): void
    {
        if ($total > Order::MOST_TZS) {
            self::refuse('This total is higher than one order can be. Check the prices and quantities.');
        }
    }

    /** Orders of which pieces arrived stay in the books. */
    private static function removable()
    {
        return PurchaseOrder::query()->whereDoesntHave('items', fn ($q) => $q->where('quantity_received', '>', 0));
    }

    private static function refuse(string $why): never
    {
        throw ValidationException::withMessages(['lines' => $why]);
    }

    public function deletePurchaseOrder(int $id)
    {
        try {
            $order = PurchaseOrder::query()->find($id);
            if (! $order) {
                return response()->json(['error' => 'Not found'], 404);
            }

            if (! self::removable()->whereKey($id)->exists()) {
                return response()->json(['error' => 'Pieces of this order arrived, so it stays in the books.'], 422);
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
            $ids = self::removable()->whereKey($data['purchase_order_ids'])->pluck('id');
            PurchaseOrderItem::query()->whereIn('purchase_order_id', $ids)->delete();

            return PurchaseOrder::query()->whereKey($ids)->delete();
        });

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['purchase_order_ids']) - $deleted,
        ]);
    }
}
