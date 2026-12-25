<?php

namespace App\Services;

use App\Models\Order;
use App\Support\GatewayCredentials;
use App\Support\MoneyConverter;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/** PayPal checkout. PayPal has no TZS, so orders are charged in USD at the store's exchange rate. */
class PayPalGateway
{
    public function __construct()
    {
        GatewayCredentials::apply('paypal');
    }

    public function isConfigured(): bool
    {
        return filled(config('services.paypal.client_id')) && filled(config('services.paypal.client_secret'));
    }

    /**
     * @return array{redirect_url: ?string, order_tracking_id: ?string, raw: array}
     */
    public function submitOrder(Order $order, bool $fromApp = false): array
    {
        $api = rtrim((string) config('app.url'), '/').'/api/v1';
        $usd = MoneyConverter::fromTzs((float) $order->total_tzs, 'USD');
        if (! $usd) {
            throw new \RuntimeException('PayPal needs an active USD exchange rate in Settings.');
        }

        $response = $this->api()->post($this->baseUrl().'/v2/checkout/orders', [
            'intent' => 'CAPTURE',
            'purchase_units' => [[
                'custom_id' => $order->order_number,
                'description' => 'Alladin order '.$order->order_number,
                'amount' => ['currency_code' => 'USD', 'value' => number_format(max(0.01, $usd), 2, '.', '')],
            ]],
            'payment_source' => ['paypal' => ['experience_context' => [
                'shipping_preference' => 'NO_SHIPPING',
                'user_action' => 'PAY_NOW',
                'return_url' => $api.'/paypal/return'.($fromApp ? '?app=1' : ''),
                'cancel_url' => $fromApp ? $api.'/app/payment-done' : rtrim((string) config('app.storefront_url'), '/').'/order-confirm/'.$order->id,
            ]]],
        ]);

        $link = collect($response->json('links') ?? [])->first(fn ($l) => in_array($l['rel'] ?? '', ['payer-action', 'approve'], true));
        if (! $response->successful() || ! $link) {
            throw new \RuntimeException($this->failure($response->json(), $response->status()));
        }

        return [
            'redirect_url' => $link['href'],
            'order_tracking_id' => $response->json('id'),
            'raw' => ['usd' => $response->json('purchase_units.0.amount.value') ?? number_format($usd, 2, '.', '')],
        ];
    }

    /** Public by design: PayPal's own checkout button needs it in the customer's browser. */
    public function clientId(): string
    {
        return (string) config('services.paypal.client_id');
    }

    /** Take the approved payment. Money only moves here, after the customer comes back. */
    public function capture(string $paypalOrderId): array
    {
        $response = $this->api()
            ->withHeaders(['PayPal-Request-Id' => 'capture-'.$paypalOrderId])
            ->withBody('{}', 'application/json')
            ->post($this->baseUrl().'/v2/checkout/orders/'.rawurlencode($paypalOrderId).'/capture');

        if (! $response->successful()) {
            throw new \RuntimeException($this->failure($response->json(), $response->status()));
        }

        $unit = $response->json('purchase_units.0') ?? [];
        $capture = $unit['payments']['captures'][0] ?? [];

        return [
            'status' => $capture['status'] ?? null,
            'capture_id' => $capture['id'] ?? null,
            'order_number' => $capture['custom_id'] ?? $unit['custom_id'] ?? null,
            'usd' => ($capture['amount']['currency_code'] ?? '') === 'USD' ? ($capture['amount']['value'] ?? null) : null,
        ];
    }

    private function failure(mixed $json, int $status): string
    {
        $detail = is_array($json) ? ($json['details'][0]['description'] ?? $json['message'] ?? null) : null;

        return 'PayPal error (HTTP '.$status.')'.(is_string($detail) ? ': '.$detail : '.');
    }

    private function api(): PendingRequest
    {
        $key = 'paypal:token:'.sha1($this->baseUrl().'|'.config('services.paypal.client_id').'|'.config('services.paypal.client_secret'));
        $token = Cache::remember($key, 600, function () {
            $response = Http::timeout(20)->asForm()
                ->withBasicAuth((string) config('services.paypal.client_id'), (string) config('services.paypal.client_secret'))
                ->post($this->baseUrl().'/v1/oauth2/token', ['grant_type' => 'client_credentials']);
            $token = $response->json('access_token');
            if (! is_string($token) || $token === '') {
                throw new \RuntimeException('PayPal sign-in failed (HTTP '.$response->status().'). Check the Client ID, Secret and mode.');
            }

            return $token;
        });

        return Http::timeout(30)->acceptJson()->withToken($token);
    }

    private function baseUrl(): string
    {
        return config('services.paypal.environment') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
    }
}
