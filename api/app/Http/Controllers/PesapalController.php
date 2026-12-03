<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Payment;
use App\Services\PesapalGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

        if (! $this->pesapal->isConfigured()) {
            return response()->json([
                'error' => 'Pesapal is not configured. Contact the store to complete payment.',
            ], 503);
        }

        try {
            $session = $this->pesapal->submitOrder($order);
        } catch (\Throwable $e) {
            Log::error('Pesapal resume failed: '.$e->getMessage());

            return response()->json([
                'error' => $e->getMessage(),
            ], 502);
        }

        $checkoutUrl = $session['redirect_url'] ?? null;
        if (! $checkoutUrl) {
            return response()->json([
                'error' => 'Pesapal did not return a payment link.',
            ], 502);
        }

        $payment = Payment::query()
            ->where('order_id', $order->id)
            ->whereNull('deleted_at')
            ->first();

        if ($payment) {
            if (! empty($session['order_tracking_id'])) {
                $payment->external_reference = $session['order_tracking_id'];
            }
            $existing = is_array($payment->raw_payload) ? $payment->raw_payload : [];
            $payment->raw_payload = array_merge($existing, [
                'resume' => $session['raw'] ?? [],
            ]);
            $payment->save();
        }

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
