<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardQueueTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_dashboard_lists_what_is_waiting_for_the_team(): void
    {
        $role = DB::table('roles')->insertGetId(['name' => 'admin']);
        $admin = User::create(['name' => 'A', 'email' => 'a@shop.test', 'password' => 'secret123', 'role_id' => $role]);
        $this->seed(AdminPermissionSeeder::class);
        app(AdminPermissionService::class)->grantAllRights($admin->id);
        Sanctum::actingAs($admin);

        $this->getJson('/api/v1/admin/getDashboardStats')->assertOk()->assertJsonPath('queue.*.code', ['backup']);

        $order = fn (string $number, string $status, string $payment, string $created) => DB::table('orders')->insert([
            'order_number' => $number, 'customer_name' => 'C', 'customer_phone' => '1', 'shipping_address_line1' => 'x', 'shipping_city' => 'y',
            'payment_method' => 'manual_transfer', 'payment_status' => $payment, 'order_status' => $status, 'subtotal_tzs' => 1, 'total_tzs' => 1, 'created_at' => $created,
        ]);
        $order('A1', 'pending_payment', 'pending', '2026-12-02 10:00:00');
        $order('A2', 'pending_payment', 'pending', '2026-12-01 10:00:00');
        $order('A3', 'awaiting_fulfillment', 'paid', '2026-12-03 10:00:00');
        $order('A4', 'cancelled', 'pending', '2026-11-01 10:00:00');

        $queue = $this->getJson('/api/v1/admin/getDashboardStats')->assertOk()->json('queue');
        $this->assertSame([['backup', 1, null], ['transfers', 2, '2026-12-01 10:00:00'], ['prepare', 1, '2026-12-03 10:00:00']], array_map(fn ($q) => array_values($q), $queue));
    }
}
