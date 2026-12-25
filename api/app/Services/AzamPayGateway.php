<?php

namespace App\Services;

use App\Models\Order;
use App\Support\GatewayCredentials;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/** AzamPay hosted checkout. Keys come from the server environment (AZAMPAY_*). */
class AzamPayGateway
{
    /** Callback fields AzamPay signs, in order. */
    private const SIGNED_FIELDS = ['utilityref', 'externalreference', 'transactionstatus', 'operator'];

    public function __construct()
    {
        GatewayCredentials::apply('azampay');
    }

    public function isConfigured(): bool
    {
        return filled(config('services.azampay.app_name'))
            && filled(config('services.azampay.client_id'))
            && filled(config('services.azampay.client_secret'))
            && filled(config('services.azampay.vendor_id'));
    }

    /**
     * @return array{redirect_url: ?string, order_tracking_id: ?string, raw: array}
     */
    public function submitOrder(Order $order): array
    {
        $storefront = rtrim((string) config('app.storefront_url'), '/');
        $returnUrl = $storefront.'/order-confirm/'.$order->id;

        $response = $this->api()->post($this->checkoutUrl().'/api/v1/Partner/PostCheckout', [
            'appName' => config('services.azampay.app_name'),
            'clientId' => config('services.azampay.client_id'),
            'vendorId' => config('services.azampay.vendor_id'),
            'vendorName' => config('services.azampay.vendor_name'),
            'language' => 'en',
            'currency' => 'TZS',
            'externalId' => $order->order_number,
            'requestOrigin' => $storefront,
            'redirectSuccessURL' => $returnUrl,
            'redirectFailURL' => $returnUrl,
            'amount' => (string) (int) ceil((float) $order->total_tzs),
            'cart' => ['items' => [['name' => Str::limit('Alladin order '.$order->order_number, 100, '')]]],
        ]);

        // The link comes back either as plain text or as JSON {"data": "<url>"}.
        $json = $response->json();
        $url = is_string($json) ? $json : (is_array($json) ? ($json['data'] ?? null) : trim($response->body()));

        if (! $response->successful() || ! is_string($url) || ! str_starts_with($url, 'https://')) {
            $message = is_array($json) ? ($json['message'] ?? null) : null;
            throw new \RuntimeException('AzamPay did not return a payment link (HTTP '.$response->status().')'.(is_string($message) ? ': '.$message : '.'));
        }

        return ['redirect_url' => $url, 'order_tracking_id' => null, 'raw' => []];
    }

    /** True only when AzamPay's RSA signature on the callback is valid. */
    public function isGenuineCallback(array $data): bool
    {
        $signature = base64_decode((string) ($data['signature'] ?? ''), true);
        if (! $signature) {
            return false;
        }

        $message = implode('', array_map(fn ($f) => is_scalar($data[$f] ?? null) ? (string) $data[$f] : '', self::SIGNED_FIELDS));

        $key = openssl_pkey_get_public($this->callbackPublicKey());

        return $key !== false && openssl_verify($message, $signature, $key, OPENSSL_ALGO_SHA256) === 1;
    }

    private function callbackPublicKey(): string
    {
        $configured = trim(str_replace('\n', "\n", (string) config('services.azampay.callback_public_key')));
        if ($configured !== '') {
            return $configured;
        }

        return Cache::remember('azampay:callback-key:'.sha1($this->checkoutUrl()), 3600, function () {
            $key = $this->api()->get($this->checkoutUrl().'/azampay/v1/public-key', ['format' => 'Pem'])->json('publicKey');
            if (! is_string($key) || trim($key) === '') {
                throw new \RuntimeException('Could not fetch the AzamPay callback key.');
            }

            return $key;
        });
    }

    private function api(): PendingRequest
    {
        return Http::timeout(30)->acceptJson()->withToken($this->accessToken());
    }

    private function accessToken(): string
    {
        $cacheKey = 'azampay:token:'.sha1($this->authUrl().'|'.config('services.azampay.client_id').'|'.config('services.azampay.client_secret'));

        return Cache::remember($cacheKey, 600, function () {
            $response = Http::timeout(20)->acceptJson()->post($this->authUrl().'/AppRegistration/GenerateToken', [
                'appName' => config('services.azampay.app_name'),
                'clientId' => config('services.azampay.client_id'),
                'clientSecret' => config('services.azampay.client_secret'),
            ]);

            $token = $response->json('data.accessToken');
            if (! is_string($token) || $token === '') {
                throw new \RuntimeException('AzamPay sign-in failed (HTTP '.$response->status().'). Check the AZAMPAY_* server settings.');
            }

            return $token;
        });
    }

    private function isLive(): bool
    {
        return config('services.azampay.environment') === 'live';
    }

    private function authUrl(): string
    {
        return $this->isLive() ? 'https://authenticator.azampay.co.tz' : 'https://authenticator-sandbox.azampay.co.tz';
    }

    private function checkoutUrl(): string
    {
        return $this->isLive() ? 'https://checkout.azampay.co.tz' : 'https://sandbox.azampay.co.tz';
    }
}
