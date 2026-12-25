<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ClaimGuestOrdersTest extends TestCase
{
    use RefreshDatabase;

    public function test_typing_someone_elses_contact_details_does_not_reveal_their_orders(): void
    {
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

        $orderId = DB::table('orders')->insertGetId([
            'order_number' => 'ALL-GUEST001',
            'user_id' => null,
            'customer_name' => 'Buyer',
            'customer_phone' => '712345678',
            'customer_email' => 'buyer@example.com',
            'shipping_address_line1' => 'Plot 1',
            'shipping_city' => 'Dar',
            'shipping_country' => 'Tanzania',
            'payment_method' => 'cash_on_delivery',
            'payment_status' => 'pending',
            'order_status' => 'awaiting_fulfillment',
            'subtotal_tzs' => 10000,
            'shipping_fee_tzs' => 0,
            'discount_tzs' => 0,
            'total_tzs' => 10000,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($user);

        $response = $this->getJson('/api/v1/customer/getMyOrders');
        $response->assertOk();
        $response->assertJsonCount(0, 'orders.data');

        $this->assertDatabaseHas('orders', [
            'id' => $orderId,
            'user_id' => null,
        ]);
    }
}
