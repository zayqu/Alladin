<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** The switches in General Settings do what they say. */
class StoreSwitchesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->seed(RoleSeeder::class);
        DB::table('categories')->insert([['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true], ['id' => 2, 'name' => 'Tables', 'slug' => 'tables', 'is_active' => true]]);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        foreach ([['full', 1, 30, 10], ['few', 1, 9, 10], ['last', 1, 10, 10], ['gone', 2, 0, null]] as [$slug, $category, $stock, $minimum]) {
            Product::create(['category_id' => $category, 'name' => $slug, 'slug' => $slug, 'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => $stock, 'minimum_order_quantity' => $minimum, 'status' => 'active']);
        }
        Sanctum::actingAs(User::create(['name' => 'Buyer', 'email' => 'b@x.test', 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]));
    }

    private function shown(string $query = ''): array
    {
        return collect($this->getJson('/api/v1/getProductsPublic'.$query)->assertOk()->json('products.data'))->pluck('slug')->sort()->values()->all();
    }

    private function buy(string $slug)
    {
        return $this->postJson('/api/v1/checkout', [
            'customer_name' => 'Buyer Person', 'customer_phone' => '+255712345678', 'customer_email' => 'b@x.test', 'shipping_address_line1' => 'Plot 1 Samora Avenue',
            'shipping_city' => 'Dar es Salaam', 'shipping_region' => 'Dar es Salaam', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
            'items' => [['product_id' => Product::where('slug', $slug)->value('id'), 'quantity' => 10]],
        ]);
    }

    public function test_sold_out_products_are_hidden_only_when_the_owner_wants_it(): void
    {
        $this->assertSame(['few', 'full', 'gone', 'last'], $this->shown());

        StoreSetting::current()->update(['show_out_of_stock' => false]);
        $this->assertSame(['full', 'last'], $this->shown());
        $this->assertSame(['Chairs'], collect($this->getJson('/api/v1/getCategoriesPublic')->json('categories.data'))->pluck('name')->all());
        $this->assertSame(2, $this->getJson('/api/v1/getCategoriesPublic')->json('categories.data.0.product_count'));

        // Kept for somebody's unpaid order: nobody else can buy it, so it is not shown.
        $this->buy('last')->assertCreated();
        $this->assertSame(['full'], $this->shown());
        // A wishlist and an old link still open it.
        $this->assertCount(1, $this->shown('?ids='.Product::where('slug', 'gone')->value('id')));
        $this->getJson('/api/v1/getProductPublic/gone')->assertOk();
    }

    public function test_paused_orders_stop_only_new_orders(): void
    {
        $order = $this->buy('full')->assertCreated()->json('order.id');
        StoreSetting::current()->update(['maintenance_mode' => true]);
        $this->getJson('/api/v1/getStoreThemePublic')->assertJsonPath('theme.orders_paused', true)->assertJsonStructure(['theme' => ['delivery_time']]);
        $this->buy('full')->assertStatus(503)->assertJsonPath('code', 'orders_paused');
        $this->getJson("/api/v1/customer/getMyOrder/{$order}")->assertOk();
        $this->post("/api/v1/customer/sendPaymentProof/{$order}", ['message' => 'Paid, ref 1234'], ['Accept' => 'application/json'])->assertCreated();

        StoreSetting::current()->update(['maintenance_mode' => false]);
        $this->buy('full')->assertCreated();
    }
}
