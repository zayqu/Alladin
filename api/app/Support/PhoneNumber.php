<?php

namespace App\Support;

class PhoneNumber
{
    /** Normalize dial code to +{digits} (e.g. "255" → "+255"). */
    public static function normalizeCountryCode(?string $code): string
    {
        if ($code === null || $code === '') {
            return '';
        }

        $digits = preg_replace('/\D+/', '', $code);

        return $digits !== '' ? '+'.$digits : trim($code);
    }

    /**
     * Normalize national phone digits for storage and lookup.
     * Strips spaces/dashes, leading 0, and duplicate country prefix when pasted into the phone field.
     */
    public static function normalizeNational(?string $phone, ?string $countryCode = null): string
    {
        if ($phone === null || $phone === '') {
            return '';
        }

        $digits = preg_replace('/\D+/', '', $phone);
        if ($digits === '') {
            return trim($phone);
        }

        if ($countryCode) {
            $ccDigits = preg_replace('/\D+/', '', $countryCode);
            if ($ccDigits !== '' && str_starts_with($digits, $ccDigits)) {
                $digits = substr($digits, strlen($ccDigits));
            }
        }

        $digits = ltrim($digits, '0');

        return $digits;
    }

    /** @return array{country_code: string, phone: string} */
    public static function pair(?string $countryCode, ?string $phone): array
    {
        $cc = self::normalizeCountryCode($countryCode);

        return [
            'country_code' => $cc,
            'phone' => self::normalizeNational($phone, $cc),
        ];
    }
}
