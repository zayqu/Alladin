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
    public function fulfillPaidOrder(Order $order, bool $clearCart = true): bool
    {
        return DB::transaction(function () use ($order, $clearCart) {
            $order->setRawAttributes(Order::query()->lockForUpdate()->findOrFail($order->id)->getAttributes(), true);

            if ($order->payment_status === 'paid') {
                return false;
            }

            $order->update([
                'payment_status' => 'paid',
                'order_status' => 'awaiting_fulfillment',
            ]);

            Payment::query()
                ->where('order_id', $order->id)
                ->whereNull('deleted_at')
                ->update(['status' => 'completed']);

            foreach ($order->items()->get() as $item) {
                Product::where('id', $item->product_id)->decrement('stock_quantity', $item->quantity);
            }

            if ($order->coupon_id) {
                Coupon::where('id', $order->coupon_id)->increment('usage_count');
            }

            if ($clearCart) {
                $this->clearCartForOrder($order);
            }

            return true;
        });
    }

    private function clearCartForOrder(Order $order): void
    {
        if ($order->user_id) {
            $cart = Cart::where('user_id', $order->user_id)->first();
            if ($cart) {
                CartItem::where('cart_id', $cart->id)->delete();
            }

            return;
        }

        $payment = Payment::query()
            ->where('order_id', $order->id)
            ->whereNull('deleted_at')
            ->first();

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
