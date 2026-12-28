<?php

namespace App\Http\Controllers;

use App\Support\ProductPhotos;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AdminReturnController extends Controller
{
    public function getReturns(Request $request)
    {
        try {
            $query = DB::table('order_returns as r')
                ->join('orders as o', 'r.order_id', '=', 'o.id')
                ->whereNull('r.deleted_at')
                ->whereNull('o.deleted_at')
                ->select(
                    'r.id',
                    'r.order_id',
                    'r.product_id',
                    'r.order_item_id',
                    'r.quantity',
                    'r.product_name',
                    'r.status',
                    'r.reason',
                    'r.admin_notes',
                    'r.created_at',
                    'r.updated_at',
                    'o.order_number',
                    'o.customer_name'
                )
                ->orderByDesc('r.id');

            if ($request->filled('status')) {
                $query->where('r.status', $request->status);
            }

            if ($request->filled('search')) {
                $s = '%'.$request->search.'%';
                $query->where(function ($q) use ($s) {
                    $q->where('o.order_number', 'like', $s)
                        ->orWhere('o.customer_name', 'like', $s)
                        ->orWhere('r.product_name', 'like', $s);
                });
            }

            $returns = $query->paginate(min(max((int) $request->input('per_page', 30), 1), 200));

            return response()->json([
                'message' => 'Returns fetched',
                'returns' => $returns,
            ], 200);
        } catch (Exception $e) {
            Log::error('getReturns: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching returns'], 500);
        }
    }

    public function getReturn(int $id)
    {
        try {
            $row = DB::table('order_returns as r')
                ->join('orders as o', 'r.order_id', '=', 'o.id')
                ->leftJoin('order_items as oi', 'oi.id', '=', 'r.order_item_id')
                ->whereNull('r.deleted_at')
                ->whereNull('o.deleted_at')
                ->where('r.id', $id)
                ->select(
                    'r.*',
                    'oi.quantity as ordered_quantity',
                    'oi.unit_price_tzs',
                    'oi.color',
                    'o.order_number',
                    'o.customer_name',
                    'o.customer_email',
                    'o.customer_phone'
                )
                ->first();

            if (! $row) {
                return response()->json(['error' => 'Not found'], 404);
            }

            ProductPhotos::onLines([$row], 'product_image');

            return response()->json([
                'message' => 'Return fetched',
                'return' => $row,
            ], 200);
        } catch (Exception $e) {
            Log::error('getReturn: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching return'], 500);
        }
    }

    public function addReturn(Request $request)
    {
        try {
            $data = $request->validate([
                'order_id' => 'required|integer|exists:orders,id',
                'product_id' => 'nullable|integer|exists:products,id',
                'reason' => 'required|string|max:2000',
                'admin_notes' => 'nullable|string|max:2000',
            ]);

            $productName = null;
            if (! empty($data['product_id'])) {
                $productName = DB::table('products')->where('id', $data['product_id'])->value('name');
            }

            $id = DB::table('order_returns')->insertGetId([
                'order_id' => $data['order_id'],
                'product_id' => $data['product_id'] ?? null,
                'product_name' => $productName,
                'status' => 'pending',
                'reason' => $data['reason'],
                'admin_notes' => $data['admin_notes'] ?? null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json([
                'message' => 'Return recorded',
                'id' => $id,
            ], 201);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('addReturn: '.$e->getMessage());

            return response()->json(['error' => 'Error creating return'], 500);
        }
    }

    public function updateReturn(Request $request, int $id)
    {
        try {
            $exists = DB::table('order_returns')->whereNull('deleted_at')->where('id', $id)->exists();
            if (! $exists) {
                return response()->json(['error' => 'Not found'], 404);
            }

            $data = $request->validate([
                'status' => 'sometimes|string|in:pending,approved,rejected,completed',
                'reason' => 'sometimes|string|max:2000',
                'admin_notes' => 'nullable|string|max:2000',
                'product_id' => 'nullable|integer|exists:products,id',
            ]);

            if (isset($data['product_id'])) {
                $productName = $data['product_id']
                    ? DB::table('products')->where('id', $data['product_id'])->value('name')
                    : null;
                $data['product_name'] = $productName;
            }

            $data['updated_at'] = now();
            DB::table('order_returns')->where('id', $id)->update($data);

            return response()->json(['message' => 'Return updated'], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (Exception $e) {
            Log::error('updateReturn: '.$e->getMessage());

            return response()->json(['error' => 'Error updating return'], 500);
        }
    }

    public function deleteReturn(int $id)
    {
        try {
            $row = DB::table('order_returns')->whereNull('deleted_at')->where('id', $id)->first();
            if (! $row) {
                return response()->json(['error' => 'Not found'], 404);
            }

            DB::table('order_returns')->where('id', $id)->update([
                'deleted_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json(['message' => 'Return deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteReturn: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting return'], 500);
        }
    }
}
