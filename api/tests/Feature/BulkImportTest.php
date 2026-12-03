<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\Brand;
use App\Models\Category;
use App\Models\MarketingDiscount;
use App\Models\User;
use App\Services\AdminPermissionService;
use App\Support\PublicMediaUrl;
use Database\Seeders\AdminPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BulkImportTest extends TestCase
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

        DB::table('categories')->insert([
            'name' => 'Chargers',
            'slug' => 'chargers',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('brands')->insert([
            'name' => 'Anker',
            'slug' => 'anker',
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('products')->insert([
            'name' => 'USB Charger',
            'slug' => 'usb-charger',
            'category_id' => 1,
            'brand_id' => 1,
            'price' => 25000,
            'currency_code' => 'TZS',
            'stock_quantity' => 5,
            'status' => 'active',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('customer_groups')->insert([
            'name' => 'Wholesale',
            'slug' => 'wholesale',
            'is_active' => true,
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->seed(AdminPermissionSeeder::class);
        app(AdminPermissionService::class)->grantAllRights($this->admin->id);

        Sanctum::actingAs($this->admin);
    }

    public function test_supplier_warehouse_coupon_and_group_imports(): void
    {
        $this->postJson('/api/v1/admin/importSuppliersBatch', [
            'rows' => [
                ['company_name' => 'Acme Ltd', 'code' => 'ACME', 'is_active' => 'active'],
            ],
        ])->assertOk()->assertJsonPath('created', 1);

        $this->postJson('/api/v1/admin/importWarehousesBatch', [
            'rows' => [
                ['code' => 'WH-01', 'name' => 'Main Warehouse', 'city' => 'Dar'],
            ],
        ])->assertOk()->assertJsonPath('created', 1);

        $this->postJson('/api/v1/admin/importCouponsBatch', [
            'rows' => [
                ['code' => 'SAVE10', 'type' => 'percentage', 'value' => 10],
            ],
        ])->assertOk()->assertJsonPath('created', 1);

        $this->postJson('/api/v1/admin/importCustomerGroupsBatch', [
            'rows' => [
                ['name' => 'Retail', 'slug' => 'retail', 'default_discount_percent' => 5],
            ],
        ])->assertOk()->assertJsonPath('created', 1);

        $this->assertDatabaseHas('suppliers', ['code' => 'ACME']);
        $this->assertDatabaseHas('warehouses', ['code' => 'WH-01']);
        $this->assertDatabaseHas('coupons', ['code' => 'SAVE10']);
        $this->assertDatabaseHas('customer_groups', ['slug' => 'retail']);
    }

    public function test_customer_and_marketing_discount_imports(): void
    {
        $this->postJson('/api/v1/admin/importCustomersBatch', [
            'rows' => [
                [
                    'name' => 'Neema Juma',
                    'country_code' => '+255',
                    'phone' => '712345678',
                    'customer_group' => 'wholesale',
                ],
            ],
        ])->assertOk()->assertJsonPath('created', 1);

        $this->postJson('/api/v1/admin/importMarketingDiscountsBatch', [
            'rows' => [
                [
                    'name' => 'Charger Promo',
                    'slug' => 'charger-promo',
                    'type' => 'percentage',
                    'value' => 15,
                    'applies_to' => 'category',
                    'category_ref' => 'chargers',
                ],
            ],
        ])->assertOk()->assertJsonPath('created', 1);

        $customer = User::where('phone', '712345678')->first();
        $this->assertNotNull($customer);
        $this->assertSame('Neema Juma', $customer->name);
        $this->assertSame(1, (int) $customer->customer_group_id);

        $discount = MarketingDiscount::where('slug', 'charger-promo')->first();
        $this->assertNotNull($discount);
        $this->assertSame('category', $discount->applies_to);
        $this->assertSame(1, (int) $discount->category_id);
    }

    public function test_category_import_downloads_and_stores_cover_image(): void
    {
        $jpeg = $this->fakeJpegBinary(800, 600);
        Http::fake([
            'https://cdn.example.com/category.jpg' => Http::response($jpeg, 200, ['Content-Type' => 'image/jpeg']),
        ]);

        $response = $this->postJson('/api/v1/admin/importCategoriesBatch', [
            'rows' => [
                [
                    'name' => 'Accessories',
                    'slug' => 'accessories',
                    'image_url' => 'https://cdn.example.com/category.jpg',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('images_imported', 1);

        $category = Category::where('slug', 'accessories')->first();
        $this->assertNotNull($category);
        $this->assertNotEmpty($category->image_path);
        Storage::disk('public')->assertExists($category->image_path);

        $resolvedUrl = PublicMediaUrl::resolve($category->image_path);
        $this->assertNotNull($resolvedUrl);
        $this->assertStringContainsString('/api/v1/media/', $resolvedUrl);
    }

    public function test_brand_import_downloads_and_stores_logo(): void
    {
        $jpeg = $this->fakeJpegBinary(400, 400);
        Http::fake([
            'https://cdn.example.com/logo.jpg' => Http::response($jpeg, 200, ['Content-Type' => 'image/jpeg']),
        ]);

        $response = $this->postJson('/api/v1/admin/importBrandsBatch', [
            'rows' => [
                [
                    'name' => 'Samsung',
                    'slug' => 'samsung',
                    'image_url' => 'https://cdn.example.com/logo.jpg',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('images_imported', 1);

        $brand = Brand::where('slug', 'samsung')->first();
        $this->assertNotNull($brand);
        $this->assertNotEmpty($brand->logo_path);
        Storage::disk('public')->assertExists($brand->logo_path);

        $logoUrl = PublicMediaUrl::resolve($brand->logo_path);
        $this->assertNotNull($logoUrl);
        $this->assertStringContainsString('/api/v1/media/', $logoUrl);
    }

    public function test_banner_import_downloads_image_and_sets_public_url(): void
    {
        $jpeg = $this->fakeJpegBinary(1200, 400);
        Http::fake([
            'https://cdn.example.com/hero.jpg' => Http::response($jpeg, 200, ['Content-Type' => 'image/jpeg']),
        ]);

        $response = $this->postJson('/api/v1/admin/importBannersBatch', [
            'rows' => [
                [
                    'title' => 'Summer Sale',
                    'placement' => 'home_hero',
                    'image_url' => 'https://cdn.example.com/hero.jpg',
                    'link_url' => '/categories/chargers',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('images_imported', 1);

        $banner = Banner::where('title', 'Summer Sale')->first();
        $this->assertNotNull($banner);
        $this->assertNotEmpty($banner->image_url);
        $this->assertStringContainsString('/api/v1/media/', $banner->image_url);

        $relative = preg_replace('#^.*/api/v1/media/#', '', $banner->image_url);
        Storage::disk('public')->assertExists($relative);
    }

    public function test_category_import_preserves_webp_when_supported(): void
    {
        if (! function_exists('imagewebp')) {
            $this->markTestSkipped('WebP encoding not available in this PHP build');
        }

        $webp = $this->fakeWebpBinary(600, 400);
        Http::fake([
            'https://cdn.example.com/cover.webp' => Http::response($webp, 200, ['Content-Type' => 'image/webp']),
        ]);

        $response = $this->postJson('/api/v1/admin/importCategoriesBatch', [
            'rows' => [
                [
                    'name' => 'WebP Category',
                    'slug' => 'webp-category',
                    'image_url' => 'https://cdn.example.com/cover.webp',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('images_imported', 1);

        $category = Category::where('slug', 'webp-category')->first();
        $this->assertNotNull($category);
        $this->assertStringEndsWith('.webp', $category->image_path);
        Storage::disk('public')->assertExists($category->image_path);
    }

    public function test_import_batch_rejects_more_than_fifty_rows(): void
    {
        $rows = array_fill(0, 51, ['company_name' => 'X Corp']);

        $this->postJson('/api/v1/admin/importSuppliersBatch', ['rows' => $rows])
            ->assertStatus(422);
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

    private function fakeWebpBinary(int $width, int $height): string
    {
        $image = imagecreatetruecolor($width, $height);
        $color = imagecolorallocate($image, 40, 180, 120);
        imagefill($image, 0, 0, $color);

        ob_start();
        imagewebp($image, null, 90);
        $binary = ob_get_clean();
        imagedestroy($image);

        return $binary;
    }
}
