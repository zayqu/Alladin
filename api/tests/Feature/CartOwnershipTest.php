<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CartOwnershipTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_the_cart_owner_can_update_or_remove_a_line(): void
    {
        $this->seed(RoleSeeder::class);
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $line = $this->createLine(Cart::create(['user_id' => $owner->id]));

        Sanctum::actingAs($other);
        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $line->id, 'quantity' => 0])->assertNotFound();
        $this->assertSame(2, (int) $line->fresh()->quantity);

        Sanctum::actingAs($owner);
        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $line->id, 'quantity' => 3])
            ->assertOk()->assertJsonPath('items.0.quantity', 3);
        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $line->id, 'quantity' => '0'])
            ->assertOk()->assertJsonCount(0, 'items');
        $this->assertSoftDeleted($line);
    }

    public function test_guest_cart_items_stay_scoped_to_the_active_guest_cart(): void
    {
        $line = $this->createLine(Cart::create(['guest_token' => 'test-guest-cart']));

        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $line->id, 'quantity' => 3])->assertNotFound();
        $this->assertSame(2, (int) $line->fresh()->quantity);

        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $line->id, 'quantity' => -1], [
            'X-Guest-Token' => 'test-guest-cart',
        ])->assertUnprocessable()->assertJsonValidationErrors('quantity');
        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $line->id, 'quantity' => 3], [
            'X-Guest-Token' => 'test-guest-cart',
        ])->assertOk()->assertJsonPath('items.0.quantity', 3);
    }

    public function test_a_guest_can_shop_again_after_signing_in_and_out(): void
    {
        $this->seed(RoleSeeder::class);
        $user = User::factory()->create();
        $this->createLine(Cart::create(['user_id' => $user->id]));
        $guest = ['X-Guest-Token' => 'same-phone'];
        $productId = Product::value('id');

        $this->postJson('/api/v1/addCartItem', ['product_id' => $productId, 'quantity' => 1], $guest)->assertOk();
        Sanctum::actingAs($user);
        $this->postJson('/api/v1/getCart', [], $guest)->assertOk()->assertJsonPath('items.0.quantity', 3);

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/v1/getCart', [], $guest)->assertOk()->assertJsonCount(0, 'items');
        $this->postJson('/api/v1/addCartItem', ['product_id' => $productId, 'quantity' => 1], $guest)->assertOk();

        // Carts closed before this was fixed still hold their token.
        Cart::where('guest_token', 'same-phone')->first()->delete();
        $this->postJson('/api/v1/getCart', [], $guest)->assertOk()->assertJsonCount(0, 'items');
        $this->assertSame(1, Cart::where('guest_token', 'same-phone')->count());
    }

    private function createLine(Cart $cart): CartItem
    {
        $categoryId = DB::table('categories')->insertGetId(['name' => 'Chairs', 'slug' => 'chairs']);
        $product = Product::create([
            'category_id' => $categoryId,
            'name' => 'Wedding Chair',
            'price' => 10000,
            'currency_code' => 'TZS',
            'stock_quantity' => 10,
            'status' => 'active',
        ]);

        return CartItem::create(['cart_id' => $cart->id, 'product_id' => $product->id, 'quantity' => 2]);
    }
}
