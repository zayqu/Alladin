<?php

namespace App\Services;

use Illuminate\Http\Client\HttpClientException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;

/**
 * CJdropshipping API 2.0 (https://developers.cjdropshipping.com). Reads only: nothing here orders,
 * pays or changes anything at CJ. The free level allows one request a second.
 */
class CjDropshipping
{
    private const URL = 'https://developers.cjdropshipping.com/api2.0/v1/';

    /** What CJ's own error codes mean for the owner. */
    private const PROBLEMS = [
        1600001 => 'CJ does not accept this API key. Copy it again from CJ, API page.',
        1600005 => 'CJ does not accept this API key. Copy it again from CJ, API page.',
        1601000 => 'CJ does not know this API key. Copy it again from CJ, API page.',
        1600014 => 'CJ has paused the API for this account. This happens after 30 days without a purchase on CJ. Open the API page on CJ and ask for it to be switched on again.',
        1600200 => 'Too many requests to CJ at once. Try again in a minute.',
        1600201 => 'The free CJ points for today are used up. They come back at 03:00 Tanzania time.',
        16900500 => 'The free CJ points for today are used up. They come back at 03:00 Tanzania time.',
        429 => 'CJ asks us to slow down, or the free points for today are used up. Try again later.',
    ];

    public function __construct(private readonly string $apiKey) {}

    /** Signs in and makes one small product search, because a key that signs in can still be refused. */
    public function test(): string
    {
        Cache::forget($this->tokenKey());
        $this->token();
        sleep(app()->runningUnitTests() ? 0 : 1);
        $this->get('product/listV2', ['keyWord' => 'chair', 'size' => 1]);

        return 'CJ accepted the key and answered a product search.';
    }

    /** @return array<string, mixed> */
    private function get(string $path, array $query): array
    {
        return $this->read(fn () => Http::timeout(30)->acceptJson()->withHeaders(['CJ-Access-Token' => $this->token()])->get(self::URL.$path, $query));
    }

    /** CJ gives a token for 180 days and the same one again within a day, so it is kept, encrypted, for a day. */
    private function token(): string
    {
        $saved = Cache::get($this->tokenKey());
        if ($saved) {
            return Crypt::decryptString($saved);
        }

        $data = $this->read(fn () => Http::timeout(30)->acceptJson()->post(self::URL.'authentication/getAccessToken', ['apiKey' => $this->apiKey]));
        $token = $data['accessToken'] ?? null;
        if (! is_string($token) || $token === '') {
            throw new \DomainException('CJ answered without an access token. Try again later.');
        }
        Cache::put($this->tokenKey(), Crypt::encryptString($token), now()->addDay());

        return $token;
    }

    /** @return array<string, mixed> */
    private function read(callable $request): array
    {
        try {
            $response = $request();
        } catch (HttpClientException) {
            throw new \DomainException('CJ could not be reached. Try again later.');
        }

        $code = (int) ($response->json('code') ?? $response->status());
        if ($response->successful() && $code === 200) {
            return (array) $response->json('data');
        }

        throw new \DomainException(self::PROBLEMS[$code] ?? 'CJ refused the request (code '.$code.').');
    }

    private function tokenKey(): string
    {
        return 'cj:token:'.sha1($this->apiKey);
    }
}
