<?php

namespace Database\Seeders;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Phone & accessories demo catalogue, customers, orders, coupons, and reviews for local/admin QA.
 * Idempotent: safe to run multiple times (matches on slug / SKU / email / order_number / coupon code).
 */
class PhoneShopDemoSeeder extends Seeder
{
    private function img(string $seed): string
    {
        return 'https://picsum.photos/seed/'.rawurlencode($seed).'/600/600';
    }

    public function run(): void
    {
        $now = now();
        $customerRoleId = DB::table('roles')->where('name', 'customer')->value('id');
        $adminUserId = DB::table('users')->where('email', 'admin@alladin.store')->value('id');
        $tzsId = DB::table('currencies')->where('code', 'TZS')->value('id');

        if (! $customerRoleId || ! $tzsId) {
            $this->command?->warn('PhoneShopDemoSeeder: run RoleSeeder and CurrencySeeder first. Skipping.');

            return;
        }

        $locChina = DB::table('shipping_locations')->where('name', 'China warehouse')->value('id');
        $locTransit = DB::table('shipping_locations')->where('name', 'International transit')->value('id');
        $locDar = DB::table('shipping_locations')->where('name', 'Dar es Salaam customs / hub')->value('id');
        $locDelivery = DB::table('shipping_locations')->where('name', 'Out for delivery')->value('id');
        $locDelivered = DB::table('shipping_locations')->where('name', 'Delivered')->value('id');

        // ── Categories ─────────────────────────────────────────────────────
        $categories = [
            ['name' => 'Smartphones', 'slug' => 'smartphones', 'description' => 'Android & iOS phones', 'sort_order' => 10],
            ['name' => 'Feature phones', 'slug' => 'feature-phones', 'description' => 'Classic keypad phones', 'sort_order' => 20],
            ['name' => 'Cases & covers', 'slug' => 'cases-covers', 'description' => 'Protective cases', 'sort_order' => 30],
            ['name' => 'Screen protectors', 'slug' => 'screen-protectors', 'description' => 'Glass & film', 'sort_order' => 40],
            ['name' => 'Chargers & cables', 'slug' => 'chargers-cables', 'description' => 'USB-C, Lightning, wall adapters', 'sort_order' => 50],
            ['name' => 'Power banks', 'slug' => 'power-banks', 'description' => 'Portable batteries', 'sort_order' => 60],
            ['name' => 'Audio', 'slug' => 'audio', 'description' => 'Earbuds & speakers', 'sort_order' => 70],
            ['name' => 'Wearables', 'slug' => 'wearables', 'description' => 'Smartwatches & bands', 'sort_order' => 80],
            ['name' => 'Memory & storage', 'slug' => 'memory-storage', 'description' => 'microSD cards & OTG', 'sort_order' => 90],
            ['name' => 'Mounts & holders', 'slug' => 'mounts-holders', 'description' => 'Car & desk phone holders', 'sort_order' => 100],
        ];

        foreach ($categories as $row) {
            DB::table('categories')->updateOrInsert(
                ['slug' => $row['slug']],
                array_merge($row, [
                    'parent_id' => null,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])
            );
        }

        $catIds = [];
        foreach (array_column($categories, 'slug') as $slug) {
            $catIds[$slug] = DB::table('categories')->where('slug', $slug)->value('id');
        }

        // ── Brands ─────────────────────────────────────────────────────────
        $brands = [
            ['name' => 'Samsung', 'slug' => 'samsung'],
            ['name' => 'Apple', 'slug' => 'apple'],
            ['name' => 'Xiaomi', 'slug' => 'xiaomi'],
            ['name' => 'Tecno', 'slug' => 'tecno'],
            ['name' => 'Infinix', 'slug' => 'infinix'],
            ['name' => 'Oppo', 'slug' => 'oppo'],
            ['name' => 'Realme', 'slug' => 'realme'],
            ['name' => 'Nokia', 'slug' => 'nokia'],
            ['name' => 'Anker', 'slug' => 'anker'],
            ['name' => 'JBL', 'slug' => 'jbl'],
            ['name' => 'Baseus', 'slug' => 'baseus'],
            ['name' => 'Belkin', 'slug' => 'belkin'],
        ];

        foreach ($brands as $row) {
            DB::table('brands')->updateOrInsert(
                ['slug' => $row['slug']],
                array_merge($row, [
                    'description' => $row['name'].' mobile accessories and devices.',
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])
            );
        }

        $brandIds = [];
        foreach (array_column($brands, 'slug') as $slug) {
            $brandIds[$slug] = DB::table('brands')->where('slug', $slug)->value('id');
        }

        // ── Products (SKU = unique key) ───────────────────────────────────
        $productRows = [
            ['sku' => 'SAM-S24U-512-TZ', 'name' => 'Samsung Galaxy S24 Ultra 512GB', 'slug' => 'samsung-galaxy-s24-ultra-512', 'cat' => 'smartphones', 'brand' => 'samsung', 'price' => 2890000, 'compare' => 3200000, 'stock' => 18, 'status' => 'active', 'desc' => 'Flagship with S Pen, 200MP camera, long battery.'],
            ['sku' => 'SAM-A55-256-BK', 'name' => 'Samsung Galaxy A55 256GB', 'slug' => 'samsung-galaxy-a55-256', 'cat' => 'smartphones', 'brand' => 'samsung', 'price' => 890000, 'compare' => 950000, 'stock' => 42, 'status' => 'active', 'desc' => 'Mid-range AMOLED, IP67, great cameras.'],
            ['sku' => 'TEC-C30-256', 'name' => 'Tecno Camon 30 256GB', 'slug' => 'tecno-camon-30-256', 'cat' => 'smartphones', 'brand' => 'tecno', 'price' => 520000, 'compare' => null, 'stock' => 55, 'status' => 'active', 'desc' => 'Portrait photography focused, fast charging.'],
            ['sku' => 'INF-N40-256', 'name' => 'Infinix Note 40 256GB', 'slug' => 'infinix-note-40-256', 'cat' => 'smartphones', 'brand' => 'infinix', 'price' => 480000, 'compare' => null, 'stock' => 38, 'status' => 'active', 'desc' => '120Hz AMOLED, big battery.'],
            ['sku' => 'XIA-RN13P-256', 'name' => 'Xiaomi Redmi Note 13 Pro 256GB', 'slug' => 'xiaomi-redmi-note-13-pro-256', 'cat' => 'smartphones', 'brand' => 'xiaomi', 'price' => 720000, 'compare' => 780000, 'stock' => 30, 'status' => 'active', 'desc' => '200MP main sensor, 67W charging.'],
            ['sku' => 'OPP-R12-128', 'name' => 'Oppo Reno 12 128GB', 'slug' => 'oppo-reno-12-128', 'cat' => 'smartphones', 'brand' => 'oppo', 'price' => 950000, 'compare' => null, 'stock' => 22, 'status' => 'active', 'desc' => 'Slim design, portrait engine, 80W SUPERVOOC.'],
            ['sku' => 'RLM-12P-256', 'name' => 'Realme 12 Pro+ 256GB', 'slug' => 'realme-12-pro-plus-256', 'cat' => 'smartphones', 'brand' => 'realme', 'price' => 680000, 'compare' => null, 'stock' => 25, 'status' => 'active', 'desc' => 'Periscope zoom, curved display.'],
            ['sku' => 'APL-IP15-128-RF', 'name' => 'iPhone 15 128GB (Certified)', 'slug' => 'iphone-15-128-certified', 'cat' => 'smartphones', 'brand' => 'apple', 'price' => 2400000, 'compare' => 2650000, 'stock' => 10, 'status' => 'active', 'desc' => 'USB-C, Dynamic Island, inspected device.'],
            ['sku' => 'NOK-105-4G', 'name' => 'Nokia 105 4G', 'slug' => 'nokia-105-4g', 'cat' => 'feature-phones', 'brand' => 'nokia', 'price' => 65000, 'compare' => null, 'stock' => 200, 'status' => 'active', 'desc' => 'Dual SIM, long standby, loudspeaker.'],
            ['sku' => 'SAM-S24U-CLEAR', 'name' => 'Clear case for Galaxy S24 Ultra', 'slug' => 'clear-case-galaxy-s24-ultra', 'cat' => 'cases-covers', 'brand' => 'samsung', 'price' => 42000, 'compare' => 55000, 'stock' => 120, 'status' => 'active', 'desc' => 'Anti-yellow TPU, raised camera ring.'],
            ['sku' => 'BAS-IP15-SIL', 'name' => 'Silicone case iPhone 15', 'slug' => 'silicone-case-iphone-15', 'cat' => 'cases-covers', 'brand' => 'baseus', 'price' => 28000, 'compare' => null, 'stock' => 85, 'status' => 'active', 'desc' => 'Soft-touch silicone, MagSafe compatible.'],
            ['sku' => 'ACC-TG-S24', 'name' => 'Tempered glass Galaxy S24 / S24+', 'slug' => 'tempered-glass-galaxy-s24', 'cat' => 'screen-protectors', 'brand' => 'baseus', 'price' => 15000, 'compare' => null, 'stock' => 4, 'status' => 'active', 'desc' => '9H hardness, install tray included.'],
            ['sku' => 'ANK-20W-USBC', 'name' => 'Anker 20W USB-C fast charger', 'slug' => 'anker-20w-usb-c-charger', 'cat' => 'chargers-cables', 'brand' => 'anker', 'price' => 45000, 'compare' => 52000, 'stock' => 150, 'status' => 'active', 'desc' => 'Compact wall adapter, PowerIQ 3.0.'],
            ['sku' => 'ACC-CABLE-USBC-2M', 'name' => 'Braided USB-C cable 2m (60W)', 'slug' => 'usb-c-cable-2m-60w', 'cat' => 'chargers-cables', 'brand' => 'belkin', 'price' => 22000, 'compare' => null, 'stock' => 2, 'status' => 'active', 'desc' => 'Durable braid, e-marker chip.'],
            ['sku' => 'ANK-PB-10K', 'name' => 'Anker PowerCore 10000mAh', 'slug' => 'anker-powercore-10000', 'cat' => 'power-banks', 'brand' => 'anker', 'price' => 85000, 'compare' => 95000, 'stock' => 60, 'status' => 'active', 'desc' => 'Slim 10K, PowerIQ output.'],
            ['sku' => 'XIA-PB-20K', 'name' => 'Xiaomi 20000mAh 33W power bank', 'slug' => 'xiaomi-20000mah-power-bank', 'cat' => 'power-banks', 'brand' => 'xiaomi', 'price' => 118000, 'compare' => null, 'stock' => 40, 'status' => 'active', 'desc' => 'Two-way fast charge, USB-C + USB-A.'],
            ['sku' => 'JBL-GO4-BK', 'name' => 'JBL Go 4 Bluetooth speaker', 'slug' => 'jbl-go-4-bluetooth', 'cat' => 'audio', 'brand' => 'jbl', 'price' => 95000, 'compare' => 110000, 'stock' => 45, 'status' => 'active', 'desc' => 'IP67, punchy bass for the size.'],
            ['sku' => 'SAM-BUDS-FE-WH', 'name' => 'Samsung Galaxy Buds FE', 'slug' => 'samsung-galaxy-buds-fe', 'cat' => 'audio', 'brand' => 'samsung', 'price' => 220000, 'compare' => 250000, 'stock' => 33, 'status' => 'active', 'desc' => 'ANC, comfortable fit, long battery.'],
            ['sku' => 'XIA-BAND-8', 'name' => 'Xiaomi Smart Band 8', 'slug' => 'xiaomi-smart-band-8', 'cat' => 'wearables', 'brand' => 'xiaomi', 'price' => 95000, 'compare' => null, 'stock' => 70, 'status' => 'active', 'desc' => 'AMOLED display, 150+ sport modes.'],
            ['sku' => 'SAM-WFE-44', 'name' => 'Samsung Galaxy Watch FE 44mm', 'slug' => 'samsung-galaxy-watch-fe-44', 'cat' => 'wearables', 'brand' => 'samsung', 'price' => 520000, 'compare' => null, 'stock' => 15, 'status' => 'active', 'desc' => 'Wear OS, body composition, sleep coaching.'],
            ['sku' => 'SAM-MICROSD-128', 'name' => 'Samsung EVO Plus microSD 128GB', 'slug' => 'samsung-evo-plus-microsd-128', 'cat' => 'memory-storage', 'brand' => 'samsung', 'price' => 35000, 'compare' => null, 'stock' => 90, 'status' => 'active', 'desc' => 'U3 V30, adapter included.'],
            ['sku' => 'ACC-MOUNT-CAR', 'name' => 'Magnetic car vent phone mount', 'slug' => 'magnetic-car-phone-mount', 'cat' => 'mounts-holders', 'brand' => 'baseus', 'price' => 28000, 'compare' => null, 'stock' => 100, 'status' => 'active', 'desc' => 'Strong magnets, fits most vents.'],
            ['sku' => 'SAM-TAB-DRAFT', 'name' => 'Samsung Tab accessory kit (draft)', 'slug' => 'samsung-tab-kit-draft', 'cat' => 'mounts-holders', 'brand' => 'samsung', 'price' => 150000, 'compare' => null, 'stock' => 0, 'status' => 'draft', 'desc' => 'Draft listing — not visible in shop.'],
        ];

        $productIdBySku = [];

        foreach ($productRows as $row) {
            if (empty($catIds[$row['cat']]) || empty($brandIds[$row['brand']])) {
                continue;
            }
            DB::table('products')->updateOrInsert(
                ['sku' => $row['sku']],
                [
                    'category_id' => $catIds[$row['cat']],
                    'brand_id' => $brandIds[$row['brand']],
                    'name' => $row['name'],
                    'slug' => $row['slug'],
                    'description' => $row['desc'],
                    'price_tzs' => $row['price'],
                    'compare_at_price_tzs' => $row['compare'],
                    'stock_quantity' => $row['stock'],
                    'status' => $row['status'],
                    'sort_order' => 0,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
            $productIdBySku[$row['sku']] = DB::table('products')->where('sku', $row['sku'])->value('id');
        }

        // ── Product images (primary + url for storefront) ─────────────────
        foreach ($productIdBySku as $sku => $pid) {
            if (! $pid) {
                continue;
            }
            $url = $this->img($sku);
            $exists = DB::table('product_images')->where('product_id', $pid)->whereNull('deleted_at')->exists();
            if ($exists) {
                continue;
            }
            DB::table('product_images')->insert([
                'product_id' => $pid,
                'path' => 'seed/'.Str::slug($sku).'.jpg',
                'image_url' => $url,
                'sort_order' => 0,
                'is_primary' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // ── Customers ─────────────────────────────────────────────────────
        $customers = [
            ['name' => 'Neema Mwalimu', 'email' => 'neema.demo@example.com', 'phone' => '712100001'],
            ['name' => 'Juma Omar', 'email' => 'juma.demo@example.com', 'phone' => '712100002'],
            ['name' => 'Salma Kijichi', 'email' => 'salma.demo@example.com', 'phone' => '712100003'],
            ['name' => 'David Mushi', 'email' => 'david.demo@example.com', 'phone' => '712100004'],
            ['name' => 'Grace Mrema', 'email' => 'grace.demo@example.com', 'phone' => '712100005'],
        ];

        $customerIds = [];
        foreach ($customers as $c) {
            $user = User::query()->updateOrCreate(
                ['email' => $c['email']],
                [
                    'name' => $c['name'],
                    'password' => Str::random(40),
                    'role_id' => $customerRoleId,
                    'country_code' => '+255',
                    'phone' => $c['phone'],
                ]
            );
            $customerIds[] = $user->id;
        }

        // ── Coupons ───────────────────────────────────────────────────────
        DB::table('coupons')->updateOrInsert(
            ['code' => 'PHONE10'],
            [
                'type' => 'percentage',
                'value' => 10,
                'minimum_order_tzs' => 150000,
                'maximum_discount_tzs' => 150000,
                'usage_limit' => 500,
                'usage_count' => 3,
                'is_active' => true,
                'expires_at' => Carbon::now()->addMonths(6),
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
        DB::table('coupons')->updateOrInsert(
            ['code' => 'CASES5000'],
            [
                'type' => 'fixed',
                'value' => 5000,
                'minimum_order_tzs' => 40000,
                'maximum_discount_tzs' => null,
                'usage_limit' => null,
                'usage_count' => 0,
                'is_active' => true,
                'expires_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        $couponPhone10Id = DB::table('coupons')->where('code', 'PHONE10')->value('id');

        // ── Demo orders ─────────────────────────────────────────────────────
        $demoMarker = 'DEMO-ALLADIN-';

        $p = static function (string $sku) use ($productIdBySku) {
            $id = $productIdBySku[$sku] ?? null;
            if (! $id) {
                throw new \RuntimeException('Missing product '.$sku);
            }
            $row = DB::table('products')->where('id', $id)->first();

            return [$id, $row];
        };

        if (DB::table('orders')->where('order_number', $demoMarker.'10001')->doesntExist()) {
            // Order 1: paid, delivered, 2 lines
            [$id1, $row1] = $p('SAM-A55-256-BK');
            [$id2, $row2] = $p('ANK-20W-USBC');
            $sub1 = $row1->price_tzs + $row2->price_tzs * 2;
            $ship1 = 25000;
            $disc1 = (int) round($sub1 * 0.10);
            $total1 = $sub1 + $ship1 - $disc1;

            $oid1 = DB::table('orders')->insertGetId([
                'order_number' => $demoMarker.'10001',
                'user_id' => $customerIds[0],
                'guest_email' => null,
                'guest_phone' => null,
                'customer_name' => $customers[0]['name'],
                'customer_phone' => '+255'.$customers[0]['phone'],
                'customer_email' => $customers[0]['email'],
                'shipping_address_line1' => 'Mikocheni B, Ali Hassan Mwinyi Rd',
                'shipping_city' => 'Dar es Salaam',
                'shipping_region' => 'Kinondoni',
                'shipping_country' => 'Tanzania',
                'shipping_notes' => 'Call before delivery',
                'payment_method' => 'cash_on_delivery',
                'payment_status' => 'paid',
                'order_status' => 'delivered',
                'currency_id' => $tzsId,
                'current_shipping_location_id' => $locDelivered,
                'coupon_id' => $couponPhone10Id,
                'subtotal_tzs' => $sub1,
                'shipping_fee_tzs' => $ship1,
                'discount_tzs' => $disc1,
                'coupon_code' => 'PHONE10',
                'total_tzs' => $total1,
                'created_at' => Carbon::now()->subDays(5),
                'updated_at' => $now,
            ]);

            DB::table('order_items')->insert([
                [
                    'order_id' => $oid1,
                    'product_id' => $id1,
                    'product_name' => $row1->name,
                    'sku' => $row1->sku,
                    'quantity' => 1,
                    'unit_price_tzs' => $row1->price_tzs,
                    'line_total_tzs' => $row1->price_tzs,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'order_id' => $oid1,
                    'product_id' => $id2,
                    'product_name' => $row2->name,
                    'sku' => $row2->sku,
                    'quantity' => 2,
                    'unit_price_tzs' => $row2->price_tzs,
                    'line_total_tzs' => $row2->price_tzs * 2,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);

            DB::table('payments')->insert([
                'order_id' => $oid1,
                'provider' => 'cod',
                'amount_tzs' => $total1,
                'status' => 'completed',
                'external_reference' => $demoMarker.'PAY-10001',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            foreach ([
                [$locChina, 'Packed at warehouse'],
                [$locTransit, 'In transit to TZ'],
                [$locDar, 'Cleared customs'],
                [$locDelivery, 'Courier out for delivery'],
                [$locDelivered, 'Delivered to customer'],
            ] as $ev) {
                DB::table('order_shipment_events')->insert([
                    'order_id' => $oid1,
                    'shipping_location_id' => $ev[0],
                    'note' => $ev[1],
                    'created_by_user_id' => $adminUserId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            // Order 2: shipped
            [$id3, $row3] = $p('SAM-S24U-512-TZ');
            $sub2 = $row3->price_tzs;
            $ship2 = 35000;
            $total2 = $sub2 + $ship2;

            $oid2 = DB::table('orders')->insertGetId([
                'order_number' => $demoMarker.'10002',
                'user_id' => $customerIds[1],
                'customer_name' => $customers[1]['name'],
                'customer_phone' => '+255'.$customers[1]['phone'],
                'customer_email' => $customers[1]['email'],
                'shipping_address_line1' => 'Masaki, Toure Drive',
                'shipping_city' => 'Dar es Salaam',
                'shipping_region' => 'Kinondoni',
                'shipping_country' => 'Tanzania',
                'shipping_notes' => null,
                'payment_method' => 'selcom',
                'payment_status' => 'paid',
                'order_status' => 'shipped',
                'currency_id' => $tzsId,
                'current_shipping_location_id' => $locTransit,
                'coupon_id' => null,
                'subtotal_tzs' => $sub2,
                'shipping_fee_tzs' => $ship2,
                'discount_tzs' => 0,
                'coupon_code' => null,
                'total_tzs' => $total2,
                'created_at' => Carbon::now()->subDays(2),
                'updated_at' => $now,
            ]);

            DB::table('order_items')->insert([
                'order_id' => $oid2,
                'product_id' => $id3,
                'product_name' => $row3->name,
                'sku' => $row3->sku,
                'quantity' => 1,
                'unit_price_tzs' => $row3->price_tzs,
                'line_total_tzs' => $row3->price_tzs,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            DB::table('payments')->insert([
                'order_id' => $oid2,
                'provider' => 'selcom',
                'amount_tzs' => $total2,
                'status' => 'completed',
                'external_reference' => 'SEL-'.Str::upper(Str::random(10)),
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            DB::table('order_shipment_events')->insert([
                [
                    'order_id' => $oid2,
                    'shipping_location_id' => $locChina,
                    'note' => 'Order confirmed',
                    'created_by_user_id' => $adminUserId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'order_id' => $oid2,
                    'shipping_location_id' => $locTransit,
                    'note' => 'Departed consolidation hub',
                    'created_by_user_id' => $adminUserId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);

            // Order 3: awaiting fulfillment
            [$id4, $row4] = $p('XIA-RN13P-256');
            $sub3 = $row4->price_tzs;
            $oid3 = DB::table('orders')->insertGetId([
                'order_number' => $demoMarker.'10003',
                'user_id' => $customerIds[2],
                'customer_name' => $customers[2]['name'],
                'customer_phone' => '+255'.$customers[2]['phone'],
                'customer_email' => $customers[2]['email'],
                'shipping_address_line1' => 'Ubungo External, Morogoro Rd',
                'shipping_city' => 'Dar es Salaam',
                'shipping_region' => 'Ubungo',
                'shipping_country' => 'Tanzania',
                'shipping_notes' => null,
                'payment_method' => 'cash_on_delivery',
                'payment_status' => 'paid',
                'order_status' => 'awaiting_fulfillment',
                'currency_id' => $tzsId,
                'current_shipping_location_id' => $locChina,
                'subtotal_tzs' => $sub3,
                'shipping_fee_tzs' => 20000,
                'discount_tzs' => 0,
                'total_tzs' => $sub3 + 20000,
                'created_at' => Carbon::now()->subDay(),
                'updated_at' => $now,
            ]);

            DB::table('order_items')->insert([
                'order_id' => $oid3,
                'product_id' => $id4,
                'product_name' => $row4->name,
                'sku' => $row4->sku,
                'quantity' => 1,
                'unit_price_tzs' => $row4->price_tzs,
                'line_total_tzs' => $row4->price_tzs,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            // Order 4: pending payment
            [$id5, $row5] = $p('JBL-GO4-BK');
            $sub4 = $row5->price_tzs * 3;
            $oid4 = DB::table('orders')->insertGetId([
                'order_number' => $demoMarker.'10004',
                'user_id' => $customerIds[3],
                'customer_name' => $customers[3]['name'],
                'customer_phone' => '+255'.$customers[3]['phone'],
                'customer_email' => $customers[3]['email'],
                'shipping_address_line1' => 'Mwenge, Sam Nujoma Road',
                'shipping_city' => 'Dar es Salaam',
                'shipping_region' => 'Kinondoni',
                'shipping_country' => 'Tanzania',
                'shipping_notes' => null,
                'payment_method' => 'selcom',
                'payment_status' => 'unpaid',
                'order_status' => 'pending_payment',
                'currency_id' => $tzsId,
                'current_shipping_location_id' => null,
                'subtotal_tzs' => $sub4,
                'shipping_fee_tzs' => 15000,
                'discount_tzs' => 0,
                'total_tzs' => $sub4 + 15000,
                'created_at' => Carbon::now()->subHours(6),
                'updated_at' => $now,
            ]);
            DB::table('order_items')->insert([
                'order_id' => $oid4,
                'product_id' => $id5,
                'product_name' => $row5->name,
                'sku' => $row5->sku,
                'quantity' => 3,
                'unit_price_tzs' => $row5->price_tzs,
                'line_total_tzs' => $row5->price_tzs * 3,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } else {
            $this->command?->info('Demo orders already seeded (DEMO-ALLADIN-*); skipped.');
        }

        // ── Reviews ─────────────────────────────────────────────────────────
        $reviewProduct = $productIdBySku['SAM-A55-256-BK'];
        $reviewProduct2 = $productIdBySku['ANK-PB-10K'];

        $reviews = [
            [$reviewProduct, $customerIds[0], 5, 'Great mid-range phone', 'Battery lasts two full days for me.'],
            [$reviewProduct, $customerIds[1], 4, 'Solid A55', 'Camera is good in daylight.'],
            [$reviewProduct2, $customerIds[2], 5, 'Compact power bank', 'Fits in pocket, charges fast.'],
        ];

        foreach ($reviews as [$prodId, $uid, $rating, $title, $body]) {
            $exists = DB::table('product_reviews')
                ->where('product_id', $prodId)
                ->where('user_id', $uid)
                ->whereNull('deleted_at')
                ->exists();
            if ($exists) {
                continue;
            }
            DB::table('product_reviews')->insert([
                'product_id' => $prodId,
                'user_id' => $uid,
                'rating' => $rating,
                'title' => $title,
                'body' => $body,
                'is_approved' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $pendingReviewProd = $productIdBySku['JBL-GO4-BK'] ?? null;
        if ($pendingReviewProd && ! DB::table('product_reviews')->where('product_id', $pendingReviewProd)->where('user_id', $customerIds[4])->exists()) {
            DB::table('product_reviews')->insert([
                'product_id' => $pendingReviewProd,
                'user_id' => $customerIds[4],
                'rating' => 4,
                'title' => 'Loud for size',
                'body' => 'Please approve — want to share with others.',
                'is_approved' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        // ── Wishlists ───────────────────────────────────────────────────────
        $wl = [
            [$customerIds[0], $productIdBySku['SAM-S24U-512-TZ'] ?? null],
            [$customerIds[0], $productIdBySku['SAM-BUDS-FE-WH'] ?? null],
            [$customerIds[1], $productIdBySku['TEC-C30-256'] ?? null],
        ];
        foreach ($wl as [$uid, $pid]) {
            if (! $pid) {
                continue;
            }
            DB::table('wishlists')->updateOrInsert(
                ['user_id' => $uid, 'product_id' => $pid],
                ['created_at' => $now, 'updated_at' => $now]
            );
        }

        $this->command?->info('PhoneShopDemoSeeder: categories, brands, products, customers, coupons, orders, reviews, wishlists ready.');
        $this->command?->line('Demo customers: neema.demo@example.com … grace.demo@example.com — password: password');
        $this->command?->line('Coupons: PHONE10 (10% off 150k+), CASES5000 (5k off cases 40k+)');
        $this->command?->line('Demo orders start with order number prefix: '.$demoMarker);
    }
}
