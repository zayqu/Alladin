<?php

namespace Tests\Feature;

use App\Support\DeliveryDetails;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class DeliveryDetailsTest extends TestCase
{
    private const GOOD = [
        'customer_name' => 'Asha Juma', 'customer_phone' => '0712 345 678', 'shipping_address_line1' => 'Plot 12, Kariakoo',
        'shipping_city' => 'Dar es Salaam', 'shipping_region' => 'dar es salaam region', 'shipping_country' => 'tanzania',
    ];

    public function test_good_details_pass_and_are_tidied(): void
    {
        $data = self::GOOD;
        $this->assertSame([], DeliveryDetails::check($data));
        $this->assertSame('Tanzania', $data['shipping_country']);
    }

    #[DataProvider('accepted')]
    public function test_accepts(array $change): void
    {
        $data = array_merge(self::GOOD, $change);
        $this->assertSame([], DeliveryDetails::check($data));
    }

    public static function accepted(): array
    {
        return [
            'phone without zero, as saved on accounts' => [['customer_phone' => '712345678']],
            'phone with country code' => [['customer_phone' => '+255 712 345 678']],
            'foreign phone in Tanzania' => [['customer_phone' => '+86 138 0013 8000']],
            'no region from the older app' => [['shipping_region' => '']],
            'another country' => [['shipping_country' => 'Zambia', 'shipping_region' => 'Lusaka Province', 'shipping_city' => 'Lusaka', 'customer_phone' => '+260 977 123 456']],
            'accents' => [['shipping_country' => 'Côte d’Ivoire', 'shipping_region' => '', 'shipping_city' => 'Séguéla', 'customer_phone' => '+225 0712345678']],
        ];
    }

    #[DataProvider('rejected')]
    public function test_rejects(array $change, string $field): void
    {
        $data = array_merge(self::GOOD, $change);
        $this->assertSame([$field], array_keys(DeliveryDetails::check($data)));
    }

    public static function rejected(): array
    {
        return [
            'one word address' => [['shipping_address_line1' => 'Maziku'], 'shipping_address_line1'],
            'address is the name' => [['shipping_address_line1' => 'asha juma'], 'shipping_address_line1'],
            'address is only numbers' => [['shipping_address_line1' => '12345 678'], 'shipping_address_line1'],
            'city is the name' => [['shipping_city' => 'Asha Juma'], 'shipping_city'],
            'city is a number' => [['shipping_city' => '0712345678'], 'shipping_city'],
            'no country' => [['shipping_country' => ''], 'shipping_country'],
            'made up country' => [['shipping_country' => 'go'], 'shipping_country'],
            'short phone' => [['customer_phone' => '0712'], 'customer_phone'],
            'repeated phone' => [['customer_phone' => '0000000000'], 'customer_phone'],
            'letters in phone' => [['customer_phone' => 'call me 0712345678'], 'customer_phone'],
        ];
    }

    public function test_every_country_has_its_real_code_and_the_list_goes_by_name(): void
    {
        $countries = config('delivery.countries');
        $this->assertSame(['Vietnam', 'Vanuatu', 'Yemen', 'Zimbabwe'], [$countries['VN'], $countries['VU'], $countries['YE'], $countries['ZW']]);
        $this->assertSame('Vietnam', DeliveryDetails::countryFromTimezone('Asia/Ho_Chi_Minh'));
        foreach (['+84' => 'Vietnam', '+1' => 'United States', '+44' => 'United Kingdom', '+999' => null, '' => null] as $code => $country) {
            $this->assertSame($country, DeliveryDetails::countryFromPhoneCode((string) $code));
        }
        $this->assertSame([], array_diff(config('delivery.phone_codes'), array_keys($countries)));
    }
}
