<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CheckoutOrderOwnershipTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_with_bearer_token_links_order_to_customer(): void
    {
        DB::table('payment_gateways')->where('provider_code', 'manual_transfer')->update(['is_active' => true, 'instructions' => 'Bank details']);

        $customerRoleId = DB::table('roles')->insertGetId([
            'name' => 'customer',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $user = User::create([
            'name' => 'Buyer',
            'email' => 'buyer@example.com',
            'password' => Hash::make('secret123'),
            'role_id' => $customerRoleId,
            'country_code' => '+255',
            'phone' => '712345678',
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Accessories',
            'slug' => 'accessories',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Test Cable',
            'slug' => 'test-cable',
            'price' => 10000,
            'currency_code' => 'TZS',
            'stock_quantity' => 50,
            'status' => 'active',
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $token = $user->createToken('test')->plainTextToken;

        $cartResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/getCart', ['currency_id' => null]);

        $cartResponse->assertOk();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/addCartItem', [
                'product_id' => $productId,
                'quantity' => 1,
            ])
            ->assertOk();

        $checkout = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/checkout', [
                'customer_name' => 'Buyer',
                'customer_phone' => '712345678',
                'customer_email' => 'buyer@example.com',
                'shipping_address_line1' => 'Plot 12',
                'shipping_city' => 'Dar es Salaam',
                'shipping_country' => 'Tanzania',
                'payment_method' => 'manual_transfer',
                'shipping_fee_tzs' => 0,
            ]);

        $checkout->assertStatus(201);
        $orderId = $checkout->json('order.id');

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'user_id' => $user->id,
        ]);

        $orders = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/customer/getMyOrders');

        $orders->assertOk();
        $orders->assertJsonPath('orders.data.0.id', $orderId);
        $orders->assertJsonStructure(['orders' => ['data' => [['first_item', 'photo']]]]);
    }
}
