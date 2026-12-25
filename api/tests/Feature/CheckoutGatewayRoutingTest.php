<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CheckoutGatewayRoutingTest extends TestCase
{
    use RefreshDatabase;

    private const SANDBOX = 'https://cybqa.pesapal.com/pesapalv3';

    protected function setUp(): void
    {
        parent::setUp();
        Config::set('payments.manage_checkout_gateways', true);
        Config::set('services.pesapal.consumer_key', 'synthetic-key');
        Config::set('services.pesapal.consumer_secret', 'synthetic-secret');
        Config::set('services.pesapal.base_url', self::SANDBOX);
        Config::set('services.pesapal.currency', 'TZS');
        Config::set('services.pesapal.ipn_id', 'synthetic-ipn');
        Config::set('app.storefront_url', 'https://shop.test');
        Http::preventStrayRequests();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
    }

    private function admin(): void
    {
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
    }

    private function customer(): void
    {
        Sanctum::actingAs(User::create([
            'name' => 'Synthetic Buyer',
            'email' => 'synthetic@example.test',
            'password' => bcrypt('synthetic-test'),
            'role_id' => DB::table('roles')->where('name', 'customer')->value('id'),
            'phone' => '700000001',
            'country_code' => '+255',
        ]));
    }

    private function addGateway(string $provider, bool $active): int
    {
        return DB::table('payment_gateways')->insertGetId([
            'provider_code' => $provider,
            'display_name' => ucfirst($provider),
            'is_active' => $active,
            'mode' => 'test',
            'currency_code' => 'TZS',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function checkoutPayload(string $provider): array
    {
        return [
            'customer_name' => 'Synthetic Buyer',
            'customer_phone' => '0700000001',
            'shipping_address_line1' => 'Synthetic test address',
            'shipping_city' => 'Test city',
            'payment_method' => $provider,
            'privacy_policy_accepted' => true,
        ];
    }

    public function test_admin_switch_controls_new_checkout_and_unknown_integrations_stay_disabled(): void
    {
        $this->admin();
        $id = $this->addGateway('pesapal', false);
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertOk()->assertExactJson(['methods' => []]);
        $this->putJson("/api/v1/admin/updateGateway/$id", ['is_active' => true])->assertOk();
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertOk()->assertJsonPath('methods.0.value', 'pesapal');
        $this->getJson("/api/v1/admin/getGateway/$id")->assertOk()->assertJsonPath('gateway.integration_status', 'available');
        $this->putJson("/api/v1/admin/updateGateway/$id", ['is_active' => false])->assertOk();
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertExactJson(['methods' => []]);
        $this->postJson('/api/v1/admin/addGateway', [
            'provider_code' => 'azampay', 'display_name' => 'AzamPay', 'mode' => 'test', 'is_active' => false,
        ])->assertCreated();
        $azam = DB::table('payment_gateways')->where('provider_code', 'azampay')->first();
        $this->putJson("/api/v1/admin/updateGateway/{$azam->id}", ['is_active' => true])->assertUnprocessable();
        $this->getJson("/api/v1/admin/getGateway/{$azam->id}")->assertJsonPath('gateway.integration_status', 'integration_required');
        Http::assertNothingSent();
    }

    public function test_unavailable_gateway_does_not_create_an_order_or_contact_provider(): void
    {
        $this->customer();
        foreach (['azampay', 'pesapal', 'cash_on_delivery'] as $provider) {
            $this->postJson('/api/v1/checkout', $this->checkoutPayload($provider))
                ->assertUnprocessable()->assertJsonPath('code', 'payment_method_unavailable');
        }
        $this->assertDatabaseCount('orders', 0);
        $this->assertDatabaseCount('payments', 0);
        Http::assertNothingSent();
    }

    public function test_staging_rejects_live_provider_config_even_with_enabled_entry(): void
    {
        $this->addGateway('pesapal', true);
        Config::set('services.pesapal.base_url', 'https://pay.pesapal.com/v3');
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertExactJson(['methods' => []]);
        $this->customer();
        $this->postJson('/api/v1/checkout', $this->checkoutPayload('pesapal'))->assertUnprocessable();
        $this->assertDatabaseCount('orders', 0);
        Http::assertNothingSent();
    }

    public function test_enabled_gateway_returns_pending_order_and_existing_pesapal_contract(): void
    {
        $gatewayId = $this->addGateway('pesapal', true);
        $this->customer();
        $category = DB::table('categories')->insertGetId([
            'name' => 'Synthetic', 'slug' => 'synthetic', 'sort_order' => 0, 'is_active' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $product = DB::table('products')->insertGetId([
            'category_id' => $category, 'name' => 'Synthetic chair', 'slug' => 'synthetic-chair',
            'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => 5, 'status' => 'active',
            'sort_order' => 0, 'created_at' => now(), 'updated_at' => now(),
        ]);
        Http::fake([
            self::SANDBOX.'/api/Auth/RequestToken' => Http::response(['token' => 'synthetic-token']),
            self::SANDBOX.'/api/Transactions/SubmitOrderRequest' => Http::response([
                'order_tracking_id' => 'synthetic-track-1',
                'redirect_url' => 'https://cybqa.pesapal.com/pesapalv3/test-only',
                'status' => '200',
            ]),
        ]);
        $this->postJson('/api/v1/getCart', [])->assertOk();
        $this->postJson('/api/v1/addCartItem', ['product_id' => $product, 'quantity' => 1])->assertOk();
        $response = $this->postJson('/api/v1/checkout', $this->checkoutPayload('pesapal'))
            ->assertCreated()->assertJsonPath('payment.provider', 'pesapal')
            ->assertJsonPath('payment.checkout_url', 'https://cybqa.pesapal.com/pesapalv3/test-only')
            ->assertJsonPath('pesapal.checkout_url', 'https://cybqa.pesapal.com/pesapalv3/test-only');
        $order = Order::findOrFail($response->json('order.id'));
        $this->assertSame('pending', $order->payment_status);
        $this->assertSame('pending', Payment::where('order_id', $order->id)->firstOrFail()->status);
        $this->assertSame(5, (int) DB::table('products')->where('id', $product)->value('stock_quantity'));

        // An existing order keeps its original attempt when the gateway is disabled.
        DB::table('payment_gateways')->where('id', $gatewayId)->update(['is_active' => false]);
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertExactJson(['methods' => []]);
        $this->postJson('/api/v1/pesapal/resume/'.$order->id)
            ->assertOk()->assertJsonPath('order_tracking_id', 'synthetic-track-1');
        Http::assertSentCount(2);

        // A future provider's separate payment record must never be completed
        // by another provider's callback.
        $other = Payment::create([
            'order_id' => $order->id, 'provider' => 'azampay', 'amount_tzs' => 1000,
            'status' => 'pending', 'external_reference' => 'synthetic-azam-attempt',
        ]);
        $baseStatus = [
            'merchant_reference' => $order->order_number, 'currency' => 'TZS',
            'amount' => 1000, 'status' => '200',
        ];
        Http::fake([
            self::SANDBOX.'/api/Transactions/GetTransactionStatus*' => Http::sequence()
                ->push(array_merge($baseStatus, ['amount' => 999, 'payment_status_description' => 'COMPLETED']))
                ->push($baseStatus + ['payment_status_description' => 'PENDING'])
                ->push($baseStatus + ['payment_status_description' => 'FAILED'])
                ->push($baseStatus + ['payment_status_description' => 'COMPLETED'])
                ->push($baseStatus + ['payment_status_description' => 'COMPLETED']),
        ]);
        $callback = '/api/v1/pesapal/ipn?OrderTrackingId=synthetic-track-1&OrderMerchantReference='.$order->order_number;
        $this->getJson($callback)->assertOk()->assertJsonPath('status', 500);
        $this->assertSame('pending', $order->refresh()->payment_status);
        $this->getJson($callback)->assertOk()->assertJsonPath('status', 200);
        $this->assertSame('pending', $order->refresh()->payment_status);
        $this->getJson($callback)->assertOk()->assertJsonPath('status', 200);
        $this->assertSame('failed', Payment::where('order_id', $order->id)->where('provider', 'pesapal')->firstOrFail()->status);
        $this->assertSame('pending', $order->refresh()->payment_status);
        $this->assertSame(5, (int) DB::table('products')->where('id', $product)->value('stock_quantity'));
        $this->getJson($callback)->assertOk()->assertJsonPath('status', 200);
        $this->getJson($callback)->assertOk()->assertJsonPath('status', 200);
        $this->assertSame('paid', $order->refresh()->payment_status);
        $this->assertSame('completed', Payment::where('order_id', $order->id)->where('provider', 'pesapal')->firstOrFail()->status);
        $this->assertSame('pending', $other->refresh()->status);
        $this->assertSame(4, (int) DB::table('products')->where('id', $product)->value('stock_quantity'));

    }
}
