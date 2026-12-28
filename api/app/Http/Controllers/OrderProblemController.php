<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Customers report a problem or ask to return items; the team answers in Admin → Orders → Returns. */
class OrderProblemController extends Controller
{
    private const REASONS = ['Damaged', 'Missing pieces', 'Wrong item', 'Not as described', 'No longer needed', 'Something else'];

    public function report(Request $request, int $orderId)
    {
        $order = DB::table('orders')->where('id', $orderId)->where('user_id', $request->user()->id)->whereNull('deleted_at')->first();
        if (! $order) {
            return response()->json(['error' => 'Order not found'], 404);
        }
        if (! in_array($order->order_status, ['shipped', 'delivered'], true)) {
            return response()->json(['error' => 'You can report a problem once the order has been shipped.'], 422);
        }

        $data = $request->validate([
            'order_item_id' => 'required|integer',
            'reason' => 'required|string|in:'.implode(',', self::REASONS),
            'quantity' => 'required|integer|min:1',
            'details' => 'required|string|min:5|max:1500',
        ]);

        $item = DB::table('order_items')->where('order_id', $orderId)->where('id', $data['order_item_id'])->first();
        if (! $item) {
            return response()->json(['error' => 'This item is not in the order.'], 422);
        }
        if ($data['quantity'] > $item->quantity) {
            return response()->json(['error' => "You ordered {$item->quantity} of this item."], 422);
        }

        $name = Str::limit($item->product_name, 185, '…');

        return DB::transaction(function () use ($orderId, $item, $data, $name) {
            // Holding the order makes a double tap wait, then find the first report.
            DB::table('orders')->where('id', $orderId)->lockForUpdate()->first();
            $reports = DB::table('order_returns')->where('order_item_id', $item->id)->whereNull('deleted_at')->where('status', '!=', 'rejected')->get(['status', 'quantity']);
            if ($reports->contains('status', 'pending')) {
                return response()->json(['error' => 'You already reported this item. We are looking at it.'], 422);
            }
            $left = $item->quantity - (int) $reports->sum('quantity');
            if ($data['quantity'] > $left) {
                return response()->json(['error' => $left > 0 ? "You already reported some of these. You can report {$left} more." : 'You already reported all pieces of this item.'], 422);
            }

            DB::table('order_returns')->insert([
                'order_id' => $orderId,
                'order_item_id' => $item->id,
                'quantity' => $data['quantity'],
                'product_id' => $item->product_id,
                'product_name' => $name,
                'status' => 'pending',
                'reason' => "{$data['reason']}, {$data['quantity']} of {$item->quantity} pieces: ".trim($data['details']),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return response()->json(['message' => 'Your report was sent.', 'problems' => self::forOrder($orderId)], 201);
        });
    }

    /** What the customer may see: never the team's own notes. */
    public static function forOrder(int $orderId)
    {
        return DB::table('order_returns')->where('order_id', $orderId)->whereNull('deleted_at')
            ->orderByDesc('id')->get(['id', 'order_item_id', 'product_name', 'reason', 'status', 'created_at']);
    }
}
