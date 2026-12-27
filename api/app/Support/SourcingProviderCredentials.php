<?php

namespace App\Support;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;

/**
 * Keys saved per sourcing provider in Admin, Sourcing, Providers. Stored encrypted and never sent
 * back to the browser. Which keys a provider needs is written in SourcingProviders.
 */
class SourcingProviderCredentials
{
    /** @return array<int, array{key: string, label: string, secret: bool, is_set: bool}> */
    public static function describe(string $code, ?string $stored): array
    {
        $saved = self::read($stored);

        return array_map(fn (string $key, array $field) => [
            'key' => $key,
            'label' => $field[0],
            'secret' => $field[1],
            'is_set' => filled($saved[$key] ?? null),
        ], array_keys(SourcingProviders::fields($code)), SourcingProviders::fields($code));
    }

    /** Add the filled-in values to what is saved; blank values keep the current ones. */
    public static function merge(string $code, ?string $stored, array $input): ?string
    {
        $new = array_filter(
            array_map(fn ($v) => trim((string) $v), array_intersect_key($input, SourcingProviders::fields($code))),
            fn (string $v) => $v !== ''
        );

        return $new === [] ? $stored : Crypt::encryptString(json_encode(array_merge(self::read($stored), $new)));
    }

    /** @return array<string, string> only for the server, never for an answer to the browser */
    public static function read(?string $stored): array
    {
        if (! $stored) {
            return [];
        }

        try {
            return json_decode(Crypt::decryptString($stored), true) ?: [];
        } catch (\Throwable) {
            Log::error('Saved sourcing-provider keys could not be read. Enter them again in Admin, Sourcing, Providers.');

            return [];
        }
    }
}
