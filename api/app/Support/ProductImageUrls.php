<?php

namespace App\Support;

final class ProductImageUrls
{
    /**
     * @return array<int, string>
     */
    public static function parseList(mixed $raw): array
    {
        if ($raw === null) {
            return [];
        }

        if (is_array($raw)) {
            return array_values(array_filter(array_map(
                fn ($value) => self::stringOrNull($value),
                $raw
            )));
        }

        $parts = preg_split('/\s*,\s*/', (string) $raw) ?: [];

        return array_values(array_filter(array_map(
            fn ($part) => self::stringOrNull($part),
            $parts
        )));
    }

    public static function isValid(string $url): bool
    {
        if (! filter_var($url, FILTER_VALIDATE_URL)) {
            return false;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));

        return in_array($scheme, ['http', 'https'], true);
    }

    private static function stringOrNull(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = trim((string) $value);

        return $trimmed === '' ? null : $trimmed;
    }
}
