<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\ProductImage;
use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\CurrencySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductImportTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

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

        $this->seed(AdminPermissionSeeder::class);
        $this->seed(CurrencySeeder::class);
        app(AdminPermissionService::class)->grantAllRights($this->admin->id);
    }

    public function test_import_batch_creates_and_updates_products(): void
    {
        Sanctum::actingAs($this->admin);

        $create = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => [
                [
                    '_row' => 2,
                    'name' => 'Import Product One',
                    'category' => 'Chargers',
                    'brand' => 'Anker',
                    'price' => 45,
                    'currency' => 'USD',
                    'stock_quantity' => 10,
                    'status' => 'active',
                ],
                [
                    '_row' => 3,
                    'name' => 'Import Product Two',
                    'category' => 'Chargers',
                    'price' => 85000,
                    'currency' => 'TZS',
                    'status' => 'draft',
                ],
            ],
            'chunk' => 1,
            'total_chunks' => 1,
        ]);

        $create->assertOk()
            ->assertJsonPath('created', 2)
            ->assertJsonPath('updated', 0)
            ->assertJsonPath('failed', 0);

        $this->assertDatabaseHas('products', ['name' => 'Import Product One', 'currency_code' => 'USD']);
        $this->assertDatabaseHas('products', ['name' => 'Import Product Two', 'status' => 'draft']);

        $update = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => [
                [
                    '_row' => 2,
                    'name' => 'Import Product One',
                    'category' => 'Chargers',
                    'price' => 47,
                    'currency' => 'USD',
                    'stock_quantity' => 5,
                    'status' => 'active',
                ],
            ],
        ]);

        $update->assertOk()
            ->assertJsonPath('created', 0)
            ->assertJsonPath('updated', 1)
            ->assertJsonPath('failed', 0);

        $this->assertDatabaseHas('products', [
            'name' => 'Import Product One',
            'stock_quantity' => 5,
            'price' => 47,
        ]);
    }

    public function test_import_batch_rejects_more_than_fifty_rows(): void
    {
        Sanctum::actingAs($this->admin);

        $rows = [];
        for ($i = 0; $i < 51; $i++) {
            $rows[] = [
                'name' => 'Product '.$i,
                'category' => 'Chargers',
                'price' => 1000,
                'currency' => 'TZS',
            ];
        }

        $this->postJson('/api/v1/admin/importProductsBatch', ['rows' => $rows])
            ->assertStatus(422);
    }

    public function test_import_accepts_multiple_chunks_like_excel_upload(): void
    {
        Sanctum::actingAs($this->admin);

        $chunk1 = [];
        for ($i = 0; $i < 50; $i++) {
            $chunk1[] = [
                'name' => 'Chunk Product '.$i,
                'category' => 'Chargers',
                'price' => 10 + $i,
                'currency' => $i % 2 === 0 ? 'USD' : 'TZS',
            ];
        }
        $chunk2 = [
            [
                'name' => 'Chunk Product 50',
                'category' => 'Chargers',
                'price' => 99,
                'currency' => 'USD',
            ],
        ];

        $first = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => $chunk1,
            'chunk' => 1,
            'total_chunks' => 2,
        ]);
        $first->assertOk()
            ->assertJsonPath('created', 50)
            ->assertJsonPath('failed', 0);

        $second = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => $chunk2,
            'chunk' => 2,
            'total_chunks' => 2,
        ]);
        $second->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('failed', 0);

        $this->assertSame(51, Product::where('category_id', 1)->count());
        $this->assertDatabaseHas('products', [
            'name' => 'Chunk Product 50',
            'price' => 99,
            'currency_code' => 'USD',
        ]);
    }

    public function test_import_batch_reports_row_errors_without_stopping_batch(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => [
                [
                    '_row' => 2,
                    'name' => 'Valid Product',
                    'category' => 'Chargers',
                    'price' => 12000,
                    'currency' => 'TZS',
                ],
                [
                    '_row' => 3,
                    'name' => 'Invalid Currency Product',
                    'category' => 'Chargers',
                    'price' => 12000,
                    'currency' => 'XXX',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('failed', 1);

        $this->assertSame(1, Product::where('name', 'Valid Product')->count());
        $this->assertSame(0, Product::where('name', 'Invalid Currency Product')->count());
    }

    public function test_import_auto_creates_missing_category_and_stores_bulk_image_urls(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => [
                [
                    '_row' => 2,
                    'name' => 'Wedding Chair',
                    'category' => 'Structural Installations',
                    'price' => 60,
                    'currency' => 'USD',
                    'stock_quantity' => 25,
                    'status' => 'active',
                    'description' => 'Gold metal with Green Cushion',
                    'image_urls' => 'https://cdn.example.com/chair-1.jpg, https://cdn.example.com/chair-2.jpg',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('failed', 0)
            ->assertJsonPath('categories_created', 1)
            ->assertJsonPath('brands_created', 0)
            ->assertJsonPath('images_imported', 2);

        $this->assertDatabaseHas('categories', [
            'name' => 'Structural Installations',
            'slug' => 'structural-installations',
        ]);

        $product = Product::where('name', 'Wedding Chair')->first();
        $this->assertNotNull($product);
        $this->assertSame(
            DB::table('categories')->where('name', 'Structural Installations')->value('id'),
            $product->category_id
        );

        $images = ProductImage::where('product_id', $product->id)->orderBy('sort_order')->get();
        $this->assertCount(2, $images);
    }

    public function test_import_auto_creates_missing_brand(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => [
                [
                    'name' => 'Branded Import Product',
                    'category' => 'Chargers',
                    'brand' => 'New Import Brand',
                    'price' => 25,
                    'currency' => 'USD',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('brands_created', 1);

        $this->assertDatabaseHas('brands', [
            'name' => 'New Import Brand',
            'slug' => 'new-import-brand',
        ]);
    }

    public function test_import_batch_stores_comma_separated_image_urls(): void
    {
        Sanctum::actingAs($this->admin);

        $response = $this->postJson('/api/v1/admin/importProductsBatch', [
            'rows' => [
                [
                    '_row' => 2,
                    'name' => 'Product With Images',
                    'category' => 'Chargers',
                    'price' => 15000,
                    'currency' => 'TZS',
                    'image_urls' => 'https://cdn.example.com/one.jpg, https://cdn.example.com/two.jpg, not-a-url',
                ],
            ],
        ]);

        $response->assertOk()
            ->assertJsonPath('created', 1)
            ->assertJsonPath('images_imported', 2)
            ->assertJsonPath('images_skipped', 1);

        $warnings = $response->json('image_warnings');
        $this->assertIsArray($warnings);
        $this->assertCount(1, $warnings);
        $this->assertSame(2, $warnings[0]['row']);
        $this->assertSame('not-a-url', $warnings[0]['url']);

        $product = Product::where('name', 'Product With Images')->first();
        $this->assertNotNull($product);

        $images = ProductImage::where('product_id', $product->id)->orderBy('sort_order')->get();
        $this->assertCount(2, $images);
        $this->assertTrue($images->first()->is_primary);
        $this->assertFalse($images->last()->is_primary);
        $this->assertSame('https://cdn.example.com/one.jpg', $images->first()->image_url);
        $this->assertSame('https://cdn.example.com/two.jpg', $images->last()->image_url);
        $this->assertSame('', $images->first()->path);
    }

    public function test_a_file_never_touches_photos_and_colours_that_are_there(): void
    {
        Sanctum::actingAs($this->admin);
        $product = Product::create(['category_id' => DB::table('categories')->value('id'), 'name' => 'Oval Chair', 'slug' => 'oval-chair', 'price' => 10, 'currency_code' => 'USD', 'status' => 'active']);
        foreach (['Gold', 'Silver'] as $n => $color) {
            Storage::disk('public')->put("products/{$color}.jpg", $color);
            ProductImage::create(['product_id' => $product->id, 'path' => "products/{$color}.jpg", 'color' => $color, 'sort_order' => $n, 'is_primary' => $n === 0]);
        }
        $before = ProductImage::orderBy('id')->get()->toArray();

        foreach (['not-a-url', 'https://cdn.example.com/new.jpg', 'https://cdn.example.com/new.jpg, broken', ''] as $urls) {
            $answer = $this->postJson('/api/v1/admin/importProductsBatch', ['rows' => [['_row' => 2, 'name' => 'Oval Chair', 'category' => 'Chargers', 'price' => 12, 'currency' => 'USD', 'image_urls' => $urls]]])
                ->assertOk()->assertJsonPath('failed', 0)->assertJsonPath('images_skipped', 0);
            $this->assertSame($urls === '' ? 0 : 1, $answer->json('images_kept'));
        }

        $this->assertSame($before, ProductImage::orderBy('id')->get()->toArray());
        Storage::disk('public')->assertExists(['products/Gold.jpg', 'products/Silver.jpg']);
        $this->assertEquals(12, $product->fresh()->price);
    }

    public function test_a_file_never_guesses_between_products_and_keeps_what_it_does_not_mention(): void
    {
        Sanctum::actingAs($this->admin);
        $import = fn (array $rows, bool $preview = false) => $this->postJson('/api/v1/admin/importProductsBatch', ['rows' => $rows, 'preview' => $preview])->assertOk();
        $chair = fn (string $sku, int $price) => ['_row' => 2, 'sku' => $sku, 'name' => 'Oval Chair', 'category' => 'Chargers', 'brand' => 'Anker', 'price' => $price, 'currency' => 'USD', 'stock_quantity' => 40, 'minimum_order_quantity' => 10, 'status' => 'active', 'description' => 'Gold'];

        // Looking first saves nothing.
        $import([$chair('A-1', 20), $chair('A-2', 30)], true)->assertJsonPath('created', 2);
        $this->assertSame(0, Product::count());

        $import([$chair('A-1', 20), $chair('A-2', 30)])->assertJsonPath('created', 2);
        $this->assertSame(['oval-chair', 'oval-chair-2'], Product::orderBy('id')->pluck('slug')->all());
        $import([$chair('A-1', 20), $chair('A-2', 30)])->assertJsonPath('unchanged', 2)->assertJsonPath('updated', 0);

        // Only the price is given, other cells are missing or empty.
        $before = Product::where('sku', 'A-2')->first()->toArray();
        $import([['_row' => 2, 'sku' => 'A-2', 'price' => 33, 'currency' => 'USD', 'stock_quantity' => '', 'status' => null]])->assertJsonPath('updated', 1);
        $after = Product::where('sku', 'A-2')->first()->toArray();
        $this->assertSame('33.00', $after['price']);
        unset($before['price'], $after['price'], $before['updated_at'], $after['updated_at']);
        $this->assertSame($before, $after);

        // Two products share the name: without SKU nothing changes.
        $answer = $import([['_row' => 5, 'name' => 'Oval Chair', 'category' => 'Chargers', 'price' => 1, 'currency' => 'USD']])->assertJsonPath('failed', 1);
        $this->assertStringContainsString('Write the SKU', $answer->json('errors.0.messages.0'));
        $this->assertSame(['20.00', '33.00'], Product::orderBy('id')->pluck('price')->all());

        $import([['_row' => 2, 'sku' => 'A-1', 'description' => 'clear', 'brand' => 'clear']])->assertJsonPath('updated', 1);
        $this->assertSame([null, null], [Product::where('sku', 'A-1')->value('description'), Product::where('sku', 'A-1')->value('brand_id')]);
    }
}
