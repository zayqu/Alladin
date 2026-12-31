<?php

namespace App\Services;

use Illuminate\Http\Client\HttpClientException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;

/**
 * CJdropshipping API 2.0 (https://developers.cjdropshipping.com). Reads only: nothing here orders,
 * pays or changes anything at CJ. The free level allows one request a second. Only goods that lie in
 * China are asked for, because that is where shipping prices are counted from.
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
        1600201 => 'The free CJ points for today are used up. They come back at midnight UTC.',
        16900500 => 'The free CJ points for today are used up. They come back at midnight UTC.',
        1602001 => 'CJ no longer has this product.',
        1602002 => 'CJ no longer sells this product.',
        429 => 'CJ asks us to slow down, or the free points for today are used up. Try again later.',
    ];

    public function __construct(private readonly string $apiKey) {}

    /** Signs in and makes one small product search, because a key that signs in can still be refused. */
    public function test(): string
    {
        Cache::forget($this->tokenKey());
        $this->get('product/listV2', ['keyWord' => 'chair', 'size' => 1]);

        return 'CJ accepted the key and answered a product search.';
    }

    /** @return array{items: list<array<string, mixed>>, page: int, last_page: int} */
    public function search(string $words, int $page = 1): array
    {
        $data = $this->get('product/listV2', ['keyWord' => $words, 'page' => $page, 'size' => 20, 'countryCode' => 'CN']);

        return [
            'items' => array_map(fn (array $p) => [
                'id' => (string) $p['id'],
                'name' => trim((string) ($p['nameEn'] ?? '')),
                'price_usd' => str_replace('--', 'to', (string) ($p['sellPrice'] ?? '')),
                'stock' => (int) ($p['warehouseInventoryNum'] ?? 0),
                'image' => $p['bigImage'] ?? null,
            ], $data['content'][0]['productList'] ?? []),
            'page' => $page,
            'last_page' => min(300, max(1, (int) ceil(($data['totalRecords'] ?? 0) / 20))),
        ];
    }

    /** One product with its photos and the options (colour, size) it comes in. */
    public function product(string $id): array
    {
        $p = $this->get('product/query', ['pid' => $id]);
        $photos = array_filter([$p['bigImage'] ?? null, ...(array) ($p['productImageSet'] ?? [])], fn ($url) => is_string($url) && self::isPhoto($url));

        return [
            'id' => $id,
            'name' => trim((string) ($p['productNameEn'] ?? '')),
            'sku' => $p['productSku'] ?? null,
            'description' => self::plainText((string) ($p['description'] ?? '')),
            'images' => array_values(array_unique($photos)),
            'options' => array_map(fn (array $v) => [
                'id' => (string) $v['vid'],
                'name' => trim((string) ($v['variantKey'] ?? '')) ?: 'Standard',
                'sku' => $v['variantSku'] ?? null,
                'image' => is_string($v['variantImage'] ?? null) && self::isPhoto($v['variantImage']) ? $v['variantImage'] : null,
                // No price is not "free".
                'price_usd' => (float) ($v['variantSellPrice'] ?? 0) > 0 ? (float) $v['variantSellPrice'] : null,
                'weight_grams' => (float) ($v['variantWeight'] ?? 0),
            ], $p['variants'] ?? []),
        ];
    }

    /**
     * Ways to send it from China, cheapest first. An empty list means CJ cannot send it, never "free".
     *
     * @return list<array{name: string, price_usd: float, days: string}>
     */
    public function shipping(string $optionId, int $quantity, string $country): array
    {
        $routes = $this->read(fn () => $this->http()->post(self::URL.'logistic/freightCalculate', [
            'startCountryCode' => 'CN', 'endCountryCode' => $country, 'products' => [['quantity' => $quantity, 'vid' => $optionId]],
        ]));

        return collect($routes)
            ->filter(fn ($r) => (float) ($r['logisticPrice'] ?? 0) > 0)
            ->map(fn ($r) => ['name' => (string) ($r['logisticName'] ?? ''), 'price_usd' => (float) max($r['logisticPrice'], $r['totalPostageFee'] ?? 0), 'days' => (string) ($r['logisticAging'] ?? '')])
            ->sortBy('price_usd')->values()->all();
    }

    /** Photos are copied by our own server, so only addresses at CJ itself are followed. */
    private static function isPhoto(string $url): bool
    {
        return parse_url($url, PHP_URL_SCHEME) === 'https' && str_ends_with((string) parse_url($url, PHP_URL_HOST), '.cjdropshipping.com');
    }

    private static function plainText(string $html): string
    {
        $text = html_entity_decode(strip_tags(preg_replace('~<br\s*/?>|</(p|div|li|tr|h\d)>~i', "\n", $html)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $lines = array_filter(array_map(fn (string $line) => trim(preg_replace('/[\s\x{00A0}]+/u', ' ', $line)), explode("\n", $text)));

        // CJ's own headings above nothing: the photos are taken out of the text.
        return implode("\n", preg_grep('/^(product information|overview|product images?)\s*:?$/i', $lines, PREG_GREP_INVERT));
    }

    /** @return array<string, mixed> */
    private function get(string $path, array $query): array
    {
        return $this->read(fn () => $this->http()->get(self::URL.$path, $query));
    }

    private function http(): PendingRequest
    {
        $request = Http::timeout(30)->acceptJson()->withHeaders(['CJ-Access-Token' => $this->token()]);
        $this->waitForTurn();

        return $request;
    }

    /** One request a second is the free limit, also when two people search at the same time. */
    private function waitForTurn(): void
    {
        if (app()->runningUnitTests()) {
            return;
        }
        for ($i = 0; $i < 20 && ! Cache::add('cj:turn', 1, 2); $i++) {
            usleep(250_000);
        }
    }

    /** CJ gives a token for 180 days and the same one again within a day, so it is kept, encrypted, for a day. */
    private function token(): string
    {
        $saved = Cache::get($this->tokenKey());
        if ($saved) {
            return Crypt::decryptString($saved);
        }

        $this->waitForTurn();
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
