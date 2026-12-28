<?php

namespace Tests\Feature;

use App\Models\Currency;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\AdminPermissionService;
use App\Support\MoneyConverter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role, string $name): User
    {
        $roleId = DB::table('roles')->where('name', $role)->value('id') ?? DB::table('roles')->insertGetId(['name' => $role]);

        return User::create(['name' => $name, 'email' => "{$name}@example.com", 'password' => 'secret123', 'role_id' => $roleId, 'country_code' => '+255', 'phone' => (string) crc32($name)]);
    }

    public function test_a_customer_cannot_reach_another_customers_order_by_number(): void
    {
        $owner = $this->user('customer', 'owner');
        $order = DB::table('orders')->insertGetId([
            'order_number' => 'A1', 'user_id' => $owner->id, 'customer_name' => 'O', 'customer_phone' => '712345678', 'customer_email' => 'owner@example.com', 'shipping_address_line1' => 'x', 'shipping_city' => 'y',
            'payment_method' => 'paypal', 'payment_status' => 'pending', 'order_status' => 'pending_payment', 'subtotal_tzs' => 10, 'total_tzs' => 10, 'created_at' => now(),
        ]);
        $known = ['guest_email' => 'owner@example.com', 'guest_phone' => '712345678', 'payment_method' => 'paypal'];

        $this->getJson("/api/v1/customer/getMyOrder/{$order}")->assertUnauthorized();

        Sanctum::actingAs($this->user('customer', 'stranger'));
        $this->getJson("/api/v1/customer/getMyOrder/{$order}")->assertNotFound();
        $this->postJson("/api/v1/orders/{$order}/pay", $known)->assertNotFound();
        $this->postJson("/api/v1/orders/{$order}/paypal/capture")->assertNotFound();
        $this->getJson('/api/v1/customer/getMyOrders')->assertJsonCount(0, 'orders.data');
        $this->getJson("/api/v1/admin/getOrder/{$order}")->assertForbidden();
    }

    public function test_password_guessing_is_stopped_and_the_password_hash_is_never_sent(): void
    {
        $user = $this->user('customer', 'buyer');
        Sanctum::actingAs($user);
        $this->getJson('/api/v1/me')->assertOk()->assertJsonMissingPath('user.password')->assertJsonMissingPath('user.remember_token');

        $try = ['country_code' => '+255', 'phone' => '0'.$user->phone, 'password' => 'wrong'];
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/v1/signinCustomer', $try)->assertUnauthorized();
        }
        $this->postJson('/api/v1/signinCustomer', $try)->assertStatus(429)->assertJsonPath('error', 'Too many attempts. Please wait a few minutes and try again.');
    }

    public function test_changing_the_password_signs_out_other_devices(): void
    {
        $user = $this->user('customer', 'buyer');
        $here = $user->createToken('a')->plainTextToken;
        $user->createToken('b');

        $this->withToken($here)->putJson('/api/v1/customer/changePassword', ['current_password' => 'secret123', 'new_password' => 'better-one', 'new_password_confirmation' => 'better-one'])->assertOk();
        $this->assertSame(['a'], $user->tokens()->pluck('name')->all());
    }

    public function test_staff_cannot_make_themselves_administrator(): void
    {
        $admin = $this->user('admin', 'boss');
        $manager = $this->user('manager', 'manager');
        $this->mock(AdminPermissionService::class, fn ($m) => $m->shouldReceive('userCan')->andReturnTrue());
        Sanctum::actingAs($manager);

        $this->putJson("/api/v1/admin/updateAdminUser/{$manager->id}", ['role' => 'admin'])->assertForbidden();
        $this->putJson("/api/v1/admin/updateAdminUser/{$admin->id}", ['password' => 'taken-over'])->assertForbidden();
        $this->deleteJson("/api/v1/admin/deleteAdminUser/{$admin->id}")->assertForbidden();
        $this->postJson('/api/v1/admin/addAdminUser', ['name' => 'x', 'email' => 'x@example.com', 'password' => 'secret1234', 'role' => 'admin'])->assertForbidden();
        $this->putJson("/api/v1/admin/updateUserRights/{$manager->id}", ['rights' => []])->assertForbidden();
        $this->assertSame('manager', DB::table('roles')->where('id', $manager->fresh()->role_id)->value('name'));
    }

    public function test_shilling_cart_price_does_not_move_with_the_daily_rate(): void
    {
        $tzs = Currency::updateOrCreate(['code' => 'TZS'], ['name' => 'TZS', 'symbol' => 'TZS', 'rate_to_tzs' => 1])->id;
        $usd = Currency::updateOrCreate(['code' => 'USD'], ['name' => 'USD', 'symbol' => '$', 'rate_to_tzs' => 2600]);
        $category = DB::table('categories')->insertGetId(['name' => 'C', 'slug' => 'c', 'sort_order' => 0, 'is_active' => true]);
        $product = DB::table('products')->insertGetId(['category_id' => $category, 'name' => 'Chair', 'slug' => 'chair', 'price' => 10, 'currency_code' => 'USD', 'stock_quantity' => 5, 'status' => 'active', 'sort_order' => 0]);
        Sanctum::actingAs($this->user('customer', 'buyer'));
        $cart = fn (int $currency) => (float) $this->postJson('/api/v1/getCart', ['currency_id' => $currency])->json('items.0.price_tzs');
        $rate = function (int $value) use ($usd) {
            $usd->update(['rate_to_tzs' => $value]);
            MoneyConverter::clearCache();
        };
        MoneyConverter::clearCache();

        $this->postJson('/api/v1/addCartItem', ['product_id' => $product, 'quantity' => 1, 'currency_id' => $tzs])->assertJsonPath('items.0.price_tzs', 26000);
        $rate(2800);
        $this->assertSame(26000.0, $cart($tzs));
        $this->assertSame(26000.0, $cart($usd->id), 'the currency on screen does not change what is paid');

        DB::table('products')->where('id', $product)->update(['price' => 11]);
        $this->assertSame(30800.0, $cart($tzs), 'a price changed by the store applies at once');

        $rate(3000);
        $this->travel(8)->days();
        $this->assertSame(33000.0, $cart($tzs), 'the promise ends after the days set in the admin');

        StoreSetting::current()->update(['price_lock_days' => 0]);
        $rate(3100);
        $this->assertSame(34100.0, $cart($tzs));
    }
}
