<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminGatewayTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
    }

    public function test_connected_gateways_are_listed_and_pesapal_is_gone(): void
    {
        $this->getJson('/api/v1/admin/getGateways')
            ->assertOk()
            ->assertJsonPath('gateways.*.provider_code', ['azampay', 'paypal', 'manual_transfer'])
            ->assertDontSee('pesapal', false);
        $this->getJson('/api/v1/pesapal/callback')->assertNotFound();
    }

    public function test_removed_gateway_can_be_added_again_but_not_duplicated(): void
    {
        $id = $this->getJson('/api/v1/admin/getGateways')->json('gateways.0.id');
        $payload = ['provider_code' => 'azampay', 'display_name' => 'AzamPay again'];

        $this->postJson('/api/v1/admin/addGateway', $payload)->assertStatus(422);
        $this->deleteJson("/api/v1/admin/deleteGateway/{$id}")->assertOk();
        $this->postJson('/api/v1/admin/addGateway', $payload)->assertCreated();
        $this->getJson('/api/v1/admin/getGateways')
            ->assertJsonCount(3, 'gateways')
            ->assertJsonFragment(['display_name' => 'AzamPay again']);
    }

    public function test_admin_switch_controls_checkout_methods(): void
    {
        Config::set('services.paypal', ['environment' => 'sandbox', 'client_id' => 'k', 'client_secret' => 's']);
        $id = DB::table('payment_gateways')->where('provider_code', 'paypal')->value('id');
        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['is_active' => true])->assertOk();

        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertOk()->assertJsonPath('payment_methods.0.value', 'paypal');

        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['is_active' => false])->assertOk();
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertJsonCount(0, 'payment_methods');
        $this->postJson('/api/v1/checkout', [
            'customer_name' => 'Buyer', 'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 12', 'shipping_city' => 'London', 'shipping_country' => 'United Kingdom',
            'payment_method' => 'paypal',
        ])->assertStatus(422)->assertJsonPath('code', 'payment_method_unavailable');
        $this->assertSame(0, DB::table('orders')->count());

        $this->putJson("/api/v1/admin/updateGateway/{$id}", ['is_active' => true])->assertOk();
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertJsonCount(1, 'payment_methods');
    }

    public function test_gateway_without_keys_is_not_offered(): void
    {
        Config::set('services.paypal.client_id', null);
        DB::table('payment_gateways')->where('provider_code', 'paypal')->update(['is_active' => true]);
        $this->getJson('/api/v1/getPaymentMethodsPublic')->assertJsonCount(0, 'payment_methods');
    }

    public function test_two_items_may_share_a_name(): void
    {
        foreach (['Category' => 'categories', 'Brand' => 'brands'] as $item => $table) {
            foreach ([1, 2] as $i) {
                $this->postJson("/api/v1/admin/add{$item}", ['name' => 'Gold Chairs'])->assertCreated();
            }
            $this->assertSame(['gold-chairs', 'gold-chairs-2'], DB::table($table)->where('name', 'Gold Chairs')->orderBy('id')->pluck('slug')->all());
        }
        $new = ['category_id' => DB::table('categories')->value('id'), 'name' => 'Ring Chair', 'price' => 1, 'currency_code' => 'TZS'];
        $first = $this->postJson('/api/v1/admin/addProduct', $new)->assertCreated()->json('product.id');
        $second = $this->postJson('/api/v1/admin/addProduct', ['name' => 'Ring Chair (F005)'] + $new)->assertCreated()->json('product.id');

        foreach ([1, 2] as $save) {
            $this->putJson("/api/v1/admin/updateProduct/{$second}", ['name' => 'Ring Chair'])->assertOk();
            $this->assertSame('ring-chair-2', DB::table('products')->where('id', $second)->value('slug'));
        }
        $this->putJson("/api/v1/admin/updateProduct/{$first}", ['name' => 'Ring Chair', 'price' => 2])->assertOk();
        $this->assertSame('ring-chair', DB::table('products')->where('id', $first)->value('slug'));
    }

    public function test_unconnected_gateway_cannot_be_switched_on(): void
    {
        $this->postJson('/api/v1/admin/addGateway', ['provider_code' => 'selcom', 'display_name' => 'Selcom', 'is_active' => true])->assertCreated();
        $selcom = collect($this->getJson('/api/v1/admin/getGateways')->json('gateways'))->firstWhere('provider_code', 'selcom');
        $this->assertFalse($selcom['is_active']);
        $this->putJson("/api/v1/admin/updateGateway/{$selcom['id']}", ['is_active' => true])->assertStatus(422);
    }

    public function test_seeded_admin_does_not_use_a_known_password_and_is_never_reset(): void
    {
        $admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        $this->assertFalse(Hash::check('password', $admin->password));
        $this->seed(AdminUserSeeder::class);
        $this->assertSame($admin->password, $admin->fresh()->password);
    }
}
