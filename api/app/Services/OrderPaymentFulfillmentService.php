<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentProof;
use App\Support\CheckoutGateways;
use App\Support\OrderedCartLines;
use Illuminate\Support\Facades\DB;

class OrderPaymentFulfillmentService
{
    /** Mark order paid, complete payment row, reduce stock, count coupon, send the receipt — idempotent. */
    public function fulfillPaidOrder(Order $order, bool $clearCart = true): bool
    {
        $justPaid = DB::transaction(function () use ($order, $clearCart) {
            $order->setRawAttributes(Order::query()->lockForUpdate()->findOrFail($order->id)->getAttributes(), true);

            if ($order->payment_status === 'paid') {
                return false;
            }

            // Money for an order that ended meanwhile: it is written down, but nothing is packed until a person decides.
            if (in_array($order->order_status, ['cancelled', 'refunded'], true)) {
                $order->update(['payment_status' => 'paid']);
                $payment = Payment::query()->where('order_id', $order->id)->first();
                $payment?->update(['status' => 'completed']);
                $payment?->recordError((string) $payment->provider, 'The money came after this order was cancelled. Give it back, or open the order again.');

                return false;
            }

            // Before any other read, see OrderStock::lockFree.
            $firstTime = ! $order->stock_short && $order->items()->where('stock_taken', '>', 0)->lockForUpdate()->doesntExist();
            app(OrderStock::class)->take($order);

            $order->update([
                'payment_status' => 'paid',
                'order_status' => in_array($order->order_status, ['processing', 'shipped', 'delivered'], true) ? $order->order_status : 'awaiting_fulfillment',
            ]);

            Payment::query()
                ->where('order_id', $order->id)
                ->whereNull('deleted_at')
                ->update(['status' => 'completed']);

            PaymentProof::where('order_id', $order->id)->where('status', 'sent')->update(['status' => 'confirmed', 'answered_at' => now()]);

            if ($firstTime && $order->coupon_id) {
                Coupon::where('id', $order->coupon_id)->increment('usage_count');
            }

            if ($clearCart) {
                OrderedCartLines::remove(Payment::query()->where('order_id', $order->id)->first());
            }

            return true;
        });

        if ($justPaid) {
            OrderMailer::queue($order->id, OrderMailer::RECEIPT);
            CustomerNotices::paid($order);
            // A bank transfer is marked paid by the owner, who knows already.
            if (! CheckoutGateways::needsInstructions((string) $order->payment_method)) {
                OrderMailer::queue($order->id, OrderMailer::OWNER_PAID);
            }
        }

        return $justPaid;
    }
}
