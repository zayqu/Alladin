<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use Illuminate\Support\Facades\DB;

class OrderPaymentFulfillmentService
{
    /** Mark order paid, complete payment row, reduce stock, count coupon — idempotent. */
    public function fulfillPaidOrder(Order $order, Payment $verifiedPayment): bool
    {
        return DB::transaction(function () use ($order, $verifiedPayment) {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            $payment = Payment::query()->lockForUpdate()->findOrFail($verifiedPayment->id);
            if ((int) $payment->order_id !== (int) $order->id
                || $payment->provider !== $order->payment_method
                || $payment->external_reference !== $verifiedPayment->external_reference
                || $payment->amount_tzs !== $order->total_tzs) {
                throw new \RuntimeException('Payment reconciliation required.');
            }

            // A distinct verified receipt is recorded, but never fulfils an
            // already-paid order again. Multiple receipts require reconciliation.
            if ($payment->status !== 'completed') {
                $payment->update(['status' => 'completed']);
            }

            if ($order->payment_status === 'paid') {
                return false;
            }

            $order->update([
                'payment_status' => 'paid',
                'order_status' => 'awaiting_fulfillment',
            ]);

            foreach ($order->items()->get() as $item) {
                Product::where('id', $item->product_id)->decrement('stock_quantity', $item->quantity);
            }

            if ($order->coupon_id) {
                Coupon::where('id', $order->coupon_id)->increment('usage_count');
            }

            $this->clearCartForOrder($order, $payment);

            return true;
        });
    }

    private function clearCartForOrder(Order $order, Payment $payment): void
    {
        if ($order->user_id) {
            $cart = Cart::where('user_id', $order->user_id)->first();
            if ($cart) {
                CartItem::where('cart_id', $cart->id)->delete();
            }

            return;
        }

        $token = $payment?->raw_payload['guest_cart_token'] ?? null;
        if (! $token) {
            return;
        }

        $cart = Cart::where('guest_token', $token)->first();
        if ($cart) {
            CartItem::where('cart_id', $cart->id)->delete();
        }
    }
}
