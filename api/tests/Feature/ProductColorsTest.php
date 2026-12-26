<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProductColorsTest extends TestCase
{
    use RefreshDatabase;

    private const GUEST = ['X-Guest-Token' => 'guest-colours'];

    private function chair(array $colors = ['Gold', 'Silver'], array $extra = []): Product
    {
        $category = DB::table('categories')->insertGetId(['name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        $chair = Product::create($extra + [
            'category_id' => $category, 'name' => 'Chiavari Chair', 'slug' => 'chiavari', 'price' => 10000,
            'currency_code' => 'TZS', 'stock_quantity' => 10, 'status' => 'active',
        ]);
        foreach ($colors as $n => $color) {
            DB::table('product_images')->insert(['product_id' => $chair->id, 'path' => "p/$n.jpg", 'image_url' => "https://img.test/$n.jpg", 'color' => $color, 'sort_order' => $n, 'is_primary' => $n === 0]);
        }

        return $chair;
    }

    private function add(Product $chair, ?string $color, int $quantity = 2)
    {
        return $this->postJson('/api/v1/addCartItem', ['product_id' => $chair->id, 'color' => $color, 'quantity' => $quantity], self::GUEST);
    }

    public function test_each_colour_is_its_own_line_with_its_own_photo(): void
    {
        $chair = $this->chair();
        $this->add($chair, 'Gold')->assertOk();
        $this->add($chair, 'silver')->assertOk();
        $items = collect($this->add($chair, 'Gold')->assertOk()->json('items'));

        $this->assertSame(['Chiavari Chair (Gold)' => 4, 'Chiavari Chair (Silver)' => 2], $items->pluck('quantity', 'product_name')->all());
        $this->assertSame('https://img.test/1.jpg', $items->firstWhere('color', 'Silver')['product_image']);
        $this->add($chair, 'Purple')->assertStatus(422);
        // 6 of 10 are in the cart already, whatever their colour.
        $this->add($chair, 'Silver', 5)->assertStatus(422);
    }

    public function test_an_app_without_the_picker_still_buys_and_the_team_sees_the_colour_is_open(): void
    {
        $this->add($this->chair(), null)->assertOk()->assertJsonPath('items.0.product_name', 'Chiavari Chair (colour not chosen)');
    }

    public function test_the_minimum_order_counts_all_colours_together(): void
    {
        $this->seed(RoleSeeder::class);
        $chair = $this->chair(['Gold', 'Silver'], ['minimum_order_quantity' => 10, 'stock_quantity' => 100]);
        Sanctum::actingAs(User::factory()->create());
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        $order = [
            'customer_name' => 'Buyer Person', 'customer_phone' => '+255712345678', 'shipping_address_line1' => 'Plot 1 Samora Avenue',
            'shipping_city' => 'Dar es Salaam', 'shipping_region' => 'Dar es Salaam', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
        ];
        $lines = fn ($response) => collect($response->assertOk()->json('items'))->map(fn ($i) => [$i['color'], $i['quantity'], $i['minimum_order_quantity']])->all();

        // One gold stays one, and the cart asks for the rest.
        $this->assertSame([['Gold', 1, 10]], $lines($this->add($chair, 'Gold', 1)));
        $this->postJson('/api/v1/checkout', $order)->assertStatus(422)
            ->assertJsonPath('error', 'Minimum order for Chiavari Chair is 10 units, all colours together.');

        $response = $this->add($chair, 'Silver', 9);
        $this->assertSame([['Gold', 1, 1], ['Silver', 9, 9]], $lines($response));

        $silver = collect($response->json('items'))->firstWhere('color', 'Silver')['id'];
        $this->assertSame([['Gold', 1, 5], ['Silver', 5, 9]], $lines($this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $silver, 'quantity' => 5])));
        $this->postJson('/api/v1/checkout', $order)->assertStatus(422);
        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $silver, 'quantity' => 9])->assertOk();
        $this->postJson('/api/v1/checkout', $order)->assertCreated();
        $this->assertSame(['Gold' => 1, 'Silver' => 9], DB::table('order_items')->orderBy('color')->pluck('quantity', 'color')->all());
    }

    public function test_a_removed_item_does_not_return_with_its_old_quantity_at_sign_in(): void
    {
        $this->seed(RoleSeeder::class);
        $chair = $this->chair();
        $user = User::factory()->create();
        $cart = DB::table('carts')->insertGetId(['user_id' => $user->id]);
        DB::table('cart_items')->insert(['cart_id' => $cart, 'product_id' => $chair->id, 'color' => 'Gold', 'quantity' => 5, 'deleted_at' => now()]);
        $this->add($chair, 'Gold', 1)->assertOk();
        Sanctum::actingAs($user);
        $this->postJson('/api/v1/getCart', [], self::GUEST)->assertOk()->assertJsonPath('items.0.quantity', 1);
    }

    public function test_without_colours_the_minimum_is_still_filled_in(): void
    {
        $chair = $this->chair([null], ['minimum_order_quantity' => 10, 'stock_quantity' => 100]);
        $this->add($chair, null, 1)->assertOk()->assertJsonPath('items.0.quantity', 10);
    }

    public function test_products_without_colours_stay_as_they_were(): void
    {
        $chair = $this->chair([null]);
        $this->add($chair, null)->assertOk();
        $this->add($chair, null)->assertOk()->assertJsonCount(1, 'items')
            ->assertJsonPath('items.0.product_name', 'Chiavari Chair')->assertJsonPath('items.0.quantity', 4);
    }

    public function test_the_order_keeps_the_colour_and_guest_colours_survive_sign_in(): void
    {
        $this->seed(RoleSeeder::class);
        $chair = $this->chair();
        $this->add($chair, 'Gold')->assertOk();
        $this->add($chair, 'Silver', 3)->assertOk();

        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/v1/addCartItem', ['product_id' => $chair->id, 'color' => 'Gold', 'quantity' => 1])->assertOk();
        $this->postJson('/api/v1/getCart', [], self::GUEST)->assertOk()->assertJsonCount(2, 'items');

        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        $order = [
            'customer_name' => 'Buyer Person', 'customer_phone' => '+255712345678', 'shipping_address_line1' => 'Plot 1 Samora Avenue',
            'shipping_city' => 'Dar es Salaam', 'shipping_region' => 'Dar es Salaam', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
        ];

        // Silver was withdrawn after it went into the cart.
        DB::table('product_images')->where('color', 'Silver')->update(['deleted_at' => now()]);
        $this->postJson('/api/v1/checkout', $order)->assertStatus(422)->assertJsonPath('code', 'color_unavailable');
        DB::table('product_images')->update(['deleted_at' => null]);

        $id = $this->postJson('/api/v1/checkout', $order)->assertCreated()->json('order.id');
        $this->assertSame(['Gold' => 3, 'Silver' => 3], DB::table('order_items')->where('order_id', $id)->orderBy('color')->pluck('quantity', 'color')->all());
        $this->assertSame('Chiavari Chair (Gold)', DB::table('order_items')->where('color', 'Gold')->value('product_name'));
    }

    public function test_admin_names_the_colour_on_a_photo(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $chair = $this->chair(['Gold', null]);
        $photo = DB::table('product_images')->whereNull('color')->value('id');
        $this->putJson("/api/v1/admin/setProductImageColor/{$photo}", ['color' => 'x'])->assertUnauthorized();

        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $this->putJson("/api/v1/admin/setProductImageColor/{$photo}", ['color' => ' gold '])->assertOk()->assertJsonPath('color', 'Gold');
        $this->putJson("/api/v1/admin/setProductImageColor/{$photo}", ['color' => 'Rose  gold'])->assertOk()->assertJsonPath('color', 'Rose gold');
        $this->getJson('/api/v1/getProductPublic/'.$chair->slug)->assertOk()->assertJsonPath('images.*.color', ['Gold', 'Rose gold']);
        $this->putJson("/api/v1/admin/setProductImageColor/{$photo}", ['color' => ''])->assertOk()->assertJsonPath('color', null);
    }
}
