<?php

namespace App\Services;

use App\Models\Order;
use App\Models\ShippingQuote;
use App\Support\ShippingChoice;
use Illuminate\Validation\ValidationException;

/**
 * Which step an order may go to. Every place where staff changes the status goes through here:
 * nothing is prepared before the goods are paid, and nothing leaves before everything is settled.
 */
class OrderMoves
{
    private const LEFT = ['shipped', 'delivered'];

    private const NO_GOODS = 'These goods are made or bought for this customer. First say that all pieces are here and checked.';

    /** Why the goods may not leave yet, in words for the staff. Null when they may. Keep it equal to ShippingQuotes::readyToShip. */
    public static function dispatchProblem(Order $order): ?string
    {
        return match (true) {
            $order->payment_status !== 'paid' => 'This order is not paid. Mark the payment first, once the money is in your account.',
            $order->waitsForGoods() => self::NO_GOODS,
            (bool) $order->stock_short => 'There are not enough pieces for this order. Get them first, then press “Take the pieces now”.',
            $order->shipping_by === ShippingChoice::OWN_AGENT, (float) $order->shipping_fee_tzs > 0,
            ShippingQuote::where('order_id', $order->id)->where('status', 'paid')->exists() => null,
            default => 'Shipping is not paid yet. Send the customer a shipping price and mark it as paid first.',
        };
    }

    /** Sets the new status on the locked order, or explains why it cannot. The caller saves it. */
    public static function to(Order $order, string $to): void
    {
        $from = $order->order_status;
        if ($from === $to) {
            return;
        }
        $problem = match (true) {
            $from === 'refunded' || $order->payment_status === 'refunded' => 'This order was refunded. Its status can no longer be changed.',
            $to === 'cancelled' => null,
            $order->dispatched_at && $from !== 'shipped' && ! in_array($to, self::LEFT, true) => 'These goods have already left. If that is a mistake, choose Shipped first.',
            $to === 'pending_payment' => $order->payment_status === 'paid' ? 'This order is already paid.' : null,
            $order->payment_status !== 'paid' => 'This order is not paid. Mark the payment first, once the money is in your account.',
            $to !== 'awaiting_fulfillment' && $order->waitsForGoods() => self::NO_GOODS,
            ! in_array($to, self::LEFT, true) || $order->dispatched_at => null,
            $from === 'cancelled' => 'This order was cancelled. Set it back to preparing first, so its pieces are taken from the stock again.',
            default => self::dispatchProblem($order),
        };
        if ($problem) {
            throw ValidationException::withMessages(['order_status' => $problem]);
        }

        $order->order_status = $to;
        if ($to === 'cancelled') {
            ShippingQuotes::close($order);
        }
        if (in_array($to, self::LEFT, true)) {
            $order->dispatched_at ??= now();
        } elseif ($from === 'shipped' && $to !== 'cancelled') {
            // Marked as shipped by mistake.
            $order->dispatched_at = null;
        }
    }
}
