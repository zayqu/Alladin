<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class MoneyConverter
{
    /** @var array<string, float>|null */
    private static ?array $rates = null;

    /**
     * How many TZS equal 1 unit of the given currency code.
     */
    public static function rateToTzs(string $currencyCode): ?float
    {
        $code = strtoupper(trim($currencyCode));
        if ($code === 'TZS') {
            return 1.0;
        }

        $rates = self::loadRates();

        return $rates[$code] ?? null;
    }

    public static function toTzs(float $amount, string $currencyCode): ?float
    {
        $rate = self::rateToTzs($currencyCode);
        if ($rate === null || $rate <= 0) {
            return null;
        }

        return round($amount * $rate, 2);
    }

    public static function fromTzs(float $amountTzs, string $currencyCode): ?float
    {
        $rate = self::rateToTzs($currencyCode);
        if ($rate === null || $rate <= 0) {
            return null;
        }

        return round($amountTzs / $rate, 6);
    }

    public static function convert(float $amount, string $fromCode, string $toCode): ?float
    {
        $from = strtoupper(trim($fromCode));
        $to = strtoupper(trim($toCode));
        if ($from === $to) {
            return round($amount, 6);
        }

        $tzs = self::toTzs($amount, $from);
        if ($tzs === null) {
            return null;
        }

        return self::fromTzs($tzs, $to);
    }

    public static function isKnownCurrency(string $currencyCode): bool
    {
        $code = strtoupper(trim($currencyCode));

        return $code === 'TZS' || (self::loadRates()[$code] ?? 0) > 0; // without a rate it cannot be used
    }

    /** @return array<string, float> */
    private static function loadRates(): array
    {
        if (self::$rates !== null) {
            return self::$rates;
        }

        self::$rates = DB::table('currencies')
            ->whereNull('deleted_at')
            ->where('is_active', true)
            ->pluck('rate_to_tzs', 'code')
            ->mapWithKeys(fn ($rate, $code) => [strtoupper((string) $code) => (float) $rate])
            ->all();

        return self::$rates;
    }

    public static function clearCache(): void
    {
        self::$rates = null;
    }
}
