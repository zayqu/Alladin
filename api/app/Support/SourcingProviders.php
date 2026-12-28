<?php

namespace App\Support;

use App\Services\CjDropshipping;

/**
 * The sourcing platforms on Admin, Sourcing, Providers, as their own documentation described them on
 * CHECKED. "connector" is the class that really talks to the platform: without one the platform is
 * shown as not available yet, whatever keys are saved. Not the same as "Suppliers" in Inventory,
 * which are the vendors behind purchase orders.
 */
class SourcingProviders
{
    public const CHECKED = '2026-12-27';

    private const APP_FIELDS = ['app_key' => ['App key', false], 'app_secret' => ['App secret', true], 'access_token' => ['Access token', true]];

    private const ALL = [
        'cjdropshipping' => [
            'name' => 'CJdropshipping',
            'connector' => CjDropshipping::class,
            'fields' => ['api_key' => ['API key', true]],
            'about' => 'Product search with prices in US dollars, stock and shipping prices. Many wedding decorations, few event chairs.',
            'cost' => 'Free. 50,000 points a day: a word search costs 50, a photo search 1,000.',
            'limits' => 'Shipping outside its main routes often costs more than the goods: check the price for the customer’s country first. CJ pauses the API after 30 days without a purchase, and photo search needs account level 3.',
            'steps' => ['Sign in on CJ and install the app named API', 'On the API page choose Add API, with type API Key', 'Copy the key, paste it here and press Test connection'],
            'docs' => 'https://developers.cjdropshipping.com/en/api/introduction.html',
        ],
        '1688' => [
            'name' => '1688.com',
            'fields' => self::APP_FIELDS,
            'about' => 'Factory prices inside China, with word and photo search in English. The best fit for event chairs.',
            'cost' => 'Not public. Ask 1688 when applying.',
            'limits' => 'Only for purchasing companies that 1688 has approved. Goods are delivered inside China, so an agent must ship them.',
            'steps' => ['Open an account on the 1688 Open Platform as a company', 'Create an app and order the cross-border purchasing solution', 'Wait for approval, then tell us so the connection can be built'],
            'docs' => 'https://open.1688.com/solution/detail?key=1675408994871',
        ],
        'alibaba' => [
            'name' => 'Alibaba.com',
            'fields' => self::APP_FIELDS,
            'about' => 'Its dropshipping programme: goods in warehouses in the USA, Mexico, Europe, India and Vietnam.',
            'cost' => 'Not public. Ask Alibaba when applying.',
            'limits' => 'No free search through all suppliers, and few warehouses outside its main markets. For big chair orders, ask suppliers for a price on the website.',
            'steps' => ['Open a buyer account outside China on openapi.alibaba.com', 'Create an app of type ISV-Dropshipping and ask for the product rights', 'Wait for approval, then tell us so the connection can be built'],
            'docs' => 'https://myconnections.alibaba.com/buyer/ds/center/isv-quick-start',
        ],
        'aliexpress' => [
            'name' => 'AliExpress',
            'fields' => self::APP_FIELDS,
            'about' => 'Word and photo search, stock and shipping prices for single pieces. Retail prices, so dear for large orders.',
            'cost' => 'No price is named in its guide.',
            'limits' => 'AliExpress checks the developer account first, and the sign-in must be renewed regularly.',
            'steps' => ['Open a buyer account and accept the dropshipping agreement in the DS Center', 'Register as a dropshipping developer and create an app', 'Wait for approval, then tell us so the connection can be built'],
            'docs' => 'https://openservice.aliexpress.com/doc/doc.htm',
        ],
        'gulltrans' => [
            'name' => 'GullTrans',
            'fields' => ['api_key' => ['API key', true]],
            'about' => 'A Chinese company selling software for buying agents: Taobao and 1688 goods, warehouse and shipping.',
            'cost' => 'Its purchasing package costs 15,000 US dollars a year. The price for the API alone is given on request.',
            'limits' => 'No public documentation, so nothing can be connected before a contract.',
            'steps' => ['Ask support@gulltrans.com for the API documentation and its price', 'Decide if the price is worth it before signing'],
            'docs' => 'https://gulltrans.com/pricing',
        ],
    ];

    private const CUSTOM = ['fields' => ['api_key' => ['API key', true], 'api_secret' => ['API secret', true]]];

    /** @return array<string, array{0: string, 1: bool}> field => [label, secret?] */
    public static function fields(string $code): array
    {
        return (self::ALL[$code] ?? self::CUSTOM)['fields'];
    }

    public static function canConnect(string $code): bool
    {
        return isset(self::ALL[$code]['connector']);
    }

    /** What the platform offers and asks, or null for one the owner added himself. */
    public static function guide(string $code): ?array
    {
        $p = self::ALL[$code] ?? null;

        return $p ? array_intersect_key($p, array_flip(['about', 'cost', 'limits', 'steps', 'docs'])) + ['checked' => self::CHECKED] : null;
    }

    /**
     * Really asks the platform.
     *
     * @return array{ok: bool, message: string}
     */
    public static function test(string $code, ?string $storedKeys): array
    {
        $keys = SourcingProviderCredentials::read($storedKeys);
        if (blank($keys['api_key'] ?? null)) {
            return ['ok' => false, 'message' => 'Save the API key first.'];
        }

        try {
            $connector = self::ALL[$code]['connector'];

            return ['ok' => true, 'message' => (new $connector($keys['api_key']))->test()];
        } catch (\DomainException $e) {
            return ['ok' => false, 'message' => $e->getMessage()];
        }
    }

    /** @return array<int, array<string, mixed>> */
    public static function candidates(): array
    {
        return array_map(fn (string $code) => [
            'provider_code' => $code,
            'name' => self::ALL[$code]['name'],
            'can_connect' => self::canConnect($code),
            'guide' => self::guide($code),
            'credential_fields' => SourcingProviderCredentials::describe($code, null),
        ], array_map('strval', array_keys(self::ALL)));
    }
}
