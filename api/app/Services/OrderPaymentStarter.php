<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use App\Support\CheckoutGateways;
use App\Support\OrderChanged;
use App\Support\OrderedCartLines;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/** Starts payment for a pending order, moving on to the next available method when one fails. */
class OrderPaymentStarter
{
    public const FAILED = 'We could not start payment. Your order is saved — please try again later or contact us with your order number.';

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

            $this->save($order, $payment, $code, $session);

            if (! $service) {
                // With no payment page to come back from, the order itself completes checkout.
                OrderedCartLines::remove($payment);
                // Once per order, also when the customer opens the bank details again.
                if (! ($payment->raw_payload['owner_told'] ?? false)) {
                    OrderMailer::queue($order->id, OrderMailer::INVOICE);
                    OrderMailer::queue($order->id, OrderMailer::OWNER_NEW);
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

        throw new \RuntimeException(self::FAILED);
    }

    /** The payment company may answer slowly. An order that was cancelled or paid in the meantime stays as it is. */
    private function save(Order $order, Payment $payment, string $code, ?array $session): void
    {
        DB::transaction(function () use ($order, $payment, $code, $session) {
            $order->setRawAttributes(Order::query()->lockForUpdate()->findOrFail($order->id)->getAttributes(), true);
            if (! $order->waitsForPayment()) {
                throw new OrderChanged;
            }
            $order->update(['payment_method' => $code, 'payment_status' => 'pending']);
            $payment->refresh();
            $kept = $payment->raw_payload ?? [];
            // An earlier payment page may still be open somewhere: its reference is never lost.
            if (filled($payment->external_reference)) {
                $kept['earlier'][] = ['provider' => $payment->provider, 'reference' => $payment->external_reference, 'replaced_at' => now()->toIso8601String()];
            }
            $payment->update([
                'provider' => $code,
                'status' => 'pending',
                'external_reference' => $session['order_tracking_id'] ?? null,
                'raw_payload' => array_merge($kept, $session ? ['session' => $session['raw'] ?? []] : []),
            ]);
        });
    }
}
