<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\OrderReturns;
use App\Support\ProductPhotos;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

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

    /** POST /admin/addReturn: a return that staff writes down, by the same rules as a report from the customer. */
    public function addReturn(Request $request)
    {
        $data = $request->validate([
            'order_id' => 'required|integer|exists:orders,id',
            'order_item_id' => 'required|integer',
            'quantity' => 'required|integer|min:1',
            'reason' => 'required|string|max:2000',
            'admin_notes' => 'nullable|string|max:2000',
        ]);
        $id = OrderReturns::add((int) $data['order_id'], (int) $data['order_item_id'], (int) $data['quantity'], fn () => trim($data['reason']), $data['admin_notes'] ?? null, $request->user()->id);

        return response()->json(['message' => 'Return recorded', 'id' => $id], 201);
    }

    /** PUT /admin/updateReturn/{id}. The product never changes: a wrong line is deleted and written again. */
    public function updateReturn(Request $request, int $id)
    {
        OrderReturns::change($id, $request->validate([
            'status' => 'sometimes|string|in:pending,approved,rejected,completed',
            'reason' => 'sometimes|string|max:2000',
            'admin_notes' => 'nullable|string|max:2000',
            'quantity' => 'sometimes|integer|min:1',
        ]), $request->user()->id);

        return response()->json(['message' => 'Return updated'], 200);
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
            if ($order = Order::find($row->order_id)) {
                OrderReturns::log($order, (string) $row->product_name, $row->quantity, $row->status, 'deleted', request()->user()?->id);
            }

            return response()->json(['message' => 'Return deleted'], 200);
        } catch (Exception $e) {
            Log::error('deleteReturn: '.$e->getMessage());

            return response()->json(['error' => 'Error deleting return'], 500);
        }
    }
}
