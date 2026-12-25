<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PesapalGateway implements HostedCheckoutGateway
{
    private static ?string $resolvedIpnId = null;

    private ?string $accessToken = null;

    public function isConfigured(): bool
    {
        return filled(config('services.pesapal.consumer_key'))
            && filled(config('services.pesapal.consumer_secret'))
            && filled(config('services.pesapal.base_url'));
    }

    public function ipnUrl(): string
    {
        return rtrim((string) config('app.url'), '/').'/api/v1/pesapal/ipn';
    }

    public function callbackUrl(): string
    {
        return rtrim((string) config('app.url'), '/').'/api/v1/pesapal/callback';
    }

    public function cancellationUrl(): string
    {
        $storefront = rtrim((string) config('app.storefront_url'), '/');

        return $storefront.'/checkout';
    }

    /**
     * @return array{ipn_id: string, url: string}
     */
    public function registerIpn(string $notificationType = 'GET'): array
    {
        $response = $this->authenticatedJson('POST', '/api/URLSetup/RegisterIPN', [
            'url' => $this->ipnUrl(),
            'ipn_notification_type' => strtoupper($notificationType),
        ]);

        if (! empty($response['ipn_id'])) {
            return [
                'ipn_id' => (string) $response['ipn_id'],
                'url' => (string) ($response['url'] ?? $this->ipnUrl()),
            ];
        }

        throw new \RuntimeException($this->apiMessage($response['message'] ?? null, 'Pesapal IPN registration failed'));
    }

    public function ipnId(): string
    {
        if (self::$resolvedIpnId) {
            return self::$resolvedIpnId;
        }

        $configured = config('services.pesapal.ipn_id');
        if (filled($configured)) {
            self::$resolvedIpnId = (string) $configured;

            return self::$resolvedIpnId;
        }

        $registered = $this->registerIpn();
        self::$resolvedIpnId = $registered['ipn_id'];
        Log::warning('PESAPAL_IPN_ID was empty. Registered IPN dynamically — add to .env: '.self::$resolvedIpnId);

        return self::$resolvedIpnId;
    }

    /**
     * @return array{redirect_url: ?string, order_tracking_id: ?string, merchant_reference: string, raw: array}
     */
    public function submitOrder(Order $order): array
    {
        $merchantReference = $this->merchantReference($order);
        $nameParts = $this->splitName((string) $order->customer_name);
        $phone = $this->normalizePhone((string) $order->customer_phone);
        $email = $this->billingEmail($order);

        if ($phone === '' && $email === '') {
            throw new \RuntimeException('Pesapal requires a customer phone number or email on the order.');
        }

        $payload = [
            'id' => $merchantReference,
            'currency' => (string) config('services.pesapal.currency', 'TZS'),
            'amount' => round((float) $order->total_tzs, 2),
            'description' => Str::limit('Alladin order '.$order->order_number, 100, ''),
            'callback_url' => $this->callbackUrl(),
            'notification_id' => $this->ipnId(),
            'branch' => (string) config('app.name', 'Alladin'),
            'billing_address' => [
                'email_address' => $email,
                'phone_number' => $phone,
                'country_code' => (string) config('services.pesapal.country_code', 'TZ'),
                'first_name' => $nameParts['first'],
                'middle_name' => '',
                'last_name' => $nameParts['last'],
                'line_1' => Str::limit((string) $order->shipping_address_line1, 100, ''),
                'city' => Str::limit((string) $order->shipping_city, 50, ''),
                'state' => Str::limit((string) ($order->shipping_region ?? ''), 50, ''),
            ],
        ];

        $cancellationUrl = $this->cancellationUrl();
        if ($this->isPublicHttpsUrl($cancellationUrl)) {
            $payload['cancellation_url'] = $cancellationUrl;
        } else {
            Log::warning('Pesapal cancellation_url omitted — set STOREFRONT_URL to your live shop HTTPS URL', [
                'configured' => config('app.storefront_url'),
            ]);
        }

        $response = $this->authenticatedJson('POST', '/api/Transactions/SubmitOrderRequest', $payload);

        $redirectUrl = $response['redirect_url'] ?? null;
        if (! $redirectUrl) {
            $detail = $this->submitOrderFailureDetail($response);
            Log::warning('Pesapal SubmitOrderRequest missing redirect_url', [
                'order_id' => $order->id,
                'response' => $response,
            ]);
            throw new \RuntimeException($detail);
        }

        return [
            'redirect_url' => $redirectUrl,
            'order_tracking_id' => $response['order_tracking_id'] ?? null,
            'merchant_reference' => $merchantReference,
            'raw' => $response,
        ];
    }

    /**
     * Quick connectivity check — safe to run on production (no charge).
     *
     * @return array<string, mixed>
     */
    public function diagnose(): array
    {
        $storefront = rtrim((string) config('app.storefront_url'), '/');
        $report = [
            'configured' => $this->isConfigured(),
            'app_url' => config('app.url'),
            'storefront_url' => $storefront,
            'storefront_https_ok' => $this->isPublicHttpsUrl($storefront),
            'ipn_url' => $this->ipnUrl(),
            'callback_url' => $this->callbackUrl(),
            'ipn_id' => config('services.pesapal.ipn_id'),
            'pesapal_base_url' => config('services.pesapal.base_url'),
            'auth_ok' => false,
            'auth_message' => null,
        ];

        if (! $this->isConfigured()) {
            $report['auth_message'] = 'Set PESAPAL_CONSUMER_KEY and PESAPAL_CONSUMER_SECRET';

            return $report;
        }

        try {
            $this->accessToken();
            $report['auth_ok'] = true;
            $report['auth_message'] = 'Pesapal token OK';
        } catch (\Throwable $e) {
            $report['auth_message'] = $e->getMessage();
        }

        if (! $report['storefront_https_ok']) {
            $report['fix_storefront'] = 'Set STOREFRONT_URL=https://web.alladinevents.com (not localhost)';
        }

        return $report;
    }

    /**
     * @return array<string, mixed>
     */
    public function getTransactionStatus(string $orderTrackingId): array
    {
        return $this->authenticatedJson(
            'GET',
            '/api/Transactions/GetTransactionStatus',
            [],
            ['orderTrackingId' => $orderTrackingId]
        );
    }

  /**
     * @return array{payment: ?Payment, order: ?Order, status: ?string, fulfilled: bool, raw: array}
     */
    public function syncByTrackingId(string $orderTrackingId, ?string $merchantReference = null): array
    {
        $raw = $this->getTransactionStatus($orderTrackingId);
        $status = strtoupper((string) ($raw['payment_status_description'] ?? ''));

        // Match the server-recorded attempt, not a customer-supplied order ID.
        $candidate = Payment::query()
            ->where('provider', 'pesapal')
            ->where('external_reference', $orderTrackingId)
            ->get();
        if ($candidate->count() !== 1) {
            throw new \RuntimeException('Payment reconciliation required.');
        }

        return DB::transaction(function () use ($candidate, $raw, $status, $merchantReference, $orderTrackingId) {
            $payment = $candidate->first();
            $order = Order::query()->lockForUpdate()->findOrFail($payment->order_id);
            $payment = Payment::query()->lockForUpdate()->findOrFail($payment->id);

            $verifiedReference = (string) ($raw['merchant_reference'] ?? '');
            $verifiedCurrency = strtoupper((string) ($raw['currency'] ?? ''));
            $amount = $raw['amount'] ?? null;
            if ($payment->provider !== 'pesapal' || $order->payment_method !== 'pesapal'
                || $payment->external_reference !== $orderTrackingId
                || $verifiedReference !== $this->merchantReference($order)
                || ($merchantReference && $merchantReference !== $verifiedReference)
                || $verifiedCurrency !== 'TZS'
                || ! is_numeric($amount)
                || number_format((float) $amount, 2, '.', '') !== $payment->amount_tzs
                || $payment->amount_tzs !== $order->total_tzs) {
                throw new \RuntimeException('Payment reconciliation required.');
            }

            $payment->raw_payload = array_merge($payment->raw_payload ?? [], ['last_status' => $raw]);
            $payment->save();

            $fulfilled = false;
            if ($status === 'COMPLETED') {
                $fulfilled = app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order, $payment);
            } elseif ($status === 'FAILED' && $payment->status !== 'completed') {
                $payment->update(['status' => 'failed']);
            }

            return [
                'payment' => $payment->refresh(),
                'order' => $order->refresh(),
                'status' => $status ?: null,
                'fulfilled' => $fulfilled,
                'raw' => $raw,
            ];
        });
    }

    public function merchantReference(Order $order): string
    {
        return Str::limit(preg_replace('/[^A-Za-z0-9._:-]/', '', (string) $order->order_number) ?: ('ORD-'.$order->id), 50, '');
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>
     */
    private function authenticatedJson(string $method, string $path, array $body = [], array $query = []): array
    {
        if (! app(CheckoutGateways::class)->sandboxSafe()) {
            throw new \RuntimeException('Isolated checkout requires sandbox configuration.');
        }
        $token = $this->accessToken();
        $url = rtrim((string) config('services.pesapal.base_url'), '/').$path;

        $request = Http::timeout(30)
            ->acceptJson()
            ->withToken($token);

        $response = match (strtoupper($method)) {
            'GET' => $request->get($url, $query),
            default => $request->post($url, $body),
        };

        if (! $response->successful()) {
            Log::warning('Pesapal API error', [
                'path' => $path,
                'status' => $response->status(),
                'body' => $response->json() ?? $response->body(),
            ]);
        }

        return $response->json() ?? [];
    }

    private function accessToken(): string
    {
        if ($this->accessToken) {
            return $this->accessToken;
        }

        $url = rtrim((string) config('services.pesapal.base_url'), '/').'/api/Auth/RequestToken';

        $response = Http::timeout(20)
            ->acceptJson()
            ->post($url, [
                'consumer_key' => config('services.pesapal.consumer_key'),
                'consumer_secret' => config('services.pesapal.consumer_secret'),
            ]);

        $token = $response->json('token');
        if (! $token) {
            throw new \RuntimeException($this->apiMessage($response->json('message'), 'Pesapal authentication failed'));
        }

        $this->accessToken = $token;

        return $this->accessToken;
    }

    /**
     * @return array{first: string, last: string}
     */
    private function splitName(string $name): array
    {
        $trimmed = trim($name);
        if ($trimmed === '') {
            return ['first' => 'Customer', 'last' => 'Alladin'];
        }

        $parts = preg_split('/\s+/', $trimmed) ?: [];
        $first = array_shift($parts) ?: 'Customer';
        $last = $parts ? implode(' ', $parts) : 'Customer';

        return ['first' => $first, 'last' => $last];
    }

    private function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if ($digits === '') {
            return '';
        }
        if (str_starts_with($digits, '255')) {
            return $digits;
        }
        if (str_starts_with($digits, '0')) {
            return '255'.substr($digits, 1);
        }
        // TZ mobile without leading 0, e.g. 755292930
        if (strlen($digits) === 9 && str_starts_with($digits, '7')) {
            return '255'.$digits;
        }

        return $digits;
    }

    private function billingEmail(Order $order): string
    {
        $email = trim((string) ($order->customer_email ?: $order->guest_email ?: ''));
        if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $email;
        }

        $ref = preg_replace('/[^a-zA-Z0-9]/', '', (string) $order->order_number) ?: ('order'.$order->id);

        return 'order+'.$ref.'@customers.alladinevents.com';
    }

    private function isPublicHttpsUrl(string $url): bool
    {
        if (! filter_var($url, FILTER_VALIDATE_URL)) {
            return false;
        }

        $parts = parse_url($url);
        if (strtolower((string) ($parts['scheme'] ?? '')) !== 'https') {
            return false;
        }

        $host = strtolower((string) ($parts['host'] ?? ''));

        return ! in_array($host, ['localhost', '127.0.0.1', '0.0.0.0'], true);
    }

    /** Pesapal sometimes returns message/error as a string, number, or array. */
    private function apiMessage(mixed $value, string $fallback = ''): string
    {
        if ($value === null || $value === '') {
            return $fallback;
        }

        if (is_string($value) || is_numeric($value)) {
            return trim((string) $value);
        }

        if (is_array($value)) {
            $parts = [];
            foreach ($value as $key => $item) {
                if (is_scalar($item)) {
                    $parts[] = is_int($key) ? (string) $item : $key.': '.$item;
                } elseif (is_array($item)) {
                    $parts[] = $this->apiMessage($item);
                }
            }
            if ($parts !== []) {
                return implode('; ', array_filter($parts));
            }

            $encoded = json_encode($value);

            return is_string($encoded) && $encoded !== '[]' ? $encoded : $fallback;
        }

        return $fallback;
    }

    /**
     * @param  array<string, mixed>  $response
     */
    private function submitOrderFailureDetail(array $response): string
    {
        $error = $response['error'] ?? null;
        if (is_array($error)) {
            $code = strtolower(trim((string) ($error['code'] ?? '')));
            $message = trim((string) ($error['message'] ?? ''));

            if ($code === 'amount_exceeds_default_limit') {
                return 'This order total is above the per-transaction limit on your Pesapal merchant account. '
                    .'Contact Pesapal Tanzania to raise your limit, or test checkout with a smaller order first.';
            }

            if ($message !== '') {
                return $message;
            }
        }

        $message = $this->apiMessage($response['message'] ?? null);
        if ($message !== '') {
            return $message;
        }

        $errorText = $this->apiMessage($response['error'] ?? null);
        if ($errorText !== '') {
            return 'Pesapal error: '.$errorText;
        }

        return 'Pesapal did not return a payment link.';
    }
}
