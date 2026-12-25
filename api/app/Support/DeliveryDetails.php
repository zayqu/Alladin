<?php

namespace App\Support;

/** Checks that an order can actually be delivered: a real-looking contact, phone and address. */
class DeliveryDetails
{
    /**
     * Tidies the values in $data and returns the problems found, keyed by form field.
     *
     * @return array<string, string>
     */
    public static function check(array &$data): array
    {
        foreach (['customer_name', 'customer_phone', 'shipping_address_line1', 'shipping_city', 'shipping_region', 'shipping_country'] as $key) {
            if (isset($data[$key])) {
                $data[$key] = trim((string) preg_replace('/\s+/u', ' ', $data[$key]));
            }
        }

        $errors = [];
        $name = $data['customer_name'];
        $city = $data['shipping_city'];
        $address = $data['shipping_address_line1'];

        if (self::letters($name) < 2 || preg_match('/\d/', $name)) {
            $errors['customer_name'] = 'Enter the full name of the person receiving the order.';
        }

        $country = self::match($data['shipping_country'] ?? 'Tanzania', config('delivery.countries'));
        if ($country === null) {
            $errors['shipping_country'] = 'Choose a country, for example Tanzania.';
        } else {
            $data['shipping_country'] = $country;
        }

        if (! self::isPhone($data['customer_phone'], $country)) {
            $errors['customer_phone'] = $country === 'Tanzania'
                ? 'Enter a valid phone number, for example 0712 345 678. For a foreign number, start with + and the country code.'
                : 'Enter a valid phone number, starting with + and the country code.';
        }

        if (self::letters($city) < 2 || preg_match('/\d/', $city) || self::same($city, $name)) {
            $errors['shipping_city'] = 'Enter the city or town, for example Dar es Salaam.';
        }

        $region = $data['shipping_region'] ?? '';
        if ($country === 'Tanzania' && $region !== '') {
            $known = self::match((string) preg_replace('/\s+region$/i', '', $region), config('delivery.tanzania_regions'));
            if ($known === null) {
                $errors['shipping_region'] = 'Choose the region, for example Dar es Salaam, Arusha or Mwanza.';
            } else {
                $data['shipping_region'] = $known;
            }
        }

        $detailed = str_contains($address, ' ') || preg_match('/\d/', $address);
        if (mb_strlen($address) < 5 || self::letters($address) < 3 || ! $detailed || self::same($address, $name) || self::same($address, $city)) {
            $errors['shipping_address_line1'] = 'Add more detail so we can find you: street, area, and house number or a nearby landmark.';
        }

        return $errors;
    }

    /** Where the customer is, from their device's time zone. Needs no location permission. */
    public static function countryFromTimezone(string $timezone, ?string $phoneCode = null): ?string
    {
        // Some devices in Tanzania report the shared Nairobi zone.
        if ($timezone === 'Africa/Nairobi' && $phoneCode === '+255') {
            return 'Tanzania';
        }

        return config('delivery.countries')[self::countryCodeFromTimezone($timezone)] ?? null;
    }

    public static function countryCodeFromTimezone(string $timezone): ?string
    {
        if (! in_array($timezone, timezone_identifiers_list(\DateTimeZone::ALL_WITH_BC), true)) {
            return null;
        }

        $code = (new \DateTimeZone($timezone))->getLocation()['country_code'] ?? '';

        return isset(config('delivery.countries')[$code]) ? $code : null;
    }

    private static function isPhone(string $phone, ?string $country): bool
    {
        if (! preg_match('/^\+?[\d\s().-]+$/', $phone)) {
            return false;
        }

        $digits = (string) preg_replace('/\D/', '', $phone);
        if (preg_match('/^(\d)\1+$/', $digits)) {
            return false;
        }

        $foreign = str_starts_with($phone, '+') && ! str_starts_with($digits, '255');
        if ($country === 'Tanzania' && ! $foreign) {
            return preg_match('/^(?:255|0)?[267]\d{8}$/', $digits) === 1;
        }

        return strlen($digits) >= 7 && strlen($digits) <= 15;
    }

    private static function letters(string $value): int
    {
        return (int) preg_match_all('/\p{L}/u', $value);
    }

    private static function same(string $a, string $b): bool
    {
        return mb_strtolower($a) === mb_strtolower($b);
    }

    private static function match(string $value, array $options): ?string
    {
        foreach ($options as $option) {
            if (self::same($value, $option)) {
                return $option;
            }
        }

        return null;
    }
}
