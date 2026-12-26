<?php

namespace App\Services;

use App\Mail\OrderConfirmationMail;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Support\CheckoutGateways;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class OrderPaymentFulfillmentService
{
    /** Mark order paid, complete payment row, reduce stock, count coupon — idempotent. */
    public function fulfillPaidOrder(Order $order, bool $clearCart = true): bool
    {
        $justPaid = DB::transaction(function () use ($order, $clearCart) {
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

        // Outside the transaction: if sending somehow failed partway, the order is still
        // correctly paid, and this never gets a second chance to double-send on retry.
        if ($justPaid) {
            $this->sendConfirmationEmail($order);
            // A bank transfer is marked paid by the owner, who knows already.
            if (! CheckoutGateways::needsInstructions((string) $order->payment_method)) {
                OwnerOrderAlert::send($order);
            }
        }

        return $justPaid;
    }

    /**
     * The receipt, or with bank details the invoice to pay.
     * Best-effort — a mail hiccup must never undo or fail an order or an already-confirmed payment.
     */
    public function sendConfirmationEmail(Order $order, ?string $bankDetails = null): void
    {
        // customer_email is normally the account's own email (the checkout form pre-fills it), but
        // fall back to the account directly in case that field was ever cleared before submitting.
        $to = $order->customer_email ?: $order->guest_email ?: ($order->user_id ? User::find($order->user_id)?->email : null);
        if (! $to) {
            return;
        }

        try {
            $currency = DB::table('currencies')->where('id', $order->currency_id)->first();

            if (config('mail.default') === 'log') {
                config(['mail.default' => 'sendmail']);
            }

            Mail::to($to)->send(new OrderConfirmationMail(
                $order,
                $currency?->code ?? 'TZS',
                $currency?->symbol ?: ($currency?->code ?? 'TZS'),
                $bankDetails
            ));
        } catch (\Throwable $e) {
            Log::error('Order confirmation email failed: '.$e->getMessage(), ['order_id' => $order->id]);
        }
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
