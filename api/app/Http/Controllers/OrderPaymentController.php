<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentProof;
use App\Services\AzamPayGateway;
use App\Services\OrderActivityService;
use App\Services\OrderMoney;
use App\Services\OrderPaymentFulfillmentService;
use App\Services\OrderPaymentStarter;
use App\Services\OrderStock;
use App\Services\PayPalGateway;
use App\Support\CheckoutGateways;
use App\Support\OrderChanged;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class OrderPaymentController extends Controller
{
    /** Customer pays (or picks another way to pay) for their own unpaid order. */
    public function pay(Request $request, int $orderId, OrderPaymentStarter $starter): JsonResponse
    {
        $data = $request->validate(['payment_method' => 'required|string|max:64']);

        $order = Order::query()->whereNull('deleted_at')->where('user_id', $request->user()->id)->find($orderId);
        if (! $order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        if (! $order->waitsForPayment()) {
            return response()->json(['error' => 'This order is not waiting for payment'], 422);
        }

        if (! CheckoutGateways::isAvailable($data['payment_method'])) {
            return response()->json([
                'error' => 'This payment method is not available right now. Please choose another.',
                'code' => 'payment_method_unavailable',
            ], 422);
        }

        if (! CheckoutGateways::needsInstructions($data['payment_method']) && OrderMoney::part($order)) {
            return response()->json(['error' => 'A part of your money is in our bank account. Please send the rest the same way.'], 422);
        }

        try {
            if (! app(OrderStock::class)->renew($order)) {
                return response()->json([
                    'error' => 'These products are sold out now, so please do not pay. Message us and we will look for more.',
                    'code' => 'sold_out',
                ], 422);
            }

            return response()->json(['payment' => $starter->start($order, $data['payment_method'], $request->boolean('from_app'))]);
        } catch (OrderChanged $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        } catch (\Throwable $e) {
            // The cause is for us; a database message is never for a customer.
            Log::error('Payment could not start: '.$e->getMessage(), ['order_id' => $order->id]);

            return response()->json(['error' => OrderPaymentStarter::FAILED], 502);
        }
    }

    /** Customer changes their mind before paying. Stock and coupons only move on payment, so there is nothing to give back. */
    public function cancel(Request $request, int $orderId): JsonResponse
    {
        return DB::transaction(function () use ($request, $orderId) {
            $order = Order::query()->whereNull('deleted_at')->where('user_id', $request->user()->id)->lockForUpdate()->find($orderId);
            if (! $order) {
                return response()->json(['error' => 'Order not found'], 404);
            }

            if (! $order->waitsForPayment()) {
                return response()->json(['error' => 'This order can no longer be cancelled here. Please contact us.'], 422);
            }
            if (OrderMoney::part($order)) {
                return response()->json(['error' => 'A part of your money is already here. Write to us, and we give it back or finish the order with you.'], 422);
            }

            if (PaymentProof::where('order_id', $order->id)->where('status', 'sent')->exists()) {
                return response()->json(['error' => 'You told us that you paid. We check your payment first, so this order cannot be cancelled now.'], 422);
            }

            $order->update(['order_status' => 'cancelled']);
            OrderActivityService::log($order, 'order_status', 'pending_payment', 'cancelled', null, 'Cancelled by the customer', $request->user()->id);

            return response()->json(['message' => 'Order cancelled']);
        });
    }

    /** PayPal sends the customer back here after they approve; only then is the money taken. */
    public function payPalReturn(Request $request, PayPalGateway $payPal, OrderPaymentFulfillmentService $fulfillment)
    {
        $storefront = rtrim((string) config('app.storefront_url'), '/');
        $token = (string) $request->query('token');

        // The customer may have switched methods since: only the order's current PayPal session can be charged.
        $payment = $token === '' ? null : Payment::query()->where('provider', 'paypal')->where('external_reference', $token)->first();
        $order = $payment?->order;
        if (! $order) {
            return redirect()->away($storefront.'/account/orders');
        }

        $this->takePayPalPayment($order, $payment, $payPal, $fulfillment);

        return redirect()->away($request->boolean('app') ? rtrim((string) config('app.url'), '/').'/api/v1/app/payment-done' : $storefront.'/order-confirm/'.$order->id);
    }

    /** The customer approved in the PayPal window on the website, without leaving the page. */
    public function capturePayPal(Request $request, int $orderId, PayPalGateway $payPal, OrderPaymentFulfillmentService $fulfillment): JsonResponse
    {
        $order = Order::query()->whereNull('deleted_at')->where('user_id', $request->user()->id)->find($orderId);
        $payment = $order ? Payment::query()->where('order_id', $order->id)->where('provider', 'paypal')->first() : null;
        if (! $payment || blank($payment->external_reference)) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        $this->takePayPalPayment($order, $payment, $payPal, $fulfillment);

        return response()->json(['payment_status' => $order->fresh()->payment_status]);
    }

    /** Last page shown inside the phone app's payment window: hands the customer back to the app. */
    public function appPaymentDone()
    {
        return response(<<<'HTML'
            <!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Alladin</title></head>
            <body style="font-family:system-ui,sans-serif;text-align:center;padding:4rem 1.5rem">
            <p style="font-size:1.1rem">Returning to Alladin…</p>
            <a href="alladin://payment-done" style="display:inline-block;padding:.9rem 1.6rem;border-radius:.6rem;background:#1C1917;color:#fff;text-decoration:none">Back to Alladin</a>
            <script>location.replace('alladin://payment-done')</script></body></html>
            HTML);
    }

    private function takePayPalPayment(Order $order, Payment $payment, PayPalGateway $payPal, OrderPaymentFulfillmentService $fulfillment): void
    {
        // Nothing is taken for an order the customer has cancelled.
        if ($order->payment_status === 'pending' && $order->order_status !== 'cancelled') {
            try {
                $result = $payPal->capture((string) $payment->external_reference);
                $expected = (string) ($payment->raw_payload['session']['usd'] ?? '');

                if ($result['status'] === 'COMPLETED' && $result['order_number'] === $order->order_number && $result['usd'] !== null && $result['usd'] === $expected) {
                    $payment->update(['raw_payload' => array_merge($payment->raw_payload ?? [], ['paypal_capture_id' => $result['capture_id']])]);
                    $fulfillment->fulfillPaidOrder($order);
                } else {
                    $payment->recordError('paypal', 'PayPal has not completed this payment (status: '.($result['status'] ?? 'unknown').', capture: '.($result['capture_id'] ?? 'none').'). Check it in PayPal before shipping.');
                }
            } catch (\Throwable $e) {
                Log::error('PayPal capture failed: '.$e->getMessage(), ['order_id' => $order->id]);
                $payment->recordError('paypal', $e->getMessage());
            }
        }
    }

    /** AzamPay reports the result of a payment. Unsigned or wrongly signed calls are refused. */
    public function azamPayCallback(Request $request, AzamPayGateway $azamPay, OrderPaymentFulfillmentService $fulfillment): JsonResponse
    {
        try {
            $genuine = $azamPay->isConfigured() && $azamPay->isGenuineCallback($request->all());
        } catch (\Throwable $e) {
            Log::error('AzamPay callback check failed: '.$e->getMessage());

            return response()->json(['error' => 'Try again later'], 503);
        }

        if (! $genuine) {
            Log::warning('AzamPay callback refused: invalid signature');

            return response()->json(['error' => 'Invalid signature'], 403);
        }

        $order = Order::query()->where('order_number', (string) $request->input('utilityref'))->first();
        if (! $order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();
        $succeeded = strtolower((string) $request->input('transactionstatus')) === 'success';

        // The amount is not signed, so it can only ever stop a payment being accepted: when it is missing, too low, or not in shillings.
        $amount = $request->input('amount');
        $currency = strtoupper((string) $request->input('currency', 'TZS'));
        if ($succeeded && $order->payment_status !== 'paid' && (! is_numeric($amount) || (float) $amount < (float) $order->total_tzs || $currency !== 'TZS')) {
            $said = is_numeric($amount) ? $currency.' '.$amount : 'no amount';
            Log::error('AzamPay payment does not fit the order', ['order_id' => $order->id, 'said' => $said]);
            $payment->recordError('azampay', "AzamPay says paid, with {$said}. The order is TZS {$order->total_tzs}. Check it in AzamPay before shipping.");

            return response()->json(['message' => 'Received']);
        }

        if ($order->payment_status === 'refunded') {
            return response()->json(['message' => 'Received']);
        }

        if ($succeeded) {
            if ($order->payment_status !== 'paid') {
                $order->update(['payment_method' => 'azampay']);
                $payment->update(['provider' => 'azampay', 'external_reference' => (string) $request->input('externalreference')]);
                $fulfillment->fulfillPaidOrder($order);
            } elseif ($payment->external_reference !== (string) $request->input('externalreference')) {
                Log::error('Second payment received for a paid order', ['order_id' => $order->id]);
                $payment->recordError('azampay', 'A second payment arrived for this order. The customer may need a refund.');
            }
        } elseif ($order->payment_status !== 'paid' && $payment->provider === 'azampay') {
            $payment->update(['status' => 'failed']);
        }

        return response()->json(['message' => 'Received']);
    }
}
