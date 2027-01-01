<?php

namespace App\Http\Controllers;

use App\Services\OrderReturns;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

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

        $data = $request->validate([
            'order_item_id' => 'required|integer',
            'reason' => 'required|string|in:'.implode(',', self::REASONS),
            'quantity' => 'required|integer|min:1',
            'details' => 'required|string|min:5|max:1500',
        ]);

        try {
            OrderReturns::add($orderId, (int) $data['order_item_id'], (int) $data['quantity'],
                fn (object $item) => "{$data['reason']}, {$data['quantity']} of {$item->quantity} pieces: ".trim($data['details']), onlyOneOpen: true);
        } catch (ValidationException $e) {
            return response()->json(['error' => $e->validator->errors()->first()], 422);
        }

        return response()->json(['message' => 'Your report was sent.', 'problems' => self::forOrder($orderId)], 201);
    }

    /** What the customer may see: never the team's own notes. */
    public static function forOrder(int $orderId)
    {
        return DB::table('order_returns')->where('order_id', $orderId)->whereNull('deleted_at')
            ->orderByDesc('id')->get(['id', 'order_item_id', 'product_name', 'reason', 'status', 'created_at']);
    }
}
