<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PesapalCheckoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Config::set('services.pesapal.consumer_key', 'test-key');
        Config::set('services.pesapal.consumer_secret', 'test-secret');
        Config::set('services.pesapal.base_url', 'https://pay.pesapal.com/v3');
        Config::set('services.pesapal.ipn_id', '11111111-2222-3333-4444-555555555555');
        Config::set('app.storefront_url', 'http://shop.test');
    }

    private function makeCustomer(): User
    {
        $roleId = DB::table('roles')->insertGetId([
            'name' => 'customer',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return User::create([
            'name' => 'Buyer',
            'email' => 'buyer@example.com',
            'password' => bcrypt('secret'),
            'role_id' => $roleId,
            'country_code' => '+255',
            'phone' => '712345678',
        ]);
    }

    public function test_pesapal_checkout_creates_pending_order_and_returns_redirect_url(): void
    {
        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response([
                'token' => 'fake-token',
                'expiryDate' => now()->addMinutes(5)->toIso8601String(),
                'status' => '200',
            ]),
            'https://pay.pesapal.com/v3/api/Transactions/SubmitOrderRequest' => Http::response([
                'order_tracking_id' => 'track-abc-123',
                'merchant_reference' => 'ALL-TESTORDER1',
                'redirect_url' => 'https://pay.pesapal.com/iframe/abc',
                'status' => '200',
            ]),
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Chairs',
            'slug' => 'chairs',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Wedding Chair',
            'slug' => 'wedding-chair',
            'description' => 'Catalogue ref: AL-001. Minimum order: 10 pcs. Price excludes shipping.',
            'price' => 60000,
            'currency_code' => 'TZS',
            'stock_quantity' => 10,
            'status' => 'active',
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $user = $this->makeCustomer();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/getCart', [])->assertOk();

        $cartResponse = $this->postJson('/api/v1/addCartItem', ['product_id' => $productId, 'quantity' => 1]);
        $cartResponse->assertOk()->assertJsonPath('items.0.minimum_order_quantity', 10);

        $checkoutPayload = [
            'customer_name' => 'Asha M',
            'customer_phone' => '0712345678',
            'customer_email' => 'asha@example.com',
            'shipping_address_line1' => 'Plot 1',
            'shipping_city' => 'Dar es Salaam',
            'shipping_country' => 'Tanzania',
            'payment_method' => 'pesapal',
            'shipping_fee_tzs' => 0,
            'privacy_policy_accepted' => true,
        ];

        $this->postJson('/api/v1/checkout', $checkoutPayload)
            ->assertUnprocessable()
            ->assertJsonPath('code', 'minimum_order_quantity')
            ->assertJsonPath('minimum_order_quantity', 10);
        $this->assertDatabaseCount('orders', 0);
        Http::assertNothingSent();

        $this->postJson('/api/v1/updateCartItem', [
            'cart_item_id' => $cartResponse->json('items.0.id'),
            'quantity' => 10,
        ])->assertOk();

        $checkout = $this->postJson('/api/v1/checkout', $checkoutPayload);

        $checkout->assertCreated()
            ->assertJsonPath('pesapal.checkout_url', 'https://pay.pesapal.com/iframe/abc');

        $orderId = $checkout->json('order.id');
        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'payment_method' => 'pesapal',
            'payment_status' => 'pending',
            'order_status' => 'pending_payment',
        ]);
        $this->assertDatabaseHas('order_items', ['order_id' => $orderId, 'quantity' => 10]);

        $this->assertSame(10, (int) Product::find($productId)->stock_quantity);

        $payment = Payment::where('order_id', $orderId)->first();
        $this->assertNotNull($payment);
        $this->assertSame('pending', $payment->status);
        $this->assertSame('track-abc-123', $payment->external_reference);

        $cartAfter = $this->postJson('/api/v1/getCart', [])
            ->assertOk();
        $this->assertNotEmpty($cartAfter->json('items') ?? $cartAfter->json('cart.items'));
    }

    public function test_pesapal_ipn_marks_order_paid_and_reduces_stock(): void
    {
        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/GetTransactionStatus*' => Http::response([
                'payment_status_description' => 'COMPLETED',
                'amount' => 1000,
                'currency' => 'TZS',
                'merchant_reference' => 'ALL-PAID123',
                'status' => '200',
            ]),
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Chairs',
            'slug' => 'chairs',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Chair',
            'slug' => 'chair',
            'price' => 1000,
            'currency_code' => 'TZS',
            'stock_quantity' => 5,
            'status' => 'active',
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $order = Order::create([
            'order_number' => 'ALL-PAID123',
            'customer_name' => 'Buyer',
            'customer_phone' => '0712000000',
            'shipping_address_line1' => 'Addr',
            'shipping_city' => 'Dar',
            'shipping_country' => 'Tanzania',
            'payment_method' => 'pesapal',
            'payment_status' => 'pending',
            'order_status' => 'pending_payment',
            'subtotal_tzs' => 1000,
            'shipping_fee_tzs' => 0,
            'total_tzs' => 1000,
        ]);

        DB::table('order_items')->insert([
            'order_id' => $order->id,
            'product_id' => $productId,
            'product_name' => 'Chair',
            'sku' => '',
            'quantity' => 1,
            'unit_price_tzs' => 1000,
            'line_total_tzs' => 1000,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Payment::create([
            'order_id' => $order->id,
            'provider' => 'pesapal',
            'amount_tzs' => 1000,
            'status' => 'pending',
            'external_reference' => 'track-paid-1',
        ]);

        $this->getJson('/api/v1/pesapal/ipn?OrderTrackingId=track-paid-1&OrderMerchantReference=ALL-PAID123')
            ->assertOk()
            ->assertJsonPath('status', 200);

        $order->refresh();
        $this->assertSame('paid', $order->payment_status);
        $this->assertSame('awaiting_fulfillment', $order->order_status);
        $this->assertSame(4, (int) Product::find($productId)->stock_quantity);
    }

    public function test_pesapal_ipn_clears_customer_cart_after_payment(): void
    {
        $user = $this->makeCustomer();
        Sanctum::actingAs($user);

        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/GetTransactionStatus*' => Http::response([
                'payment_status_description' => 'COMPLETED',
                'amount' => 1000,
                'currency' => 'TZS',
                'merchant_reference' => 'ALL-CARTCLR1',
                'status' => '200',
            ]),
        ]);

        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Chairs',
            'slug' => 'chairs-cart',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $productId = DB::table('products')->insertGetId([
            'category_id' => $categoryId,
            'name' => 'Chair',
            'slug' => 'chair-cart',
            'price' => 1000,
            'currency_code' => 'TZS',
            'stock_quantity' => 5,
            'status' => 'active',
            'sort_order' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->postJson('/api/v1/getCart', [])->assertOk();

        $this->postJson('/api/v1/addCartItem', ['product_id' => $productId, 'quantity' => 1])
            ->assertOk();

        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/SubmitOrderRequest' => Http::response([
                'order_tracking_id' => 'track-cart-clear',
                'merchant_reference' => 'ALL-CARTCLR1',
                'redirect_url' => 'https://pay.pesapal.com/iframe/cart',
                'status' => '200',
            ]),
            'https://pay.pesapal.com/v3/api/Transactions/GetTransactionStatus*' => Http::response([
                'payment_status_description' => 'COMPLETED',
                'amount' => 1000,
                'currency' => 'TZS',
                'merchant_reference' => 'ALL-CARTCLR1',
                'status' => '200',
            ]),
        ]);

        $checkout = $this->postJson('/api/v1/checkout', [
                'customer_name' => 'Buyer',
                'customer_phone' => '0712000000',
                'shipping_address_line1' => 'Addr',
                'shipping_city' => 'Dar',
                'shipping_country' => 'Tanzania',
                'payment_method' => 'pesapal',
                'shipping_fee_tzs' => 0,
                'privacy_policy_accepted' => true,
            ])
            ->assertCreated();

        $orderId = $checkout->json('order.id');
        $order = Order::find($orderId);
        $this->assertNotNull($order);

        $cartBeforePay = $this->postJson('/api/v1/getCart', [])
            ->assertOk();
        $this->assertNotEmpty($cartBeforePay->json('items') ?? $cartBeforePay->json('cart.items'));

        $this->getJson('/api/v1/pesapal/ipn?OrderTrackingId=track-cart-clear&OrderMerchantReference='.$order->order_number)
            ->assertOk();

        $cartAfterPay = $this->postJson('/api/v1/getCart', [])
            ->assertOk();
        $this->assertEmpty($cartAfterPay->json('items') ?? $cartAfterPay->json('cart.items') ?? []);
    }

    public function test_pesapal_resume_returns_checkout_url_for_pending_order(): void
    {
        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/SubmitOrderRequest' => Http::response([
                'order_tracking_id' => 'track-resume-99',
                'merchant_reference' => 'ALL-RESUME99',
                'redirect_url' => 'https://pay.pesapal.com/iframe/resume',
                'status' => '200',
            ]),
        ]);

        $user = User::create([
            'name' => 'Buyer',
            'email' => 'buyer@example.com',
            'password' => bcrypt('secret'),
            'phone' => '0712345678',
        ]);

        $order = Order::create([
            'order_number' => 'ALL-RESUME99',
            'user_id' => $user->id,
            'customer_name' => 'Buyer',
            'customer_phone' => '0712345678',
            'customer_email' => 'buyer@example.com',
            'shipping_address_line1' => 'Addr',
            'shipping_city' => 'Dar',
            'shipping_country' => 'Tanzania',
            'payment_method' => 'pesapal',
            'payment_status' => 'pending',
            'order_status' => 'pending_payment',
            'subtotal_tzs' => 50000,
            'shipping_fee_tzs' => 0,
            'total_tzs' => 50000,
        ]);

        Payment::create([
            'order_id' => $order->id,
            'provider' => 'pesapal',
            'amount_tzs' => 50000,
            'status' => 'pending',
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/v1/pesapal/resume/'.$order->id)
            ->assertOk()
            ->assertJsonPath('checkout_url', 'https://pay.pesapal.com/iframe/resume');

        $payment = Payment::where('order_id', $order->id)->first();
        $this->assertSame('track-resume-99', $payment->external_reference);
    }

    public function test_pesapal_submit_surfaces_array_validation_errors(): void
    {
        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/SubmitOrderRequest' => Http::response([
                'error' => ['code' => 'INVALID_REQUEST'],
                'message' => ['billing_address.phone_number is invalid'],
                'status' => '400',
            ]),
        ]);

        $order = Order::create([
            'order_number' => 'ALL-ARRAYERR',
            'customer_name' => 'Buyer',
            'customer_phone' => '0712000000',
            'shipping_address_line1' => 'Addr',
            'shipping_city' => 'Dar',
            'shipping_country' => 'Tanzania',
            'payment_method' => 'pesapal',
            'payment_status' => 'pending',
            'order_status' => 'pending_payment',
            'subtotal_tzs' => 1000,
            'shipping_fee_tzs' => 0,
            'total_tzs' => 1000,
        ]);

        $gateway = app(\App\Services\PesapalGateway::class);

        try {
            $gateway->submitOrder($order);
            $this->fail('Expected RuntimeException');
        } catch (\RuntimeException $e) {
            $this->assertStringContainsString('billing_address.phone_number is invalid', $e->getMessage());
            $this->assertStringNotContainsString('Array to string', $e->getMessage());
        }
    }

    public function test_pesapal_submit_amount_limit_shows_friendly_message(): void
    {
        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/SubmitOrderRequest' => Http::response([
                'error' => [
                    'error_type' => 'contractual_error',
                    'code' => 'amount_exceeds_default_limit',
                    'message' => 'Transaction amount exceeds limit.Contact support for assistance',
                ],
                'status' => '500',
            ]),
        ]);

        $order = Order::create([
            'order_number' => 'ALL-LIMIT',
            'customer_name' => 'Buyer',
            'customer_phone' => '0712000000',
            'shipping_address_line1' => 'Addr',
            'shipping_city' => 'Dar',
            'shipping_country' => 'Tanzania',
            'payment_method' => 'pesapal',
            'payment_status' => 'pending',
            'order_status' => 'pending_payment',
            'subtotal_tzs' => 156000,
            'shipping_fee_tzs' => 0,
            'total_tzs' => 156000,
        ]);

        $gateway = app(\App\Services\PesapalGateway::class);

        try {
            $gateway->submitOrder($order);
            $this->fail('Expected RuntimeException');
        } catch (\RuntimeException $e) {
            $this->assertStringContainsString('per-transaction limit', $e->getMessage());
        }
    }
}
