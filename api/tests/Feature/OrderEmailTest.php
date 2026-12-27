<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Models\Order;
use App\Models\OrderEmail;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderMailer;
use App\Services\OrderPaymentFulfillmentService;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderEmailTest extends TestCase
{
    use RefreshDatabase;

    private function paidOrder(): Order
    {
        $this->withoutDefer();
        DB::table('categories')->insert(['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        $chair = Product::create(['category_id' => 1, 'name' => 'Chair', 'slug' => 'chair', 'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => 10, 'status' => 'active']);
        $order = Order::create([
            'order_number' => 'ALL-MAIL2', 'customer_name' => 'Buyer', 'customer_email' => 'buyer@shop.test', 'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 1', 'shipping_city' => 'Dar es Salaam', 'payment_method' => 'manual_transfer', 'payment_status' => 'pending',
            'order_status' => 'pending_payment', 'subtotal_tzs' => 2000, 'total_tzs' => 2000,
        ]);
        $order->items()->create(['product_id' => $chair->id, 'product_name' => 'Chair', 'sku' => '', 'quantity' => 2, 'unit_price_tzs' => 1000, 'line_total_tzs' => 2000]);
        app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order);

        return $order;
    }

    private function visit(): void
    {
        Cache::forget('order-emails-checked');
        app(OrderMailer::class)->retryIfDue();
    }

    public function test_a_receipt_that_failed_is_sent_later_once_without_paying_again(): void
    {
        Mail::shouldReceive('getDefaultDriver')->andReturn('array');
        Mail::shouldReceive('mailer')->once()->andThrow(new \RuntimeException('mail down'));
        $order = $this->paidOrder();
        $this->assertSame(['paid', 8], [$order->fresh()->payment_status, (int) Product::first()->stock_quantity]);
        $this->assertSame('waiting', OrderEmail::sole()->status);

        Mail::fake();
        $this->visit();
        Mail::assertNothingSent();
        $this->travel(6)->minutes();
        $this->visit();
        $this->travel(1)->days();
        $this->visit();
        Mail::assertSent(OrderConfirmationMail::class, 1);
        $this->assertSame(['sent', 'buyer@shop.test', 8], [OrderEmail::sole()->status, OrderEmail::sole()->sent_to, (int) Product::first()->stock_quantity]);
    }

    public function test_after_five_tries_the_admin_sees_it_and_can_send_it(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        Mail::shouldReceive('getDefaultDriver')->andReturn('array');
        Mail::shouldReceive('mailer')->times(5)->andThrow(new \RuntimeException('mail down'));
        $order = $this->paidOrder();
        foreach (range(1, 6) as $day) {
            $this->travel(1)->days();
            $this->visit();
        }
        $this->assertSame(['failed', 5], [OrderEmail::sole()->status, OrderEmail::sole()->attempts]);

        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $this->assertContains('failed_emails', array_column($this->getJson('/api/v1/admin/getDashboardStats')->json('queue'), 'code'));
        $this->assertSame([$order->id], $this->getJson('/api/v1/admin/getOrders?needs=email')->json('orders.data.*.id'));
        Mail::fake();
        $this->postJson("/api/v1/admin/sendOrderEmail/{$order->id}", ['kind' => 'receipt'])->assertOk();
        Mail::assertSent(OrderConfirmationMail::class, 1);
        $this->assertSame('sent', $this->getJson("/api/v1/admin/getOrder/{$order->id}")->json('emails.0.status'));

        // The invoice of a paid order would ask for money twice.
        $this->postJson("/api/v1/admin/sendOrderEmail/{$order->id}", ['kind' => 'invoice'])->assertOk();
        $this->assertSame('skipped', OrderEmail::where('kind', 'invoice')->value('status'));
        Mail::assertSent(OrderConfirmationMail::class, 1);
    }
}
