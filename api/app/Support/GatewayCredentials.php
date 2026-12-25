<?php

namespace App\Support;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Provider keys saved in Admin → Payments → Gateways. Stored encrypted, never sent back to the browser.
 * A saved value replaces the matching config/services.php (server environment) value.
 */
class GatewayCredentials
{
    /** Per provider: config key => [label, secret?]. */
    private const FIELDS = [
        'azampay' => [
            'app_name' => ['App name', false],
            'client_id' => ['Client ID', false],
            'client_secret' => ['Client secret', true],
            'vendor_id' => ['Vendor ID', false],
        ],
        'paypal' => [
            'client_id' => ['Client ID', false],
            'client_secret' => ['Secret', true],
        ],
    ];

    /** @return array<int, array{key: string, label: string, secret: bool, is_set: bool}> */
    public static function describe(string $code): array
    {
        self::apply($code);

        return array_map(fn (string $key) => [
            'key' => $key,
            'label' => self::FIELDS[$code][$key][0],
            'secret' => self::FIELDS[$code][$key][1],
            'is_set' => filled(config("services.{$code}.{$key}")),
        ], self::keys($code));
    }

    /** @return array<int, string> */
    public static function keys(string $code): array
    {
        return array_keys(self::FIELDS[$code] ?? []);
    }

    /** Add the filled-in values to what is saved; blank values keep the current ones. */
    public static function merge(string $code, ?string $stored, array $input): ?string
    {
        $new = array_filter(
            array_map(fn ($v) => trim((string) $v), array_intersect_key($input, array_flip(self::keys($code)))),
            fn (string $v) => $v !== ''
        );

        return $new === [] ? $stored : Crypt::encryptString(json_encode(array_merge(self::decode($stored), $new)));
    }

    public static function apply(string $code): void
    {
        $row = DB::table('payment_gateways')->where('provider_code', $code)->whereNull('deleted_at')->first(['credentials', 'mode']);
        $saved = self::decode($row?->credentials);
        if ($saved === []) {
            return;
        }

        // Saved keys belong to the mode chosen next to them.
        config(["services.{$code}.environment" => $row->mode === 'live' ? 'live' : 'sandbox']);
        foreach ($saved as $key => $value) {
            config(["services.{$code}.{$key}" => $value]);
        }
    }

    private static function decode(?string $stored): array
    {
        if (! $stored) {
            return [];
        }

        try {
            return json_decode(Crypt::decryptString($stored), true) ?: [];
        } catch (\Throwable) {
            Log::error('Saved gateway keys could not be read. Enter them again in Admin → Payments → Gateways.');

            return [];
        }
    }
}
