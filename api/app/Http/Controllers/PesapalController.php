<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Services\CheckoutGateways;
use App\Services\PesapalGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class PesapalController extends Controller
{
    public function __construct(
        private readonly PesapalGateway $pesapal,
    ) {}

    /** Start or restart Pesapal checkout for a pending order. */
    public function resumePayment(Request $request, int $orderId): JsonResponse
    {
        $order = Order::query()->whereNull('deleted_at')->find($orderId);
        if (! $order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        if ($order->payment_method !== 'pesapal') {
            return response()->json(['error' => 'This order does not use Pesapal'], 422);
        }

        if ($order->payment_status === 'paid') {
            return response()->json(['error' => 'This order is already paid'], 422);
        }

        if (! $this->canResumeOrder($request, $order)) {
            return response()->json(['error' => 'You are not allowed to pay for this order'], 403);
        }

        if (! $this->pesapal->isConfigured() || ! app(CheckoutGateways::class)->sandboxSafe()) {
            return response()->json([
                'error' => 'Pesapal is not configured. Contact the store to complete payment.',
            ], 503);
        }

        // Preserve the original attempt even if new Pesapal checkout is disabled.
        // An ambiguous start must be reconciled before creating another charge.
        $reservation = DB::transaction(function () use ($order) {
            $locked = Order::query()->lockForUpdate()->findOrFail($order->id);
            $rows = Payment::query()->where('order_id', $locked->id)
                ->where('provider', 'pesapal')->lockForUpdate()->get();
            if ($locked->payment_status === 'paid' || $rows->count() !== 1) {
                return ['error' => true];
            }
            $payment = $rows->first();
            $payload = $payment->raw_payload ?? [];
            if ($payment->status !== 'pending') {
                return ['error' => true];
            }
            if ($payment->external_reference) {
                $url = $payload['resume']['redirect_url'] ?? $payload['redirect_url'] ?? null;
                return $url ? ['url' => $url, 'reference' => $payment->external_reference] : ['error' => true];
            }
            if ($payload['start_attempted'] ?? false) {
                return ['error' => true];
            }
            $payment->raw_payload = array_merge($payload, ['start_attempted' => true]);
            $payment->save();
            return ['payment_id' => $payment->id];
        });

        if (isset($reservation['url'])) {
            return response()->json([
                'checkout_url' => $reservation['url'],
                'order_tracking_id' => $reservation['reference'],
            ]);
        }
        if (! isset($reservation['payment_id'])) {
            return response()->json(['error' => 'Payment needs reconciliation. Contact the store with your order number.'], 409);
        }

        try {
            $session = $this->pesapal->submitOrder($order);
        } catch (\Throwable $e) {
            Log::error('Pesapal resume start failed', ['order_id' => $order->id]);

            return response()->json(['error' => 'Payment page could not open. Contact the store to reconcile the attempt.'], 502);
        }

        $checkoutUrl = $session['redirect_url'] ?? null;
        if (! $checkoutUrl || empty($session['order_tracking_id'])) {
            return response()->json(['error' => 'Payment page could not open. Contact the store to reconcile the attempt.'], 502);
        }

        $payment = Payment::query()->findOrFail($reservation['payment_id']);
        $payment->external_reference = $session['order_tracking_id'];
        $payment->raw_payload = array_merge($payment->raw_payload ?? [], ['resume' => $session['raw'] ?? []]);
        $payment->save();

        return response()->json([
            'message' => 'Redirect to Pesapal to complete payment.',
            'checkout_url' => $checkoutUrl,
            'order_tracking_id' => $session['order_tracking_id'] ?? null,
        ]);
    }

    private function canResumeOrder(Request $request, Order $order): bool
    {
        $user = $request->user();
        if ($user && (int) $order->user_id === (int) $user->id) {
            return true;
        }

        $data = $request->validate([
            'guest_email' => 'nullable|email|max:191',
            'guest_phone' => 'nullable|string|max:32',
        ]);

        $submittedEmail = strtolower(trim((string) ($data['guest_email'] ?? '')));
        $submittedPhone = $this->normalizePhoneDigits((string) ($data['guest_phone'] ?? ''));

        if ($submittedEmail !== '') {
            $orderEmails = array_filter(array_map(
                fn ($v) => strtolower(trim((string) $v)),
                [$order->guest_email, $order->customer_email]
            ));
            if (in_array($submittedEmail, $orderEmails, true)) {
                return true;
            }
        }

        if ($submittedPhone !== '') {
            $orderPhones = array_filter(array_map(
                fn ($v) => $this->normalizePhoneDigits((string) $v),
                [$order->customer_phone, $order->guest_phone]
            ));
            foreach ($orderPhones as $orderPhone) {
                if ($orderPhone === $submittedPhone) {
                    return true;
                }
            }
        }

        return false;
    }

    private function normalizePhoneDigits(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (str_starts_with($digits, '0')) {
            return '255'.substr($digits, 1);
        }

        return $digits;
    }

  /** Pesapal redirects the customer here after payment attempt. */
    public function callback(Request $request): Response
    {
        $trackingId = (string) ($request->query('OrderTrackingId') ?? $request->input('OrderTrackingId') ?? '');
        $merchantReference = (string) ($request->query('OrderMerchantReference') ?? $request->input('OrderMerchantReference') ?? '');

        $orderId = null;
        $paid = false;
        if ($trackingId !== '') {
            try {
                $result = $this->pesapal->syncByTrackingId($trackingId, $merchantReference ?: null);
                $order = $result['order'];
                $orderId = $order?->id;
                $paid = $order && $order->payment_status === 'paid';
            } catch (\Throwable $e) {
                Log::error('Pesapal callback sync failed: '.$e->getMessage());
            }
        }

        $storefront = rtrim((string) config('app.storefront_url'), '/');
        if ($orderId) {
            $query = http_build_query(array_filter([
                'pesapal' => '1',
                'paid' => $paid ? '1' : null,
            ]));
            $target = $storefront.'/order-confirm/'.$orderId.'?'.$query;
        } else {
            $target = $storefront.'/checkout';
        }

        return redirect()->away($target);
    }

    /** Instant payment notification from Pesapal (GET or POST). */
    public function ipn(Request $request): JsonResponse
    {
        $trackingId = (string) ($request->query('OrderTrackingId')
            ?? $request->input('OrderTrackingId')
            ?? '');
        $merchantReference = (string) ($request->query('OrderMerchantReference')
            ?? $request->input('OrderMerchantReference')
            ?? '');

        $statusCode = 500;
        if ($trackingId !== '') {
            try {
                $this->pesapal->syncByTrackingId($trackingId, $merchantReference ?: null);
                $statusCode = 200;
            } catch (\Throwable $e) {
                Log::error('Pesapal IPN sync failed: '.$e->getMessage());
            }
        }

        return response()->json([
            'orderNotificationType' => $request->input('OrderNotificationType', 'IPNCHANGE'),
            'orderTrackingId' => $trackingId,
            'orderMerchantReference' => $merchantReference,
            'status' => $statusCode,
        ]);
    }
}
