<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DeleteAccountTest extends TestCase
{
    use RefreshDatabase;

    private function seedCustomer(string $email = 'buyer@example.com', string $phone = '712345678'): User
    {
        $customerRoleId = DB::table('roles')->insertGetId([
            'name' => 'customer',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return User::create([
            'name' => 'Buyer',
            'email' => $email,
            'password' => 'secret123',
            'role_id' => $customerRoleId,
            'country_code' => '+255',
            'phone' => $phone,
        ]);
    }

    public function test_customer_can_permanently_delete_account(): void
    {
        $user = $this->seedCustomer();
        $token = $user->createToken('alladin-customer');
        Sanctum::actingAs($user);

        DB::table('orders')->insert([
            'order_number' => 'ALL-DEL-1',
            'user_id' => $user->id,
            'customer_name' => 'Buyer',
            'customer_phone' => '712345678',
            'customer_email' => 'buyer@example.com',
            'shipping_address_line1' => 'Plot 12',
            'shipping_city' => 'Dar es Salaam',
            'payment_method' => 'paypal',
            'subtotal_tzs' => 1000,
            'total_tzs' => 1000,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // A phone that still belongs to nobody must not get news about the old orders.
        DB::table('push_devices')->insert(['user_id' => $user->id, 'token' => 'ExponentPushToken[old]', 'platform' => 'android', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('customer_notices')->insert(['user_id' => $user->id, 'kind' => 'order', 'event' => 'e1', 'title' => 'Order delivered', 'created_at' => now(), 'updated_at' => now()]);

        $response = $this->postJson('/api/v1/customer/deleteAccount', [
            'password' => 'secret123',
        ]);

        $response->assertOk();
        $response->assertJsonPath('message', 'Your account has been permanently deleted.');

        $this->assertSoftDeleted('users', ['id' => $user->id]);
        $this->assertDatabaseCount('push_devices', 0);
        $this->assertDatabaseCount('customer_notices', 0);
        $fresh = User::withTrashed()->find($user->id);
        $this->assertSame('Deleted account', $fresh->name);
        $this->assertSame('deleted-'.$user->id.'@users.invalid', $fresh->email);
        $this->assertNull($fresh->phone);
        $this->assertFalse(Hash::check('secret123', $fresh->password));
        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $token->accessToken->id]);

        $this->assertDatabaseHas('orders', [
            'user_id' => $user->id,
            'customer_name' => 'Deleted account',
            'customer_email' => null,
            'customer_phone' => 'removed',
            'shipping_address_line1' => 'Plot 12',
        ]);

        $this->postJson('/api/v1/signinCustomer', [
            'country_code' => '+255',
            'phone' => '712345678',
            'password' => 'secret123',
        ])->assertNotFound();

        $this->postJson('/api/v1/signupCustomer', [
            'name' => 'Buyer Again',
            'email' => 'buyer@example.com',
            'password' => 'secret123',
            'country_code' => '+255',
            'phone' => '712345678',
        ])->assertCreated();
    }

    public function test_delete_account_rejects_wrong_password(): void
    {
        $user = $this->seedCustomer();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/customer/deleteAccount', [
            'password' => 'wrong-password',
        ])->assertStatus(422);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'email' => 'buyer@example.com',
            'deleted_at' => null,
        ]);
    }
}
