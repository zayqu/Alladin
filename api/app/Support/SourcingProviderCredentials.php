<?php

namespace App\Support;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;

/**
 * Credentials saved per sourcing provider in Admin → Sourcing → Providers. Stored encrypted,
 * never sent back to the browser — same pattern as GatewayCredentials, kept as its own class
 * because this is a different table and none of these providers are wired into a live API yet.
 *
 * Every candidate shares the same generic key pair for now: the exact field names each
 * platform's own API actually uses (e.g. "App Key" vs "API Key") are only worth pinning down
 * once one is chosen and a real integration is built — until then this is just a safe, encrypted
 * place to keep whatever keys or tokens the provider gives.
 */
class SourcingProviderCredentials
{
    /** @var array<string, array{0: string, 1: bool}> field => [label, secret?] */
    private const FIELDS = [
        'api_key' => ['API key', false],
        'api_secret' => ['API secret', true],
    ];

    /** @return array<int, string> */
    public static function keys(): array
    {
        return array_keys(self::FIELDS);
    }

    /** @return array<int, array{key: string, label: string, secret: bool, is_set: bool}> */
    public static function describe(?string $stored): array
    {
        $saved = self::decode($stored);

        return array_map(fn (string $key) => [
            'key' => $key,
            'label' => self::FIELDS[$key][0],
            'secret' => self::FIELDS[$key][1],
            'is_set' => filled($saved[$key] ?? null),
        ], self::keys());
    }

    /** Add the filled-in values to what is saved; blank values keep the current ones. */
    public static function merge(?string $stored, array $input): ?string
    {
        $new = array_filter(
            array_map(fn ($v) => trim((string) $v), array_intersect_key($input, array_flip(self::keys()))),
            fn (string $v) => $v !== ''
        );

        return $new === [] ? $stored : Crypt::encryptString(json_encode(array_merge(self::decode($stored), $new)));
    }

    private static function decode(?string $stored): array
    {
        if (! $stored) {
            return [];
        }

        try {
            return json_decode(Crypt::decryptString($stored), true) ?: [];
        } catch (\Throwable) {
            Log::error('Saved sourcing-provider keys could not be read. Enter them again in Admin → Sourcing → Providers.');

            return [];
        }
    }
}
