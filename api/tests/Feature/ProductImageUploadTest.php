<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductImage;
use App\Models\User;
use App\Services\AdminPermissionService;
use App\Support\ProductImageSource;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\CurrencySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductImageUploadTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Product $product;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');

        $roleId = DB::table('roles')->insertGetId([
            'name' => 'admin',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
            'password' => Hash::make('password'),
            'role_id' => $roleId,
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Chairs',
            'slug' => 'chairs',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->product = Product::create([
            'category_id' => $categoryId,
            'name' => 'Wedding Chair',
            'slug' => 'wedding-chair',
            'price' => 60,
            'currency_code' => 'USD',
            'stock_quantity' => 5,
            'status' => 'active',
        ]);

        $this->seed(AdminPermissionSeeder::class);
        $this->seed(CurrencySeeder::class);
        app(AdminPermissionService::class)->grantAllRights($this->admin->id);
        Sanctum::actingAs($this->admin);
    }

    public function test_uploaded_product_image_is_marked_as_upload_source(): void
    {
        $file = UploadedFile::fake()->image('chair.jpg', 800, 600)->size(500);

        $response = $this->post('/api/v1/admin/uploadProductImage', [
            'product_id' => $this->product->id,
            'image' => $file,
            'is_primary' => '1',
        ]);

        $response->assertCreated()
            ->assertJsonPath('image.source', ProductImageSource::TYPE_UPLOAD);

        $image = ProductImage::first();
        $this->assertNotNull($image);
        $this->assertNotSame('', $image->path);
        Storage::disk('public')->assertExists($image->path);
    }

    public function test_product_image_upload_rejects_files_over_two_megabytes(): void
    {
        $file = UploadedFile::fake()->image('large.jpg')->size(2049);

        $this->post('/api/v1/admin/uploadProductImage', [
            'product_id' => $this->product->id,
            'image' => $file,
        ])->assertStatus(422);

        $this->assertSame(0, ProductImage::count());
    }

    public function test_get_product_marks_url_only_images_separately_from_uploads(): void
    {
        ProductImage::create([
            'product_id' => $this->product->id,
            'path' => '',
            'image_url' => 'https://cdn.example.com/chair-link.jpg',
            'sort_order' => 0,
            'is_primary' => true,
        ]);

        $path = UploadedFile::fake()->image('uploaded.jpg')->store('products', 'public');
        ProductImage::create([
            'product_id' => $this->product->id,
            'path' => $path,
            'image_url' => Storage::disk('public')->url($path),
            'sort_order' => 1,
            'is_primary' => false,
        ]);

        $response = $this->getJson("/api/v1/admin/getProduct/{$this->product->id}")->assertOk();
        $images = collect($response->json('images'));

        $this->assertSame(ProductImageSource::TYPE_URL, $images->firstWhere('sort_order', 0)['source']);
        $this->assertSame(ProductImageSource::TYPE_UPLOAD, $images->firstWhere('sort_order', 1)['source']);
    }

    public function test_add_product_image_urls_appends_comma_separated_links(): void
    {
        $response = $this->postJson('/api/v1/admin/addProductImageUrls', [
            'product_id' => $this->product->id,
            'image_urls' => 'https://cdn.example.com/a.jpg, https://cdn.example.com/b.jpg',
        ]);

        $response->assertCreated()
            ->assertJsonPath('added', 2)
            ->assertJsonPath('skipped', 0);

        $images = ProductImage::where('product_id', $this->product->id)->orderBy('sort_order')->get();
        $this->assertCount(2, $images);
        $this->assertSame('https://cdn.example.com/a.jpg', $images[0]->image_url);
        $this->assertTrue($images[0]->is_primary);
        $this->assertSame('', $images[0]->path);
    }

    public function test_add_product_image_urls_skips_invalid_and_duplicate_entries(): void
    {
        ProductImage::create([
            'product_id' => $this->product->id,
            'path' => '',
            'image_url' => 'https://cdn.example.com/existing.jpg',
            'sort_order' => 0,
            'is_primary' => true,
        ]);

        $response = $this->postJson('/api/v1/admin/addProductImageUrls', [
            'product_id' => $this->product->id,
            'image_urls' => 'https://cdn.example.com/existing.jpg, not-a-url, https://cdn.example.com/new.jpg',
        ]);

        $response->assertCreated()
            ->assertJsonPath('added', 1)
            ->assertJsonPath('skipped', 2);

        $this->assertCount(2, ProductImage::where('product_id', $this->product->id)->get());
    }
}
