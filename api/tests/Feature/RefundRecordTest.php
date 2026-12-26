<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RefundRecordTest extends TestCase
{
    use RefreshDatabase;

    private function order(string $payment, string $status): Order
    {
        $order = Order::create([
            'order_number' => 'R'.uniqid(), 'customer_name' => 'B', 'customer_phone' => '1', 'shipping_address_line1' => 'x', 'shipping_city' => 'y',
            'payment_method' => 'paypal', 'payment_status' => $payment, 'order_status' => $status, 'subtotal_tzs' => 5000, 'total_tzs' => 5000,
        ]);
        DB::table('payments')->insert(['order_id' => $order->id, 'provider' => 'paypal', 'amount_tzs' => 5000, 'status' => $payment === 'paid' ? 'completed' : $payment, 'created_at' => now(), 'updated_at' => now()]);

        return $order;
    }

    protected function setUp(): void
    {
        parent::setUp();
        $role = DB::table('roles')->insertGetId(['name' => 'admin']);
        $staff = User::create(['name' => 'S', 'email' => 's@shop.test', 'password' => 'secret123', 'role_id' => $role]);
        $this->seed(AdminPermissionSeeder::class);
        app(AdminPermissionService::class)->grantAllRights($staff->id);
        Sanctum::actingAs($staff);
    }

    public function test_a_refund_needs_a_paid_order_and_the_reference_of_the_real_transfer(): void
    {
        $order = $this->order('paid', 'awaiting_fulfillment');
        $url = "/api/v1/admin/updateOrderPaymentStatus/{$order->id}";

        $this->putJson($url, ['payment_status' => 'refunded'])->assertUnprocessable();
        $this->putJson("/api/v1/admin/updateOrderStatus/{$order->id}", ['order_status' => 'refunded']);
        $this->assertSame(['paid', 'awaiting_fulfillment'], [$order->fresh()->payment_status, $order->fresh()->order_status]);

        $this->putJson($url, ['payment_status' => 'refunded', 'refund_reference' => 'PP-REF-1'])->assertOk();
        $this->assertSame(['refunded', 'refunded'], [$order->fresh()->payment_status, $order->fresh()->order_status]);
        $this->assertDatabaseHas('order_activity_logs', ['order_id' => $order->id, 'activity_type' => 'refund_reference', 'note' => 'PP-REF-1', 'show_to_customer' => false]);

        $this->putJson($url, ['payment_status' => 'refunded', 'refund_reference' => 'PP-REF-2'])->assertUnprocessable();
        $this->putJson($url, ['payment_status' => 'paid'])->assertUnprocessable();
        $this->assertSame(1, DB::table('order_activity_logs')->where('activity_type', 'refund_reference')->count());

        $unpaid = $this->order('pending', 'pending_payment');
        $payment = DB::table('payments')->where('order_id', $unpaid->id)->value('id');
        $this->postJson("/api/v1/admin/refundPayment/{$payment}", ['refund_reference' => 'PP-REF-3'])->assertUnprocessable();
        $this->assertSame('pending', $unpaid->fresh()->payment_status);
    }

    public function test_an_old_refund_label_without_proof_can_be_corrected_or_proven(): void
    {
        $wrong = $this->order('refunded', 'refunded');
        $this->putJson("/api/v1/admin/updateOrderPaymentStatus/{$wrong->id}", ['payment_status' => 'paid'])->assertOk();
        $this->assertSame(['paid', 'awaiting_fulfillment'], [$wrong->fresh()->payment_status, $wrong->fresh()->order_status]);
        $this->assertSame('completed', DB::table('payments')->where('order_id', $wrong->id)->value('status'));

        $real = $this->order('refunded', 'refunded');
        $payment = DB::table('payments')->where('order_id', $real->id)->value('id');
        $this->postJson("/api/v1/admin/refundPayment/{$payment}", ['refund_reference' => 'BANK-77'])->assertOk();
        $this->putJson("/api/v1/admin/updateOrderPaymentStatus/{$real->id}", ['payment_status' => 'paid'])->assertUnprocessable();
    }
}
