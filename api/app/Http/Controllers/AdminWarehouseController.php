<?php

namespace App\Http\Controllers;

use App\Models\Warehouse;
use App\Models\WarehouseProduct;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminWarehouseController extends Controller
{
    public function getWarehouses(Request $request)
    {
        try {
            $page = Warehouse::query()
                ->orderBy('sort_order')
                ->orderBy('name')
                ->paginate(min(max((int) $request->input('per_page', 50), 1), 200));

            $page->getCollection()->transform(function (Warehouse $w) {
                $w->sku_count = (int) DB::table('warehouse_product')
                    ->where('warehouse_id', $w->id)
                    ->distinct()
                    ->count('product_id');
                $w->total_quantity = (int) DB::table('warehouse_product')
                    ->where('warehouse_id', $w->id)
                    ->sum('quantity');

                return $w;
            });

            return response()->json(['message' => 'Warehouses fetched', 'warehouses' => $page], 200);
        } catch (Exception $e) {
            Log::error('getWarehouses: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching warehouses'], 500);
        }
    }

    public function getWarehouse(int $id)
    {
        try {
            $w = Warehouse::query()->find($id);
            if (! $w) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $w->sku_count = (int) DB::table('warehouse_product')
                ->where('warehouse_id', $w->id)
                ->distinct()
                ->count('product_id');
            $w->total_quantity = (int) DB::table('warehouse_product')
                ->where('warehouse_id', $w->id)
                ->sum('quantity');

            return response()->json(['message' => 'Warehouse fetched', 'warehouse' => $w], 200);
        } catch (Exception $e) {
            Log::error('getWarehouse: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching warehouse'], 500);
        }
    }

    public function addWarehouse(Request $request)
    {
        try {
            $data = $request->validate([
                'code' => 'required|string|max:32|unique:warehouses,code',
                'name' => 'required|string|max:191',
                'phone' => 'nullable|string|max:32',
                'address_line' => 'nullable|string|max:500',
                'city' => 'nullable|string|max:128',
                'region' => 'nullable|string|max:128',
                'country' => 'nullable|string|max:128',
                'is_active' => 'boolean',
                'sort_order' => 'nullable|integer|min:0|max:65000',
            ]);

            $w = Warehouse::query()->create(array_merge($data, [
                'country' => $data['country'] ?? 'Tanzania',
                'is_active' => $data['is_active'] ?? true,
                'sort_order' => $data['sort_order'] ?? 0,
            ]));

            return response()->json(['message' => 'Warehouse created', 'warehouse' => $w], 201);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('addWarehouse: '.$e->getMessage());

            return response()->json(['error' => 'Error creating warehouse'], 500);
        }
    }

    public function updateWarehouse(Request $request, int $id)
    {
        try {
            $w = Warehouse::query()->find($id);
            if (! $w) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'code' => ['sometimes', 'string', 'max:32', Rule::unique('warehouses', 'code')->ignore($id)],
                'name' => 'sometimes|string|max:191',
                'phone' => 'nullable|string|max:32',
                'address_line' => 'nullable|string|max:500',
                'city' => 'nullable|string|max:128',
                'region' => 'nullable|string|max:128',
                'country' => 'nullable|string|max:128',
                'is_active' => 'boolean',
                'sort_order' => 'nullable|integer|min:0|max:65000',
            ]);

            $w->fill($data);
            $w->save();

            return response()->json(['message' => 'Warehouse updated', 'warehouse' => $w->fresh()], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('updateWarehouse: '.$e->getMessage());

            return response()->json(['error' => 'Error updating warehouse'], 500);
        }
    }

    public function deleteWarehouse(int $id)
    {
        try {
            $w = Warehouse::query()->find($id);
            if (! $w) {
                return response()->json(['error' => 'Not found'], 404);
            }

            DB::table('warehouse_product')->where('warehouse_id', $id)->delete();
            $w->delete();

            return response()->json(['message' => 'Warehouse deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteWarehouse: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting warehouse'], 500);
        }
    }

    public function getWarehouseStock(int $warehouseId)
    {
        try {
            $rows = DB::table('warehouse_product as wp')
                ->join('products as p', 'wp.product_id', '=', 'p.id')
                ->where('wp.warehouse_id', $warehouseId)
                ->whereNull('p.deleted_at')
                ->select(
                    'wp.id',
                    'wp.warehouse_id',
                    'wp.product_id',
                    'wp.quantity',
                    'wp.reorder_level',
                    'p.name as product_name',
                    'p.sku'
                )
                ->orderBy('p.name')
                ->get();

            return response()->json(['message' => 'Stock rows fetched', 'stock' => $rows], 200);
        } catch (Exception $e) {
            Log::error('getWarehouseStock: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching stock'], 500);
        }
    }

    public function putWarehouseStock(Request $request)
    {
        try {
            $data = $request->validate([
                'warehouse_id' => 'required|integer|exists:warehouses,id',
                'product_id' => 'required|integer|exists:products,id',
                'quantity' => 'required|integer|min:0',
                'reorder_level' => 'nullable|integer|min:0',
            ]);

            WarehouseProduct::query()->updateOrCreate(
                [
                    'warehouse_id' => $data['warehouse_id'],
                    'product_id' => $data['product_id'],
                ],
                [
                    'quantity' => $data['quantity'],
                    'reorder_level' => $data['reorder_level'] ?? null,
                ]
            );

            return response()->json(['message' => 'Stock saved'], 200);
        } catch (ValidationException $e) {
            return response()->json(['message' => 'Validation failed', 'errors' => $e->errors()], 422);
        } catch (Exception $e) {
            Log::error('putWarehouseStock: '.$e->getMessage());

            return response()->json(['error' => 'Error saving stock'], 500);
        }
    }

    public function deleteWarehousesBatch(Request $request)
    {
        $data = $request->validate([
            'warehouse_ids' => 'required|array|list|max:500',
            'warehouse_ids.*' => 'required|integer|min:1|distinct',
        ]);

        $deleted = DB::transaction(function () use ($data) {
            DB::table('warehouse_product')->whereIn('warehouse_id', $data['warehouse_ids'])->delete();

            return Warehouse::query()->whereKey($data['warehouse_ids'])->delete();
        });

        return response()->json([
            'deleted_count' => $deleted,
            'unavailable_count' => count($data['warehouse_ids']) - $deleted,
        ]);
    }
}
