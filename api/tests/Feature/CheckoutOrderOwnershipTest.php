<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CheckoutOrderOwnershipTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_with_bearer_token_links_order_to_customer(): void
    {
        Config::set('services.pesapal.consumer_key', 'test-key');
        Config::set('services.pesapal.consumer_secret', 'test-secret');
        Config::set('services.pesapal.base_url', 'https://pay.pesapal.com/v3');
        Config::set('services.pesapal.ipn_id', '11111111-2222-3333-4444-555555555555');
        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/SubmitOrderRequest' => Http::response([
                'order_tracking_id' => 'track-owner',
                'merchant_reference' => 'ALL-OWNER',
                'redirect_url' => 'https://pay.pesapal.com/iframe/owner',
                'status' => '200',
            ]),
        ]);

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
                'payment_method' => 'pesapal',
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
    }
}
