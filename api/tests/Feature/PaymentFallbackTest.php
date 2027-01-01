<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\AdminPermissionService;
use App\Support\MoneyConverter;
use Database\Seeders\AdminPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentFallbackTest extends TestCase
{
    use RefreshDatabase;

    private const BANK = "Example Bank\nAccount name: Test Shop\nUse your order number as reference";

    private int $productId;

    private User $buyer;

    protected function setUp(): void
    {
        parent::setUp();
        Config::set('app.storefront_url', 'https://shop.test');

        $this->buyer = $this->user('customer', 'buyer@example.com');
        $category = DB::table('categories')->insertGetId(['name' => 'C', 'slug' => 'c', 'sort_order' => 0, 'is_active' => true]);
        $this->productId = DB::table('products')->insertGetId([
            'category_id' => $category, 'name' => 'Lamp', 'slug' => 'lamp', 'price' => 10000, 'currency_code' => 'TZS',
            'stock_quantity' => 50, 'status' => 'active', 'sort_order' => 0,
        ]);
    }

    private function user(string $role, string $email): User
    {
        $roleId = DB::table('roles')->where('name', $role)->value('id') ?? DB::table('roles')->insertGetId(['name' => $role]);

        return User::create(['name' => 'U', 'email' => $email, 'password' => 'secret123', 'role_id' => $roleId]);
    }

    private function enableBank(): void
    {
        DB::table('payment_gateways')->where('provider_code', 'manual_transfer')->update(['is_active' => true, 'instructions' => self::BANK]);
    }

    private function enableAzamPay(): \OpenSSLAsymmetricKey
    {
        $key = openssl_pkey_new(['private_key_bits' => 2048]);
        Config::set('services.azampay', array_merge(config('services.azampay'), [
            'app_name' => 'a', 'client_id' => 'c', 'client_secret' => 's', 'vendor_id' => 'v',
            'callback_public_key' => openssl_pkey_get_details($key)['key'],
        ]));
        DB::table('payment_gateways')->where('provider_code', 'azampay')->update(['is_active' => true]);

        return $key;
    }

    private function checkout(string $method)
    {
        Sanctum::actingAs($this->buyer);
        $this->postJson('/api/v1/addCartItem', ['product_id' => $this->productId, 'quantity' => 2])->assertOk();

        return $this->postJson('/api/v1/checkout', [
            'customer_name' => 'Buyer', 'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 12', 'shipping_city' => 'London', 'shipping_country' => 'United Kingdom', 'payment_method' => $method,
        ]);
    }

    private function payPalFails(array $extra = []): void
    {
        Config::set('services.paypal', ['environment' => 'sandbox', 'client_id' => 'i', 'client_secret' => 's']);
        DB::table('payment_gateways')->where('provider_code', 'paypal')->update(['is_active' => true]);
        Http::fake($extra + [
            '*/v1/oauth2/token' => Http::response(['error_description' => 'Client Authentication failed'], 401),
        ]);
    }

    private function azamPayFakes(): array
    {
        return [
            '*/AppRegistration/GenerateToken' => Http::response(['data' => ['accessToken' => 'tok']]),
            '*/api/v1/Partner/PostCheckout' => Http::response('"https://checkout.example/pay/1"'),
        ];
    }

    private function signed(\OpenSSLAsymmetricKey $key, array $data): array
    {
        openssl_sign($data['utilityref'].$data['externalreference'].$data['transactionstatus'].$data['operator'], $signature, $key, OPENSSL_ALGO_SHA256);

        return $data + ['signature' => base64_encode($signature)];
    }

    public function test_failed_gateway_falls_back_to_bank_details(): void
    {
        $this->enableBank();
        $this->payPalFails();

        $response = $this->checkout('paypal')->assertCreated()
            ->assertJsonPath('payment.method', 'manual_transfer')
            ->assertJsonPath('payment.switched_from', 'paypal')
            ->assertJsonPath('payment.instructions', self::BANK);

        $order = Order::findOrFail($response->json('order.id'));
        $this->assertSame(['manual_transfer', 'pending', 'pending_payment'], [$order->payment_method, $order->payment_status, $order->order_status]);
        $this->assertSame(50, (int) DB::table('products')->value('stock_quantity'));
        $this->assertSame(1, Order::count());
        $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")
            ->assertJsonPath('order.payment_instructions', self::BANK)
            ->assertJsonMissingPath('payments.0.raw_payload');
    }

    public function test_failed_gateway_tries_another_online_gateway_before_bank(): void
    {
        $this->enableBank();
        $this->enableAzamPay();
        $this->payPalFails($this->azamPayFakes());

        $this->checkout('paypal')->assertCreated()
            ->assertJsonPath('payment.method', 'azampay')
            ->assertJsonPath('payment.checkout_url', 'https://checkout.example/pay/1');
    }

    public function test_order_is_kept_with_a_clear_message_when_nothing_works(): void
    {
        $this->payPalFails();
        $response = $this->checkout('paypal')->assertStatus(502);
        $this->assertStringContainsString('Your order is saved', $response->json('error'));
        $this->assertNotEmpty(Payment::first()->raw_payload['last_error']['message']);
        $this->assertSame('pending', Payment::first()->status);
    }

    public function test_customer_can_change_payment_method_only_on_their_own_unpaid_order(): void
    {
        $this->enableBank();
        $this->payPalFails();
        $id = $this->checkout('paypal')->json('order.id');

        $this->postJson("/api/v1/orders/{$id}/pay", ['payment_method' => 'manual_transfer'])->assertOk()->assertJsonPath('payment.instructions', self::BANK);
        $this->postJson("/api/v1/orders/{$id}/pay", ['payment_method' => 'selcom'])->assertStatus(422);

        Sanctum::actingAs($this->user('customer', 'other@example.com'));
        $this->postJson("/api/v1/orders/{$id}/pay", ['payment_method' => 'manual_transfer'])->assertNotFound();

        Order::whereKey($id)->update(['payment_status' => 'paid', 'order_status' => 'awaiting_fulfillment']);
        Sanctum::actingAs($this->buyer);
        $this->postJson("/api/v1/orders/{$id}/pay", ['payment_method' => 'manual_transfer'])->assertStatus(422);
    }

    public function test_bank_transfer_is_not_offered_without_bank_details(): void
    {
        DB::table('payment_gateways')->where('provider_code', 'manual_transfer')->update(['is_active' => true]);
        $this->assertNotContains('manual_transfer', collect($this->getJson('/api/v1/getPaymentMethodsPublic')->json('payment_methods'))->pluck('value'));
    }

    public function test_public_payment_methods_do_not_reveal_bank_details(): void
    {
        $this->enableBank();
        $this->assertStringNotContainsString('Example Bank', $this->getJson('/api/v1/getPaymentMethodsPublic')->getContent());
    }

    public function test_admin_confirming_a_bank_transfer_reduces_stock_once(): void
    {
        $this->enableBank();
        $id = $this->checkout('manual_transfer')->assertCreated()->json('order.id');

        $staff = $this->user('admin', 'admin@example.com');
        $this->seed(AdminPermissionSeeder::class);
        app(AdminPermissionService::class)->grantAllRights($staff->id);
        Sanctum::actingAs($staff);
        foreach (['paid', 'pending', 'paid'] as $status) {
            $this->putJson("/api/v1/admin/updateOrderPaymentStatus/{$id}", ['payment_status' => $status] + $this->bankMoney(20000))->assertOk();
        }

        $this->assertSame(48, (int) DB::table('products')->value('stock_quantity'));
        $this->assertSame('completed', Payment::first()->status);
    }

    public function test_azampay_callback_marks_paid_only_with_a_valid_signature(): void
    {
        $key = $this->enableAzamPay();
        Http::fake($this->azamPayFakes());
        $number = $this->checkout('azampay')->assertCreated()->json('order.order_number');
        $data = ['utilityref' => $number, 'externalreference' => 'ext1', 'transactionstatus' => 'success', 'operator' => 'Mpesa', 'amount' => '20000'];

        $this->postJson('/api/v1/azampay/callback', $data)->assertForbidden();
        $this->postJson('/api/v1/azampay/callback', $data + ['signature' => base64_encode('fake')])->assertForbidden();
        $tampered = array_merge($this->signed($key, array_merge($data, ['transactionstatus' => 'failure'])), ['transactionstatus' => 'success']);
        $this->postJson('/api/v1/azampay/callback', $tampered)->assertForbidden();
        $this->assertSame('pending', Order::first()->payment_status);

        $this->postJson('/api/v1/azampay/callback', $this->signed($key, array_merge($data, ['amount' => '5'])))->assertOk();
        // A true signature alone says nothing about how much money came, or in which currency.
        $this->postJson('/api/v1/azampay/callback', $this->signed($key, array_diff_key($data, ['amount' => 1])))->assertOk();
        $this->postJson('/api/v1/azampay/callback', $this->signed($key, $data + ['currency' => 'USD']))->assertOk();
        $this->assertStringContainsString('Check it in AzamPay', Payment::first()->raw_payload['last_error']['message']);
        $this->assertSame('pending', Order::first()->payment_status);

        $this->postJson('/api/v1/azampay/callback', $this->signed($key, $data))->assertOk();
        $this->postJson('/api/v1/azampay/callback', $this->signed($key, $data))->assertOk();
        $this->assertSame('paid', Order::first()->payment_status);
        $this->assertSame(48, (int) DB::table('products')->value('stock_quantity'));
    }

    private function admin(): void
    {
        $staff = $this->user('admin', 'keys@example.com');
        $this->seed(AdminPermissionSeeder::class);
        app(AdminPermissionService::class)->grantAllRights($staff->id);
        Sanctum::actingAs($staff);
    }

    public function test_admin_saves_keys_encrypted_and_they_are_never_sent_back(): void
    {
        $this->admin();
        $id = DB::table('payment_gateways')->where('provider_code', 'paypal')->value('id');
        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['mode' => 'live', 'is_active' => true, 'credentials' => ['client_id' => 'my-id', 'client_secret' => 'top-secret', 'evil' => 'x']])->assertOk();
        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['credentials' => ['client_id' => '', 'client_secret' => '']])->assertOk();

        $this->assertStringNotContainsString('top-secret', DB::table('payment_gateways')->where('id', $id)->value('credentials'));
        foreach (['getGateways', "getGateway/{$id}"] as $url) {
            $body = $this->getJson("/api/v1/admin/{$url}")->assertOk()->getContent();
            $this->assertStringNotContainsString('top-secret', $body);
            $this->assertStringNotContainsString('my-id', $body);
        }
        $this->assertContains('paypal', collect($this->getJson('/api/v1/getPaymentMethodsPublic')->json('payment_methods'))->pluck('value'));
        $this->assertSame('top-secret', config('services.paypal.client_secret'));
        $this->assertNull(config('services.paypal.evil'));
        $this->assertSame('live', config('services.paypal.environment'));
    }

    private function payPalCheckout(string $captureStatus, string $usd): Order
    {
        DB::table('currencies')->insert(['code' => 'USD', 'name' => 'USD', 'symbol' => '$', 'decimal_places' => 2, 'rate_to_tzs' => 2500, 'is_active' => true, 'is_default' => false, 'sort_order' => 1]);
        MoneyConverter::clearCache();
        Config::set('services.paypal', ['environment' => 'sandbox', 'client_id' => 'i', 'client_secret' => 's']);
        DB::table('payment_gateways')->where('provider_code', 'paypal')->update(['is_active' => true]);
        Http::fake([
            '*/v1/oauth2/token' => Http::response(['access_token' => 'tok']),
            '*/v2/checkout/orders/PP1/capture' => fn () => Http::response(['purchase_units' => [['payments' => ['captures' => [[
                'id' => 'CAP1', 'status' => $captureStatus, 'custom_id' => Order::first()->order_number, 'amount' => ['currency_code' => 'USD', 'value' => $usd],
            ]]]]]]),
            '*/v2/checkout/orders' => Http::response(['id' => 'PP1', 'links' => [['rel' => 'payer-action', 'href' => 'https://paypal.example/approve']]]),
        ]);
        $this->checkout('paypal')->assertCreated()->assertJsonPath('payment.checkout_url', 'https://paypal.example/approve');
        Http::assertSent(fn ($r) => str_ends_with($r->url(), '/v2/checkout/orders') && $r['purchase_units'][0]['amount'] === ['currency_code' => 'USD', 'value' => '8.00']);

        return Order::first();
    }

    public function test_paypal_marks_paid_after_capture_and_only_once(): void
    {
        $order = $this->payPalCheckout('COMPLETED', '8.00');
        $this->get('/api/v1/paypal/return?token=WRONG')->assertRedirect('https://shop.test/account/orders');
        $this->assertSame('pending', $order->fresh()->payment_status);
        $this->get('/api/v1/paypal/return?token=PP1')->assertRedirect("https://shop.test/order-confirm/{$order->id}");
        $this->get('/api/v1/paypal/return?token=PP1')->assertRedirect();
        $this->assertSame('paid', $order->fresh()->payment_status);
        $this->assertSame([], $this->postJson('/api/v1/getCart')->json('items'));
        $this->assertSame(48, (int) DB::table('products')->value('stock_quantity'));
    }

    public function test_paypal_pending_or_wrong_amount_is_not_marked_paid(): void
    {
        $order = $this->payPalCheckout('COMPLETED', '1.00');
        $this->get('/api/v1/paypal/return?token=PP1')->assertRedirect();
        $this->assertSame('pending', $order->fresh()->payment_status);
        $this->assertStringContainsString('Check it in PayPal', Payment::first()->raw_payload['last_error']['message']);
    }

    public function test_bad_delivery_details_stop_the_order_and_good_ones_are_remembered(): void
    {
        $this->enableBank();
        Sanctum::actingAs($this->buyer);
        $this->postJson('/api/v1/addCartItem', ['product_id' => $this->productId, 'quantity' => 1])->assertOk();
        $order = ['customer_name' => 'Maziku', 'customer_phone' => '712345678', 'shipping_address_line1' => 'Maziku', 'shipping_city' => 'Maziku', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer'];

        $this->postJson('/api/v1/checkout', $order)->assertStatus(422)
            ->assertJsonPath('code', 'invalid_delivery_details')
            ->assertJsonStructure(['error', 'errors' => ['shipping_address_line1', 'shipping_city']]);
        $this->assertSame(0, Order::count());
        $this->postJson('/api/v1/checkout', ['customer_name' => 'A'])->assertStatus(422)->assertJsonStructure(['errors' => ['shipping_city']]);

        $this->getJson('/api/v1/getDeliveryOptions')->assertOk()->assertJsonPath('countries.0', 'Afghanistan')->assertJsonPath('last', null)->assertJsonPath('country', null);
        foreach (['Africa/Dar_es_Salaam' => 'Tanzania', 'Africa/Lusaka' => 'Zambia', 'Africa/Nairobi' => 'Kenya', 'Asia/Shanghai' => 'China', 'UTC' => null, 'Not/AZone' => null] as $zone => $country) {
            $this->getJson('/api/v1/getDeliveryOptions?timezone='.urlencode($zone))->assertJsonPath('country', $country);
        }
        $this->postJson('/api/v1/checkout', ['shipping_country' => null, 'shipping_address_line1' => 'Plot 4, Sinza', 'shipping_city' => 'Arusha'] + $order)->assertStatus(422)->assertJsonPath('error', 'Choose the country we send this order to.');
        // The older app leaves the country out; the customer's own phone code fills it in.
        $this->buyer->update(['country_code' => '+255']);
        unset($order['shipping_country']);
        $this->getJson('/api/v1/getDeliveryOptions?timezone=Africa/Nairobi')->assertJsonPath('country', 'Tanzania');
        $this->postJson('/api/v1/checkout', array_merge($order, ['shipping_address_line1' => 'Plot 4, Sinza', 'shipping_city' => 'Dar es Salaam']))->assertCreated();
        $this->getJson('/api/v1/getDeliveryOptions')->assertJsonPath('last.shipping_address_line1', 'Plot 4, Sinza')->assertJsonPath('last.shipping_country', 'Tanzania');
    }

    public function test_cart_starts_at_the_minimum_order_and_cannot_go_below_it(): void
    {
        DB::table('products')->where('id', $this->productId)->update(['minimum_order_quantity' => 10]);
        Sanctum::actingAs($this->buyer);
        $add = ['product_id' => $this->productId, 'quantity' => 1];

        $item = $this->postJson('/api/v1/addCartItem', $add)->assertOk()->assertJsonPath('items.0.quantity', 10)->json('items.0.id');
        $this->postJson('/api/v1/addCartItem', $add)->assertJsonPath('items.0.quantity', 11);
        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $item, 'quantity' => 9])->assertJsonPath('items.0.quantity', 10);
        $this->postJson('/api/v1/updateCartItem', ['cart_item_id' => $item, 'quantity' => 0])->assertJsonCount(0, 'items');

        DB::table('cart_items')->update(['deleted_at' => null, 'quantity' => 1]);
        // Never raised quietly: the cart says what is missing and the customer decides.
        $this->postJson('/api/v1/getCart')->assertJsonPath('items.0.quantity', 1)->assertJsonPath('items.0.minimum_order_quantity', 10);
        $this->assertSame(1, (int) DB::table('cart_items')->value('quantity'));

        DB::table('products')->where('id', $this->productId)->update(['stock_quantity' => 5]);
        $this->postJson('/api/v1/addCartItem', $add)->assertStatus(422);
    }

    public function test_paypal_can_be_paid_in_a_window_on_the_site_or_in_the_app(): void
    {
        $order = $this->payPalCheckout('COMPLETED', '8.00');
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertJsonPath('paypal_client_id', 'i')->assertDontSee('client_secret');
        $this->postJson("/api/v1/orders/{$order->id}/pay", ['payment_method' => 'paypal', 'from_app' => true])->assertJsonPath('payment.paypal_order_id', 'PP1');
        Http::assertSent(fn ($r) => str_ends_with($r['payment_source']['paypal']['experience_context']['return_url'] ?? '', '/api/v1/paypal/return?app=1'));
        $this->get('/api/v1/app/payment-done')->assertOk()->assertSee('alladin://payment-done', false);

        Sanctum::actingAs($this->user('customer', 'other@example.com'));
        $this->postJson("/api/v1/orders/{$order->id}/paypal/capture")->assertNotFound();
        $this->assertSame('pending', $order->fresh()->payment_status);

        Sanctum::actingAs($this->buyer);
        $this->postJson("/api/v1/orders/{$order->id}/paypal/capture")->assertOk()->assertJsonPath('payment_status', 'paid');
        $this->postJson("/api/v1/orders/{$order->id}/paypal/capture")->assertJsonPath('payment_status', 'paid');
        $this->assertSame(48, (int) DB::table('products')->value('stock_quantity'));
        $this->assertStringEndsWith('/api/v1/app/payment-done', $this->get('/api/v1/paypal/return?app=1&token=PP1')->headers->get('Location'));
    }
}
