<?php

namespace App\Support;

use App\Services\AzamPayGateway;
use App\Services\PayPalGateway;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Decides which payment methods customers can use: a gateway must be integrated in code,
 * be ready (server keys, or saved instructions), and be switched on in Admin → Payments → Gateways.
 */
class CheckoutGateways
{
    /** Paid by hand using the instructions (e.g. bank details) saved on the gateway. */
    public const MANUAL = 'manual_transfer';

    /** Payment flows that are really implemented. A null service means "pay by instructions". */
    private const INTEGRATED = [
        'azampay' => ['name' => 'AzamPay', 'service' => AzamPayGateway::class],
        'paypal' => ['name' => 'PayPal', 'service' => PayPalGateway::class],
        self::MANUAL => ['name' => 'Bank transfer', 'service' => null],
    ];

    /** Providers an admin can add and switch on, for the Add gateway page. */
    public static function integrations(): array
    {
        return array_map(fn (string $code) => [
            'provider_code' => $code,
            'name' => self::INTEGRATED[$code]['name'],
            'needs_instructions' => self::needsInstructions($code),
            'credential_fields' => GatewayCredentials::describe($code),
        ], array_keys(self::INTEGRATED));
    }

    public static function isIntegrated(string $code): bool
    {
        return isset(self::INTEGRATED[$code]);
    }

    public static function needsInstructions(string $code): bool
    {
        return self::isIntegrated($code) && self::INTEGRATED[$code]['service'] === null;
    }

    public static function service(string $code): AzamPayGateway|PayPalGateway|null
    {
        $class = self::INTEGRATED[$code]['service'] ?? null;

        return $class ? app($class) : null;
    }

    public static function isConfigured(string $code, ?string $instructions = null): bool
    {
        if (! self::isIntegrated($code)) {
            return false;
        }

        return self::needsInstructions($code) ? filled($instructions) : self::service($code)->isConfigured();
    }

    /** Real customers pay with live keys only, and a copy of the shop for testing never takes real money. */
    public static function rightMode(string $code): bool
    {
        if (self::needsInstructions($code) || app()->environment('testing')) {
            return true;
        }
        self::service($code);

        return (config("services.{$code}.environment") === 'live') === app()->isProduction();
    }

    /** Gateways customers can use now, in admin sort order. */
    private static function activeRows(): Collection
    {
        return DB::table('payment_gateways')
            ->whereNull('deleted_at')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->filter(fn ($g) => self::isConfigured($g->provider_code, $g->instructions) && self::rightMode($g->provider_code))
            ->values();
    }

    /** @return Collection<int, array{value: string, label: string, hint: ?string}> */
    public static function available(): Collection
    {
        return self::activeRows()->map(fn ($g) => [
            'value' => $g->provider_code,
            'label' => $g->display_name,
            'hint' => $g->description,
        ]);
    }

    public static function isAvailable(string $code): bool
    {
        return self::available()->contains('value', $code);
    }

    /** The chosen method first, then other online methods, then paying by instructions. */
    public static function attemptOrder(string $preferred): Collection
    {
        return self::activeRows()
            ->pluck('provider_code')
            ->sortBy(fn (string $code) => $code === $preferred ? 0 : (self::needsInstructions($code) ? 2 : 1))
            ->values();
    }

    public static function instructions(string $code): ?string
    {
        return self::activeRows()->firstWhere('provider_code', $code)?->instructions;
    }
}
