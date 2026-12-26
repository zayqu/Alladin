<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Order;
use App\Models\Payment;
use App\Support\CheckoutGateways;
use Illuminate\Support\Facades\Log;

/** Starts payment for a pending order, moving on to the next available method when one fails. */
class OrderPaymentStarter
{
    /**
     * @return array{method: string, checkout_url: ?string, paypal_order_id: ?string, instructions: ?string, switched_from: ?string}
     */
    public function start(Order $order, string $preferred, bool $fromApp = false): array
    {
        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();

        foreach (CheckoutGateways::attemptOrder($preferred) as $code) {
            $service = CheckoutGateways::service($code);
            $session = null;

            if ($service) {
                try {
                    $session = $service instanceof PayPalGateway ? $service->submitOrder($order, $fromApp) : $service->submitOrder($order);
                    if (empty($session['redirect_url'])) {
                        throw new \RuntimeException('No payment link was returned.');
                    }
                } catch (\Throwable $e) {
                    Log::error("Payment start failed ({$code}): ".$e->getMessage(), ['order_id' => $order->id]);
                    $payment->recordError($code, $e->getMessage());

                    continue;
                }
            }

            $order->update(['payment_method' => $code, 'payment_status' => 'pending', 'order_status' => 'pending_payment']);
            $payment->update([
                'provider' => $code,
                'status' => 'pending',
                'external_reference' => $session['order_tracking_id'] ?? null,
                'raw_payload' => array_merge($payment->raw_payload ?? [], $session ? ['session' => $session['raw'] ?? []] : []),
            ]);

            if (! $service) {
                $this->clearCart($order);
                // Once per order, also when the customer opens the bank details again.
                if (! ($payment->raw_payload['owner_told'] ?? false)) {
                    app(OrderPaymentFulfillmentService::class)->sendConfirmationEmail($order, CheckoutGateways::instructions($code));
                    OwnerOrderAlert::send($order);
                    $payment->update(['raw_payload' => array_merge($payment->raw_payload ?? [], ['owner_told' => true])]);
                }
            }

            return [
                'method' => $code,
                'checkout_url' => $session['redirect_url'] ?? null,
                'paypal_order_id' => $code === 'paypal' ? $session['order_tracking_id'] : null,
                'instructions' => $service ? null : CheckoutGateways::instructions($code),
                'switched_from' => $code === $preferred ? null : $preferred,
            ];
        }

        throw new \RuntimeException('We could not start payment. Your order is saved — please try again later or contact us with your order number.');
    }

    /** With no payment page to come back from, the order itself completes checkout. */
    private function clearCart(Order $order): void
    {
        $cart = $order->user_id ? Cart::where('user_id', $order->user_id)->first() : null;
        if ($cart) {
            CartItem::where('cart_id', $cart->id)->delete();
        }
    }
}
