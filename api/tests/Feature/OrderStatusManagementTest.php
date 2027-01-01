<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderStatusManagementTest extends TestCase
{
    use RefreshDatabase;

    private function seedStaff(): User
    {
        $roleId = DB::table('roles')->insertGetId([
            'name' => 'admin',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $user = User::create([
            'name' => 'Staff',
            'email' => 'staff@alladin.test',
            'password' => Hash::make('secret123'),
            'role_id' => $roleId,
        ]);

        $this->seed(AdminPermissionSeeder::class);
        app(AdminPermissionService::class)->grantAllRights($user->id);

        return $user;
    }

    private function seedOrder(): Order
    {
        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'Accessories',
            'slug' => 'accessories',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $locationId = DB::table('shipping_locations')->insertGetId([
            'name' => 'Guangzhou warehouse',
            'sort_order' => 0,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return Order::create([
            'order_number' => 'ALL-TEST001',
            'customer_name' => 'Buyer',
            'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 1',
            'shipping_city' => 'Dar es Salaam',
            'payment_method' => 'manual_transfer',
            'payment_status' => 'pending',
            'order_status' => 'pending_payment',
            'current_shipping_location_id' => null,
            'subtotal_tzs' => 10000,
            'shipping_fee_tzs' => 0,
            'total_tzs' => 10000,
        ]);
    }

    public function test_admin_payment_status_change_is_logged_and_visible_to_customer(): void
    {
        $staff = $this->seedStaff();
        $order = $this->seedOrder();
        Sanctum::actingAs($staff);

        $this->putJson("/api/v1/admin/updateOrderPaymentStatus/{$order->id}", [
            'payment_status' => 'paid',
        ] + $this->bankMoney(10000))->assertOk();

        $this->assertDatabaseHas('order_activity_logs', [
            'order_id' => $order->id,
            'activity_type' => 'payment_status',
            'old_value' => 'pending',
            'new_value' => 'paid',
            'changed_by_user_id' => $staff->id,
        ]);

        $order->refresh();
        $this->assertSame('paid', $order->payment_status);
        $this->assertSame('awaiting_fulfillment', $order->order_status);
    }

    public function test_admin_order_status_change_is_logged(): void
    {
        $staff = $this->seedStaff();
        $order = $this->seedOrder();
        $order->update(['order_status' => 'awaiting_fulfillment', 'payment_status' => 'paid', 'shipping_by' => 'own_agent']);
        Sanctum::actingAs($staff);

        $this->putJson("/api/v1/admin/updateOrderStatus/{$order->id}", [
            'order_status' => 'shipped',
        ])->assertOk();

        $this->assertDatabaseHas('order_activity_logs', [
            'order_id' => $order->id,
            'activity_type' => 'order_status',
            'old_value' => 'awaiting_fulfillment',
            'new_value' => 'shipped',
            'changed_by_user_id' => $staff->id,
        ]);
    }
}
