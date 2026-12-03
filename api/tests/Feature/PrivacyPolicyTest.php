<?php

namespace Tests\Feature;

use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PrivacyPolicyTest extends TestCase
{
    use RefreshDatabase;

    private int $customerRoleId;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customerRoleId = DB::table('roles')->insertGetId([
            'name' => 'customer',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function publishPolicy(string $content = 'We respect your privacy.', int $version = 1): void
    {
        $settings = StoreSetting::current();
        $settings->forceFill([
            'privacy_policy' => $content,
            'privacy_policy_version' => $version,
            'privacy_policy_updated_at' => now(),
        ])->save();
    }

    private function fakePesapalCheckout(): void
    {
        Config::set('services.pesapal.consumer_key', 'test-key');
        Config::set('services.pesapal.consumer_secret', 'test-secret');
        Config::set('services.pesapal.base_url', 'https://pay.pesapal.com/v3');
        Config::set('services.pesapal.ipn_id', '11111111-2222-3333-4444-555555555555');

        Http::fake([
            'https://pay.pesapal.com/v3/api/Auth/RequestToken' => Http::response(['token' => 'fake-token']),
            'https://pay.pesapal.com/v3/api/Transactions/SubmitOrderRequest' => Http::response([
                'order_tracking_id' => 'track-policy',
                'merchant_reference' => 'ALL-POLICY',
                'redirect_url' => 'https://pay.pesapal.com/iframe/policy',
                'status' => '200',
            ]),
        ]);
    }

    private function makeCustomer(array $overrides = []): User
    {
        return User::create(array_merge([
            'name' => 'Buyer',
            'email' => 'buyer@example.com',
            'password' => Hash::make('secret123'),
            'role_id' => $this->customerRoleId,
            'country_code' => '+255',
            'phone' => '712345678',
        ], $overrides));
    }

    private function seedProduct(): int
    {
        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Accessories',
            'slug' => 'accessories',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return DB::table('products')->insertGetId([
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
    }

    public function test_public_endpoint_returns_policy_and_version(): void
    {
        $this->publishPolicy('Policy text here', 3);

        $response = $this->getJson('/api/v1/getPrivacyPolicyPublic');

        $response->assertOk();
        $response->assertJsonPath('policy.content', 'Policy text here');
        $response->assertJsonPath('policy.version', 3);
    }

    public function test_signup_requires_acceptance_when_policy_published(): void
    {
        $this->publishPolicy();

        $payload = [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com',
            'password' => 'secret12',
            'country_code' => '+255',
            'phone' => '712000111',
        ];

        $this->postJson('/api/v1/signupCustomer', $payload)
            ->assertStatus(422)
            ->assertJsonPath('code', 'privacy_policy_required');

        $this->postJson('/api/v1/signupCustomer', $payload + ['privacy_policy_accepted' => true])
            ->assertCreated();

        $this->assertDatabaseHas('users', [
            'email' => 'jane@example.com',
            'privacy_policy_accepted_version' => 1,
        ]);
    }

    public function test_signup_works_without_acceptance_when_no_policy_published(): void
    {
        $this->postJson('/api/v1/signupCustomer', [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com',
            'password' => 'secret12',
            'country_code' => '+255',
            'phone' => '712000111',
        ])->assertCreated();
    }

    public function test_checkout_blocked_until_policy_accepted(): void
    {
        $this->fakePesapalCheckout();
        $this->publishPolicy();
        $productId = $this->seedProduct();
        $user = $this->makeCustomer();
        $token = $user->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/addCartItem', ['product_id' => $productId, 'quantity' => 1])
            ->assertOk();

        $checkoutPayload = [
            'customer_name' => 'Buyer',
            'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 12',
            'shipping_city' => 'Dar es Salaam',
            'payment_method' => 'pesapal',
        ];

        // Not accepted → blocked.
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/checkout', $checkoutPayload)
            ->assertStatus(422)
            ->assertJsonPath('code', 'privacy_policy_required');

        // Accepting inline at checkout succeeds and records acceptance.
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/checkout', $checkoutPayload + ['privacy_policy_accepted' => true])
            ->assertStatus(201);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'privacy_policy_accepted_version' => 1,
        ]);
    }

    public function test_checkout_requires_sign_in(): void
    {
        $this->publishPolicy();
        $productId = $this->seedProduct();

        $cart = $this->postJson('/api/v1/getCart', ['currency_id' => null]);
        $cart->assertOk();
        $guestToken = $cart->json('guest_token') ?? $cart->json('cart.guest_token');
        $this->assertNotNull($guestToken);

        $this->withHeader('X-Guest-Token', $guestToken)
            ->postJson('/api/v1/addCartItem', ['product_id' => $productId, 'quantity' => 1])
            ->assertOk();

        $payload = [
            'customer_name' => 'Guest Buyer',
            'customer_phone' => '713000222',
            'shipping_address_line1' => 'Plot 5',
            'shipping_city' => 'Dar es Salaam',
            'payment_method' => 'pesapal',
            'privacy_policy_accepted' => true,
        ];

        $this->withHeader('X-Guest-Token', $guestToken)
            ->postJson('/api/v1/checkout', $payload)
            ->assertStatus(401);
    }

    public function test_updated_policy_requires_reacceptance_and_accept_endpoint_records_it(): void
    {
        $this->fakePesapalCheckout();
        $this->publishPolicy('v1 text', 1);
        $user = $this->makeCustomer(['privacy_policy_accepted_version' => 1, 'privacy_policy_accepted_at' => now()]);
        $token = $user->createToken('test')->plainTextToken;

        // Admin publishes a new version → user is stale.
        $this->publishPolicy('v2 text', 2);

        $productId = $this->seedProduct();
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/addCartItem', ['product_id' => $productId, 'quantity' => 1])
            ->assertOk();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/checkout', [
                'customer_name' => 'Buyer',
                'customer_phone' => '712345678',
                'shipping_address_line1' => 'Plot 12',
                'shipping_city' => 'Dar es Salaam',
                'payment_method' => 'pesapal',
            ])
            ->assertStatus(422)
            ->assertJsonPath('code', 'privacy_policy_required');

        // Accept via the dedicated endpoint (used by the in-app popup).
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/customer/acceptPrivacyPolicy')
            ->assertOk()
            ->assertJsonPath('user.privacy_policy_accepted_version', 2);

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/checkout', [
                'customer_name' => 'Buyer',
                'customer_phone' => '712345678',
                'shipping_address_line1' => 'Plot 12',
                'shipping_city' => 'Dar es Salaam',
                'payment_method' => 'pesapal',
            ])
            ->assertStatus(201);
    }
}
