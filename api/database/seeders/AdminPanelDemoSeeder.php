<?php

namespace Database\Seeders;

use App\Models\StoreSetting;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Fills every admin panel section not covered by PhoneShopDemoSeeder.
 * Idempotent — safe to re-run.
 */
class AdminPanelDemoSeeder extends Seeder
{
    private function img(string $seed, int $w = 600, int $h = 600): string
    {
        return 'https://picsum.photos/seed/'.rawurlencode($seed).'/'.$w.'/'.$h;
    }

    public function run(): void
    {
        $now = now();
        $tzsId = DB::table('currencies')->where('code', 'TZS')->value('id');
        $adminUserId = DB::table('users')->where('email', 'admin@alladin.store')->value('id');
        $managerRoleId = DB::table('roles')->where('name', 'manager')->value('id');
        $staffRoleId = DB::table('roles')->where('name', 'staff')->value('id');

        if (! $tzsId) {
            $this->command?->warn('AdminPanelDemoSeeder: currencies missing. Skipping.');

            return;
        }

        // ── Store settings (General / Store pages) ─────────────────────────
        $settings = StoreSetting::current();
        $settings->fill([
            'store_name' => 'Alladin',
            'tagline' => 'Products from China, delivered worldwide',
            'description' => 'Smartphones, cases, chargers, and audio gear with consolidated shipping from China.',
            'email' => 'hello@alladin.store',
            'phone' => '+44 20 7946 0000',
            'address' => 'Guangzhou, China',
            'logo_url' => $this->img('alladin-store-logo', 256, 256),
            'primary_color' => '#eaae36',
            'secondary_color' => '#0a0a0a',
            'welcome_message' => 'Free shipping on orders over TZS 500,000',
            'guest_checkout' => true,
            'show_out_of_stock' => true,
            'maintenance_mode' => false,
        ]);
        $settings->save();

        // ── Team users (Settings → Users & Roles) ──────────────────────────
        if ($managerRoleId) {
            User::query()->firstOrCreate(
                ['email' => 'manager@alladin.store'],
                [
                    'name' => 'Store Manager',
                    'password' => Hash::make(Str::random(40)),
                    'role_id' => $managerRoleId,
                    'country_code' => '+44',
                    'phone' => '712000001',
                ]
            );
        }
        if ($staffRoleId) {
            User::query()->firstOrCreate(
                ['email' => 'staff@alladin.store'],
                [
                    'name' => 'Shop Staff',
                    'password' => Hash::make(Str::random(40)),
                    'role_id' => $staffRoleId,
                    'country_code' => '+44',
                    'phone' => '712000002',
                ]
            );
        }

        // ── Customer groups ───────────────────────────────────────────────
        $groups = [
            ['name' => 'Retail', 'slug' => 'retail', 'description' => 'Standard shoppers', 'default_discount_percent' => null, 'sort_order' => 10],
            ['name' => 'VIP', 'slug' => 'vip', 'description' => 'Repeat buyers — 5% off', 'default_discount_percent' => 5, 'sort_order' => 20],
            ['name' => 'Wholesale', 'slug' => 'wholesale', 'description' => 'Bulk resellers', 'default_discount_percent' => 12, 'sort_order' => 30],
        ];
        foreach ($groups as $g) {
            DB::table('customer_groups')->updateOrInsert(
                ['slug' => $g['slug']],
                array_merge($g, ['is_active' => true, 'created_at' => $now, 'updated_at' => $now])
            );
        }
        $vipGroupId = DB::table('customer_groups')->where('slug', 'vip')->value('id');
        if ($vipGroupId) {
            DB::table('users')->where('email', 'neema.demo@example.com')->update(['customer_group_id' => $vipGroupId]);
        }

        // ── Tax rules ─────────────────────────────────────────────────────
        DB::table('tax_rules')->updateOrInsert(
            ['name' => 'VAT (standard)'],
            [
                'region_label' => 'Whole country',
                'country_code' => null,
                'rate_percent' => 18,
                'tax_class' => 'standard',
                'based_on' => 'shipping',
                'priority' => 1,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
        DB::table('tax_rules')->updateOrInsert(
            ['name' => 'Export zero-rated'],
            [
                'region_label' => 'International',
                'country_code' => null,
                'rate_percent' => 0,
                'tax_class' => 'zero',
                'based_on' => 'billing',
                'priority' => 2,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        // ── Warehouses ────────────────────────────────────────────────────
        $warehouses = [
            ['code' => 'CN-GZ', 'name' => 'Guangzhou Warehouse', 'city' => 'Guangzhou', 'region' => 'Guangdong', 'phone' => '+86 20 0000 1111', 'address_line' => 'Panyu District'],
            ['code' => 'CN-SZ', 'name' => 'Shenzhen Warehouse', 'city' => 'Shenzhen', 'region' => 'Guangdong', 'phone' => '+86 755 0000 1112', 'address_line' => 'Bao’an District'],
        ];
        foreach ($warehouses as $w) {
            DB::table('warehouses')->updateOrInsert(
                ['code' => $w['code']],
                array_merge($w, [
                    'country' => 'China',
                    'is_active' => true,
                    'sort_order' => 0,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])
            );
        }
        $mainWarehouseId = DB::table('warehouses')->where('code', 'CN-GZ')->value('id');

        // ── Suppliers ───────────────────────────────────────────────────
        $suppliers = [
            ['code' => 'SUP-SHENZHEN', 'company_name' => 'Shenzhen Mobile Parts Co.', 'contact_name' => 'Li Wei', 'email' => 'liwei@demo-supplier.cn', 'phone' => '+86 755 0000 1111'],
            ['code' => 'SUP-GUANGZHOU', 'company_name' => 'Guangzhou Audio Wholesale', 'contact_name' => 'Chen Mei', 'email' => 'chen@demo-audio.cn', 'phone' => '+86 20 0000 2222'],
            ['code' => 'SUP-YIWU', 'company_name' => 'Yiwu Accessories Ltd', 'contact_name' => 'Wang Fang', 'email' => 'wang@demo-accessories.cn', 'phone' => '+86 579 0000 3333'],
        ];
        foreach ($suppliers as $s) {
            DB::table('suppliers')->updateOrInsert(
                ['code' => $s['code']],
                array_merge($s, [
                    'address' => 'Demo supplier address',
                    'notes' => 'Seeded for admin QA',
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])
            );
        }
        $supplierId = DB::table('suppliers')->where('code', 'SUP-SHENZHEN')->value('id');

        // ── Warehouse stock (split quantities) ────────────────────────────
        $productSkus = ['ANK-20W-USBC', 'SAM-A55-256-BK', 'JBL-GO4-BK', 'ANK-PB-10K'];
        foreach ($productSkus as $sku) {
            $pid = DB::table('products')->where('sku', $sku)->value('id');
            if (! $pid || ! $mainWarehouseId) {
                continue;
            }
            DB::table('warehouse_product')->updateOrInsert(
                ['warehouse_id' => $mainWarehouseId, 'product_id' => $pid],
                [
                    'quantity' => random_int(20, 80),
                    'reorder_level' => 10,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }

        // ── Purchase orders ───────────────────────────────────────────────
        if ($supplierId && $mainWarehouseId && DB::table('purchase_orders')->where('reference', 'PO-DEMO-2026-001')->doesntExist()) {
            $prodRow = DB::table('products')->where('sku', 'ANK-20W-USBC')->first();
            $prodRow2 = DB::table('products')->where('sku', 'ACC-CABLE-USBC-2M')->first();
            if ($prodRow && $prodRow2) {
                $line1Total = 45000 * 50;
                $line2Total = 22000 * 100;
                $sub = $line1Total + $line2Total;
                $poId = DB::table('purchase_orders')->insertGetId([
                    'reference' => 'PO-DEMO-2026-001',
                    'supplier_id' => $supplierId,
                    'warehouse_id' => $mainWarehouseId,
                    'currency_id' => $tzsId,
                    'status' => 'received',
                    'subtotal_tzs' => $sub,
                    'tax_tzs' => 0,
                    'total_tzs' => $sub,
                    'ordered_at' => Carbon::now()->subDays(14),
                    'expected_date' => Carbon::now()->subDays(7)->toDateString(),
                    'received_at' => Carbon::now()->subDays(5),
                    'notes' => 'Demo received PO',
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
                DB::table('purchase_order_items')->insert([
                    [
                        'purchase_order_id' => $poId,
                        'product_id' => $prodRow->id,
                        'product_name' => $prodRow->name,
                        'sku' => $prodRow->sku,
                        'quantity_ordered' => 50,
                        'quantity_received' => 50,
                        'unit_cost_tzs' => 45000,
                        'line_total_tzs' => $line1Total,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ],
                    [
                        'purchase_order_id' => $poId,
                        'product_id' => $prodRow2->id,
                        'product_name' => $prodRow2->name,
                        'sku' => $prodRow2->sku,
                        'quantity_ordered' => 100,
                        'quantity_received' => 100,
                        'unit_cost_tzs' => 22000,
                        'line_total_tzs' => $line2Total,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ],
                ]);
            }
        }

        if ($supplierId && DB::table('purchase_orders')->where('reference', 'PO-DEMO-DRAFT-002')->doesntExist()) {
            $prodRow = DB::table('products')->where('sku', 'XIA-BAND-8')->first();
            if ($prodRow) {
                $poId = DB::table('purchase_orders')->insertGetId([
                    'reference' => null,
                    'supplier_id' => $supplierId,
                    'warehouse_id' => $mainWarehouseId,
                    'currency_id' => $tzsId,
                    'status' => 'draft',
                    'subtotal_tzs' => 95000 * 30,
                    'tax_tzs' => 0,
                    'total_tzs' => 95000 * 30,
                    'notes' => 'Draft PO — awaiting approval',
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
                DB::table('purchase_order_items')->insert([
                    'purchase_order_id' => $poId,
                    'product_id' => $prodRow->id,
                    'product_name' => $prodRow->name,
                    'sku' => $prodRow->sku,
                    'quantity_ordered' => 30,
                    'quantity_received' => 0,
                    'unit_cost_tzs' => 95000,
                    'line_total_tzs' => 95000 * 30,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        // ── Payment gateways ──────────────────────────────────────────────
        DB::table('payment_gateways')->updateOrInsert(
            ['provider_code' => 'selcom'],
            [
                'display_name' => 'Selcom (Card / Mobile Money)',
                'description' => 'Online payments via Selcom',
                'fee_note' => '2.5% processing fee',
                'mode' => 'live',
                'currency_code' => 'TZS',
                'is_active' => false,
                'capture_immediately' => true,
                'sort_order' => 10,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
        DB::table('payment_gateways')->updateOrInsert(
            ['provider_code' => 'cash_on_delivery'],
            [
                'display_name' => 'Cash on Delivery',
                'description' => 'Pay when your order arrives',
                'fee_note' => null,
                'mode' => 'live',
                'currency_code' => 'TZS',
                'is_active' => false,
                'capture_immediately' => false,
                'sort_order' => 20,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        // ── Payouts ───────────────────────────────────────────────────────
        DB::table('payouts')->updateOrInsert(
            ['reference' => 'PAY-DEMO-001'],
            [
                'payout_type' => 'supplier',
                'recipient_name' => 'Shenzhen Mobile Parts Co.',
                'recipient_email' => 'liwei@demo-supplier.cn',
                'invoice_reference' => 'INV-SZ-8842',
                'amount_tzs' => 4500000,
                'payout_method' => 'bank_transfer',
                'scheduled_date' => Carbon::now()->addDays(3)->toDateString(),
                'status' => 'pending',
                'notes' => 'Demo pending payout',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
        DB::table('payouts')->updateOrInsert(
            ['reference' => 'PAY-DEMO-002'],
            [
                'payout_type' => 'affiliate',
                'recipient_name' => 'Grace Mrema',
                'recipient_email' => 'grace.demo@example.com',
                'invoice_reference' => null,
                'amount_tzs' => 125000,
                'payout_method' => 'mobile_money',
                'scheduled_date' => Carbon::now()->subDays(2)->toDateString(),
                'status' => 'completed',
                'paid_at' => Carbon::now()->subDay(),
                'notes' => 'Referral commission',
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        // ── Marketing: banners, discounts, campaigns ──────────────────────
        DB::table('banners')->updateOrInsert(
            ['title' => 'Summer Phone Sale', 'placement' => 'home_hero'],
            [
                'subtitle' => 'Up to 20% off smartphones',
                'image_url' => $this->img('alladin-banner-hero', 1600, 600),
                'link_url' => '/categories/smartphones',
                'button_label' => 'Shop now',
                'sort_order' => 0,
                'is_active' => true,
                'starts_at' => Carbon::now()->subWeek(),
                'ends_at' => Carbon::now()->addMonths(2),
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
        DB::table('banners')->updateOrInsert(
            ['title' => 'Accessories week', 'placement' => 'category_banner'],
            [
                'subtitle' => 'Cases, cables & power banks',
                'image_url' => $this->img('alladin-banner-accessories', 1200, 400),
                'link_url' => '/categories/chargers-cables',
                'button_label' => 'Browse',
                'sort_order' => 1,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        $catSmartphones = DB::table('categories')->where('slug', 'smartphones')->value('id');
        DB::table('marketing_discounts')->updateOrInsert(
            ['slug' => 'smartphone-launch-5'],
            [
                'name' => 'Smartphone launch 5%',
                'type' => 'percentage',
                'value' => 5,
                'minimum_order_tzs' => 400000,
                'maximum_discount_tzs' => 100000,
                'applies_to' => 'category',
                'category_id' => $catSmartphones,
                'product_id' => null,
                'is_active' => true,
                'starts_at' => Carbon::now()->subWeek(),
                'ends_at' => Carbon::now()->addMonth(),
                'priority' => 10,
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );
        $discountId = DB::table('marketing_discounts')->where('slug', 'smartphone-launch-5')->value('id');
        $couponId = DB::table('coupons')->where('code', 'PHONE10')->value('id');

        DB::table('campaigns')->updateOrInsert(
            ['slug' => 'ramadan-phone-promo'],
            [
                'name' => 'Ramadan phone promo',
                'description' => 'Cross-promo with PHONE10 coupon',
                'status' => 'active',
                'marketing_discount_id' => $discountId,
                'coupon_id' => $couponId,
                'starts_at' => Carbon::now()->subDays(3),
                'ends_at' => Carbon::now()->addWeeks(3),
                'created_at' => $now,
                'updated_at' => $now,
            ]
        );

        // ── Extra product gallery images (carousel QA) ────────────────────
        $gallerySkus = ['ANK-20W-USBC', 'APL-IP15-128-RF', 'SAM-A55-256-BK'];
        foreach ($gallerySkus as $sku) {
            $pid = DB::table('products')->where('sku', $sku)->value('id')
                ?? DB::table('products')->where('slug', 'like', '%'.Str::slug(str_replace('_', ' ', $sku)).'%')->value('id');
            if (! $pid) {
                continue;
            }
            $count = DB::table('product_images')->where('product_id', $pid)->whereNull('deleted_at')->count();
            if ($count >= 3) {
                continue;
            }
            for ($i = 1; $i <= 2; $i++) {
                $seed = $sku.'-gallery-'.$i;
                if (DB::table('product_images')->where('product_id', $pid)->where('image_url', 'like', '%'.$seed.'%')->exists()) {
                    continue;
                }
                DB::table('product_images')->insert([
                    'product_id' => $pid,
                    'path' => 'seed/'.$seed.'.jpg',
                    'image_url' => $this->img($seed),
                    'sort_order' => $count + $i,
                    'is_primary' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        // ── Orders: processing + refunded (admin order menus) ─────────────
        $demoMarker = 'DEMO-ALLADIN-';
        $customerId = DB::table('users')->where('email', 'david.demo@example.com')->value('id');
        $locProcessing = DB::table('shipping_locations')->where('name', 'Customs on arrival')->value('id');

        if ($customerId && DB::table('orders')->where('order_number', $demoMarker.'10005')->doesntExist()) {
            $prod = DB::table('products')->where('sku', 'SAM-BUDS-FE-WH')->first();
            if ($prod) {
                $sub = $prod->price_tzs;
                $oid = DB::table('orders')->insertGetId([
                    'order_number' => $demoMarker.'10005',
                    'user_id' => $customerId,
                    'customer_name' => 'David Mushi',
                    'customer_phone' => '+44712100004',
                    'customer_email' => 'david.demo@example.com',
                    'shipping_address_line1' => '12 Market Street',
                    'shipping_city' => 'London',
                    'shipping_region' => 'England',
                    'shipping_country' => 'United Kingdom',
                    'payment_method' => 'selcom',
                    'payment_status' => 'paid',
                    'order_status' => 'processing',
                    'currency_id' => $tzsId,
                    'current_shipping_location_id' => $locProcessing,
                    'subtotal_tzs' => $sub,
                    'shipping_fee_tzs' => 15000,
                    'discount_tzs' => 0,
                    'total_tzs' => $sub + 15000,
                    'created_at' => Carbon::now()->subHours(12),
                    'updated_at' => $now,
                ]);
                DB::table('order_items')->insert([
                    'order_id' => $oid,
                    'product_id' => $prod->id,
                    'product_name' => $prod->name,
                    'sku' => $prod->sku,
                    'quantity' => 1,
                    'unit_price_tzs' => $prod->price_tzs,
                    'line_total_tzs' => $prod->price_tzs,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
                DB::table('payments')->insert([
                    'order_id' => $oid,
                    'provider' => 'selcom',
                    'amount_tzs' => $sub + 15000,
                    'status' => 'completed',
                    'external_reference' => 'SEL-DEMO-PROC-05',
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        if ($customerId && DB::table('orders')->where('order_number', $demoMarker.'10006')->doesntExist()) {
            $prod = DB::table('products')->where('sku', 'ACC-TG-S24')->first();
            if ($prod) {
                $sub = $prod->price_tzs * 2;
                $total = $sub + 10000;
                $oid = DB::table('orders')->insertGetId([
                    'order_number' => $demoMarker.'10006',
                    'user_id' => $customerId,
                    'customer_name' => 'David Mushi',
                    'customer_phone' => '+44712100004',
                    'customer_email' => 'david.demo@example.com',
                    'shipping_address_line1' => '12 Market Street',
                    'shipping_city' => 'London',
                    'shipping_region' => 'England',
                    'shipping_country' => 'United Kingdom',
                    'payment_method' => 'selcom',
                    'payment_status' => 'refunded',
                    'order_status' => 'refunded',
                    'currency_id' => $tzsId,
                    'subtotal_tzs' => $sub,
                    'shipping_fee_tzs' => 10000,
                    'discount_tzs' => 0,
                    'total_tzs' => $total,
                    'created_at' => Carbon::now()->subDays(10),
                    'updated_at' => $now,
                ]);
                DB::table('order_items')->insert([
                    'order_id' => $oid,
                    'product_id' => $prod->id,
                    'product_name' => $prod->name,
                    'sku' => $prod->sku,
                    'quantity' => 2,
                    'unit_price_tzs' => $prod->price_tzs,
                    'line_total_tzs' => $sub,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
                DB::table('payments')->insert([
                    'order_id' => $oid,
                    'provider' => 'selcom',
                    'amount_tzs' => $total,
                    'status' => 'refunded',
                    'external_reference' => 'SEL-DEMO-REF-06',
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        // ── Returns ───────────────────────────────────────────────────────
        $order1Id = DB::table('orders')->where('order_number', $demoMarker.'10001')->value('id');
        $returnProdId = DB::table('products')->where('sku', 'ANK-20W-USBC')->value('id');
        if ($order1Id && $returnProdId && DB::table('order_returns')->where('order_id', $order1Id)->doesntExist()) {
            DB::table('order_returns')->insert([
                'order_id' => $order1Id,
                'product_id' => $returnProdId,
                'product_name' => 'Anker 20W USB-C fast charger',
                'status' => 'pending',
                'reason' => 'Customer received wrong plug type (EU instead of UK).',
                'admin_notes' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $this->command?->info('AdminPanelDemoSeeder: settings, team, groups, tax, inventory, payments, marketing, orders, returns ready.');
        $this->command?->line('Demo team users created without a usable password; set one in Settings → Users & Roles.');
    }
}
