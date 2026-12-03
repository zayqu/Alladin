<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * End-to-end smoke: all 10 bulk import endpoints in onboarding order,
 * then verify list APIs return displayable image URLs and media route serves files.
 */
class ImportSmokeTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');

        $adminRoleId = DB::table('roles')->insertGetId([
            'name' => 'admin',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('roles')->insert([
            'name' => 'customer',
            'label' => 'Customer',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role_id' => $adminRoleId,
        ]);

        $this->seed(AdminPermissionSeeder::class);
        app(AdminPermissionService::class)->grantAllRights($this->admin->id);

        Sanctum::actingAs($this->admin);

        $jpeg = $this->fakeJpegBinary(800, 600);
        Http::fake([
            'https://cdn.example.com/*' => Http::response($jpeg, 200, ['Content-Type' => 'image/jpeg']),
        ]);
    }

    public function test_full_onboarding_import_chain_and_display_urls(): void
    {
        $endpoints = [
            ['importCategoriesBatch', [
                ['name' => 'Smartphones', 'slug' => 'smartphones', 'image_url' => 'https://cdn.example.com/cat-smartphones.jpg'],
                ['name' => 'Chargers', 'slug' => 'chargers', 'parent' => 'smartphones'],
            ]],
            ['importBrandsBatch', [
                ['name' => 'Samsung', 'slug' => 'samsung', 'image_url' => 'https://cdn.example.com/brand-samsung.jpg'],
            ]],
            ['importProductsBatch', [
                [
                    'name' => 'Galaxy A55',
                    'category' => 'smartphones',
                    'brand' => 'samsung',
                    'price' => 850000,
                    'currency' => 'TZS',
                    'stock_quantity' => 10,
                    'image_urls' => 'https://cdn.example.com/product-1.jpg, https://cdn.example.com/product-2.jpg',
                ],
            ]],
            ['importWarehousesBatch', [
                ['code' => 'WH-DSM', 'name' => 'Dar Warehouse', 'city' => 'Dar es Salaam'],
            ]],
            ['importSuppliersBatch', [
                ['code' => 'SUP-01', 'company_name' => 'Tech Distributors'],
            ]],
            ['importCustomerGroupsBatch', [
                ['name' => 'Wholesale', 'slug' => 'wholesale', 'default_discount_percent' => 10],
            ]],
            ['importCustomersBatch', [
                ['name' => 'Neema Juma', 'country_code' => '+255', 'phone' => '712345678', 'customer_group' => 'wholesale'],
            ]],
            ['importBannersBatch', [
                [
                    'title' => 'Hero Promo',
                    'placement' => 'home_hero',
                    'image_url' => 'https://cdn.example.com/banner-hero.jpg',
                    'link_url' => '/categories/smartphones',
                ],
            ]],
            ['importCouponsBatch', [
                ['code' => 'WELCOME10', 'type' => 'percentage', 'value' => 10],
            ]],
            ['importMarketingDiscountsBatch', [
                [
                    'name' => 'Phone Sale',
                    'slug' => 'phone-sale',
                    'type' => 'percentage',
                    'value' => 5,
                    'applies_to' => 'category',
                    'category_ref' => 'smartphones',
                ],
            ]],
        ];

        foreach ($endpoints as [$route, $rows]) {
            $response = $this->postJson("/api/v1/admin/{$route}", ['rows' => $rows]);
            $response->assertOk("Import {$route} failed: ".$response->getContent());
            $this->assertSame(0, $response->json('failed'), "Import {$route} had row failures");
        }

        // Categories — image_url must be present for admin list display
        $categories = $this->getJson('/api/v1/admin/getCategories')->assertOk();
        $smartphones = collect($categories->json('categories.data'))
            ->first(fn ($c) => $c['slug'] === 'smartphones');
        $this->assertNotNull($smartphones);
        $this->assertNotEmpty($smartphones['image_url']);
        $this->assertStringContainsString('/api/v1/media/', $smartphones['image_url']);

        // Brands — logo_url for admin display
        $brands = $this->getJson('/api/v1/admin/getBrands')->assertOk();
        $samsung = collect($brands->json('brands.data'))
            ->first(fn ($b) => $b['slug'] === 'samsung');
        $this->assertNotNull($samsung);
        $this->assertNotEmpty($samsung['logo_url']);
        $this->assertStringContainsString('/api/v1/media/', $samsung['logo_url']);

        // Banners — image_url stored directly
        $banners = $this->getJson('/api/v1/admin/getBanners')->assertOk();
        $hero = collect($banners->json('banners.data'))
            ->first(fn ($b) => $b['title'] === 'Hero Promo');
        $this->assertNotNull($hero);
        $this->assertNotEmpty($hero['image_url']);
        $this->assertStringContainsString('/api/v1/media/', $hero['image_url']);

        // Products — gallery images attached
        $products = $this->getJson('/api/v1/admin/getProducts')->assertOk();
        $product = collect($products->json('products.data'))
            ->first(fn ($p) => $p['name'] === 'Galaxy A55');
        $this->assertNotNull($product);

        $detail = $this->getJson("/api/v1/admin/getProduct/{$product['id']}")->assertOk();
        $images = $detail->json('images') ?? [];
        $this->assertGreaterThanOrEqual(2, count($images));
        $this->assertStringContainsString('cdn.example.com/product-1.jpg', $images[0]['image_url'] ?? $images[0]['url'] ?? '');

        // Media route serves stored category image (browser can load it)
        $mediaPath = preg_replace('#^.*/api/v1/media/#', '', $smartphones['image_url']);
        $this->get("/api/v1/media/{$mediaPath}")
            ->assertOk()
            ->assertHeader('content-type');

        // Public storefront also gets banners with images
        $publicBanners = $this->getJson('/api/v1/getBannersPublic?placement=home_hero')->assertOk();
        $publicHero = collect($publicBanners->json('banners'))->first();
        $this->assertNotNull($publicHero);
        $this->assertNotEmpty($publicHero['image_url']);

        // Non-image entities persisted
        $this->assertDatabaseHas('warehouses', ['code' => 'WH-DSM']);
        $this->assertDatabaseHas('suppliers', ['code' => 'SUP-01']);
        $this->assertDatabaseHas('coupons', ['code' => 'WELCOME10']);
        $this->assertDatabaseHas('marketing_discounts', ['slug' => 'phone-sale']);
        $this->assertDatabaseHas('users', ['phone' => '712345678']);
    }

    private function fakeJpegBinary(int $width, int $height): string
    {
        $image = imagecreatetruecolor($width, $height);
        $color = imagecolorallocate($image, 220, 120, 40);
        imagefill($image, 0, 0, $color);

        ob_start();
        imagejpeg($image, null, 90);
        $binary = ob_get_clean();
        imagedestroy($image);

        return $binary;
    }
}
