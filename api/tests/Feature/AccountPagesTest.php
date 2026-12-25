<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountPagesTest extends TestCase
{
    use RefreshDatabase;

    public function test_photos_show_in_the_wishlist_cart_and_orders(): void
    {
        $user = $this->customer('a@example.com', '712000001');
        $category = DB::table('categories')->insertGetId(['name' => 'C', 'slug' => 'c', 'sort_order' => 0, 'is_active' => true]);
        $product = DB::table('products')->insertGetId([
            'category_id' => $category, 'name' => 'Chair', 'slug' => 'chair', 'price' => 10, 'currency_code' => 'TZS', 'stock_quantity' => 5, 'status' => 'active', 'sort_order' => 0,
        ]);
        // No photo is marked primary, as happens after some imports.
        DB::table('product_images')->insert([
            ['product_id' => $product, 'path' => 'products/2.png', 'sort_order' => 2, 'is_primary' => false],
            ['product_id' => $product, 'path' => 'products/1.png', 'sort_order' => 1, 'is_primary' => false],
        ]);
        DB::table('wishlists')->insert(['user_id' => $user->id, 'product_id' => $product, 'created_at' => now()]);
        $order = DB::table('orders')->insertGetId([
            'order_number' => 'A1', 'user_id' => $user->id, 'customer_name' => 'A', 'customer_phone' => '1', 'shipping_address_line1' => 'x', 'shipping_city' => 'y',
            'payment_method' => 'paypal', 'payment_status' => 'pending', 'order_status' => 'pending_payment', 'subtotal_tzs' => 10, 'total_tzs' => 10, 'created_at' => now(),
        ]);
        DB::table('order_items')->insert(['order_id' => $order, 'product_id' => $product, 'product_name' => 'Chair', 'sku' => '', 'quantity' => 1, 'unit_price_tzs' => 10, 'line_total_tzs' => 10]);
        Sanctum::actingAs($user);
        $photo = rtrim(config('app.url'), '/').'/api/v1/media/products/1.png';

        $this->getJson('/api/v1/customer/getWishlist')->assertJsonPath('items.0.primary_image', $photo)->assertJsonPath('items.0.price_tzs', 10);
        $this->getJson("/api/v1/customer/getMyOrder/{$order}")->assertJsonPath('items.0.product_image', $photo);
        $this->postJson('/api/v1/addCartItem', ['product_id' => $product, 'quantity' => 1])->assertJsonPath('items.0.primary_image', $photo);

        // A product taken off sale cannot be ordered, so it must not sit in the cart total.
        DB::table('products')->where('id', $product)->update(['status' => 'draft']);
        $this->postJson('/api/v1/getCart')->assertJsonCount(0, 'items');
    }

    public function test_profile_changes_keep_sign_in_working_and_explain_mistakes(): void
    {
        $this->customer('b@example.com', '712000002');
        Sanctum::actingAs($this->customer('a@example.com', '712000001'));

        $this->putJson('/api/v1/customer/updateProfile', ['country_code' => '+255', 'phone' => '0712 000 009'])->assertOk()->assertJsonPath('user.phone', '712000009');
        $this->postJson('/api/v1/signinCustomer', ['country_code' => '+255', 'phone' => '0712000009', 'password' => 'secret123'])->assertOk();
        $this->putJson('/api/v1/customer/updateProfile', ['country_code' => '+255', 'phone' => '0712000002'])->assertStatus(422)->assertJsonPath('error', 'Another account already uses this phone number.');
        $this->assertStringContainsString('email', $this->putJson('/api/v1/customer/updateProfile', ['email' => 'b@example.com'])->assertStatus(422)->json('error'));
        $this->assertStringContainsString('password', $this->putJson('/api/v1/customer/changePassword', ['current_password' => 'secret123', 'new_password' => 'new-secret', 'new_password_confirmation' => 'other'])->assertStatus(422)->json('error'));
    }

    private function customer(string $email, string $phone): User
    {
        $role = DB::table('roles')->where('name', 'customer')->value('id') ?? DB::table('roles')->insertGetId(['name' => 'customer']);

        return User::create(['name' => 'U', 'email' => $email, 'password' => 'secret123', 'role_id' => $role, 'country_code' => '+255', 'phone' => $phone]);
    }
}
