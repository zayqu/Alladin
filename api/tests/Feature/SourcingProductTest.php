<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\SourcingProviderCredentials;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SourcingProductTest extends TestCase
{
    use RefreshDatabase;

    private array $routes = [['logisticName' => 'DHL', 'logisticPrice' => 85.41, 'logisticAging' => '3-7'], ['logisticName' => 'Post', 'logisticPrice' => 8.63, 'logisticAging' => '20-60']];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        Storage::fake('public');
        DB::table('sourcing_providers')->insert(['provider_code' => 'cjdropshipping', 'display_name' => 'CJ', 'credentials' => SourcingProviderCredentials::merge('cjdropshipping', null, ['api_key' => 'secret-key'])]);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Decor', 'slug' => 'decor', 'is_active' => true]);

        $photo = UploadedFile::fake()->image('p.jpg', 40, 40)->getContent();
        $ok = fn ($data) => Http::response(['code' => 200, 'data' => $data]);
        Http::fake([
            '*/getAccessToken' => $ok(['accessToken' => 'token']),
            '*/product/listV2*' => $ok(['totalRecords' => 45, 'content' => [['productList' => [['id' => '1503039407719460864', 'nameEn' => 'Chair Cover ', 'sellPrice' => '1.93 -- 2.50', 'warehouseInventoryNum' => 833701, 'bigImage' => 'https://cf.cjdropshipping.com/a.jpg']]]]]),
            '*/product/query*' => $ok([
                'productNameEn' => 'Chair Cover ', 'productSku' => 'CJ1', 'bigImage' => 'https://cf.cjdropshipping.com/a.jpg',
                'productImageSet' => ['https://cf.cjdropshipping.com/a.jpg', 'https://cf.cjdropshipping.com/broken.jpg', 'https://cf.cjdropshipping.com/b.jpg', 'http://127.0.0.1/secret', 'https://evil.example/x.jpg'],
                'description' => '<p><b>Product information:</b><br>Fabric&nbsp;cotton &amp; silk</p><p>Product Image:</p><img src=x><script>',
                'variants' => [['vid' => 'V-1', 'variantKey' => 'Red-M', 'variantSku' => 'CJ1-R', 'variantSellPrice' => 1.93, 'variantWeight' => 133, 'variantImage' => 'https://cf.cjdropshipping.com/red.jpg'],
                    ['vid' => 'V-2', 'variantKey' => 'Blue-M', 'variantSku' => 'CJ1-B', 'variantSellPrice' => 2.50, 'variantWeight' => 133, 'variantImage' => 'https://cf.cjdropshipping.com/b.jpg']],
            ]),
            '*/freightCalculate' => fn () => $ok($this->routes),
            '*/broken.jpg' => Http::response('', 404),
            'https://cf.cjdropshipping.com/*' => Http::response($photo),
            '*' => Http::response('', 500),
        ]);
    }

    private function form(array $changes = []): array
    {
        return $changes + ['id' => '1503039407719460864', 'option' => 'V-1', 'name' => 'Red chair cover', 'description' => 'Cotton', 'category_id' => 1, 'price' => 20, 'currency_code' => 'TZS', 'minimum_order_quantity' => 10, 'stock_quantity' => 100];
    }

    public function test_search_details_and_shipping(): void
    {
        $this->getJson('/api/v1/admin/searchSourcingProducts?words=chair+cover')->assertOk()
            ->assertJsonPath('items.0.id', '1503039407719460864')->assertJsonPath('items.0.price_usd', '1.93 to 2.50')
            ->assertJsonPath('items.0.product_id', null)->assertJsonPath('last_page', 3);
        $this->getJson('/api/v1/admin/getSourcingProduct?id=1503039407719460864')->assertOk()
            ->assertJsonPath('product.description', 'Fabric cotton & silk')
            ->assertJsonPath('product.images', ['https://cf.cjdropshipping.com/a.jpg', 'https://cf.cjdropshipping.com/broken.jpg', 'https://cf.cjdropshipping.com/b.jpg'])
            ->assertJsonPath('product.options.0.price_usd', 1.93);
        $this->getJson('/api/v1/admin/getSourcingShipping?option=V-1&quantity=1&country=tz')->assertOk()
            ->assertJsonPath('routes.0.name', 'Post')->assertJsonPath('routes.0.price_usd', 8.63);

        // CJ answers "no way" with an empty list or a zero price. Neither may look like free shipping.
        $this->routes = [['logisticName' => 'x', 'logisticPrice' => 0]];
        $this->getJson('/api/v1/admin/getSourcingShipping?option=V-1&quantity=1&country=TZ')->assertOk()->assertJsonPath('routes', []);
    }

    public function test_added_once_as_a_draft_with_own_photos_and_own_price(): void
    {
        $id = $this->postJson('/api/v1/admin/addSourcingProduct', $this->form(['status' => 'active', 'quote' => ['quantity' => 20, 'country' => 'ke', 'route' => 'Post', 'price_usd' => 8.63]]))->assertCreated()->assertJsonPath('photos', 2)->json('product_id');

        $product = DB::table('products')->find($id);
        $this->assertSame(['draft', 'Red chair cover', 20.0, 'TZS', 10], [$product->status, $product->name, (float) $product->price, $product->currency_code, $product->minimum_order_quantity]);
        $images = DB::table('product_images')->where('product_id', $id)->orderBy('sort_order')->get();
        $this->assertSame([1, 0], $images->pluck('is_primary')->map(fn ($x) => (int) $x)->all());
        Storage::disk('public')->assertExists($images[0]->path);
        $this->assertStringNotContainsString('cjdropshipping', $images[0]->image_url);
        $this->getJson("/api/v1/admin/getProduct/{$id}")->assertJsonPath('source.sku', 'CJ1-R')->assertJsonPath('source.option_name', 'Red-M');

        // The chosen colour first, and no photo that shows the other colour.
        Http::assertSent(fn ($r) => $r->url() === 'https://cf.cjdropshipping.com/red.jpg');
        Http::assertNotSent(fn ($r) => $r->url() === 'https://cf.cjdropshipping.com/b.jpg');
        $this->getJson("/api/v1/admin/getProduct/{$id}")->assertJsonPath('source.quote_quantity', 20)->assertJsonPath('source.quote_country', 'KE')->assertJsonPath('source.quote_route', 'Post');

        // Customers never see where it comes from or what it costs us.
        DB::table('products')->where('id', $id)->update(['status' => 'active']);
        $this->getJson("/api/v1/getProductPublic/{$id}")->assertOk()->assertDontSee('CJ1-R')->assertJsonMissingPath('source');

        $this->postJson('/api/v1/admin/addSourcingProduct', $this->form())->assertStatus(422)->assertJsonPath('error', 'This product is already in the shop.');
        $this->getJson('/api/v1/admin/searchSourcingProducts?words=chair')->assertJsonPath('items.0.product_id', $id);

        // A deleted product may be added again.
        $this->deleteJson("/api/v1/admin/deleteProduct/{$id}")->assertOk();
        $this->postJson('/api/v1/admin/addSourcingProduct', $this->form())->assertCreated();
    }

    public function test_wrong_input_adds_nothing(): void
    {
        foreach ([['price' => 0], ['category_id' => 99], ['currency_code' => 'XXX'], ['id' => '../x'], ['option' => 'V-9'], ['quote' => ['quantity' => 0, 'country' => 'KE', 'route' => 'Post', 'price_usd' => 1]]] as $wrong) {
            $this->postJson('/api/v1/admin/addSourcingProduct', $this->form($wrong))->assertStatus(422);
        }
        $this->assertSame(0, DB::table('products')->count());

        DB::table('sourcing_providers')->update(['deleted_at' => now()]);
        $this->getJson('/api/v1/admin/searchSourcingProducts?words=chair')->assertStatus(422);
    }

    public function test_only_people_with_the_right_may_search_or_add(): void
    {
        DB::table('user_rights')->delete();
        $this->getJson('/api/v1/admin/searchSourcingProducts?words=chair')->assertForbidden();
        $this->postJson('/api/v1/admin/addSourcingProduct', $this->form())->assertForbidden();
    }
}
