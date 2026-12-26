<?php

namespace App\Support;

/**
 * The sourcing platforms Alladin is considering for buying stock — shown as quick-pick options
 * on the Add page in Admin → Sourcing → Providers. None of these has a real API connection: every
 * one is a reference entry (name, notes, encrypted keys for later) until one is chosen and a real
 * integration is built and approved. Deliberately separate from "Suppliers" in Inventory, which is
 * the list of individual vendors behind purchase orders, not sourcing platforms.
 */
class SourcingProviders
{
    private const CANDIDATES = [
        '1688' => '1688.com',
        'cjdropshipping' => 'CJdropshipping',
        'alibaba' => 'Alibaba.com',
        'aliexpress' => 'AliExpress',
        'gulltrans' => 'GullTrans',
    ];

    /** @return array<int, array{provider_code: string, name: string, credential_fields: array}> */
    public static function candidates(): array
    {
        return array_map(fn (string $code, string $name) => [
            'provider_code' => $code,
            'name' => $name,
            'credential_fields' => SourcingProviderCredentials::describe(null),
        ], array_keys(self::CANDIDATES), self::CANDIDATES);
    }
}
