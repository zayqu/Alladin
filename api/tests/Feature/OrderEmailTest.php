<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Mail\ReviewMail;
use App\Models\Order;
use App\Models\OrderEmail;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderActivityService;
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

    public function test_every_customer_is_asked_once_for_a_review_when_nothing_is_wrong(): void
    {
        $this->seed([RoleSeeder::class]);
        Mail::fake();
        $order = $this->paidOrder();
        $order->update(['user_id' => User::factory()->create()->id, 'order_status' => 'delivered']);
        OrderActivityService::log($order, 'order_status', 'shipped', 'delivered');
        OrderActivityService::log($order, 'order_status', 'shipped', 'delivered');
        $this->visit();
        Mail::assertNotSent(ReviewMail::class);

        $this->travel(4)->days();
        $this->visit();
        $this->travel(1)->days();
        $this->visit();
        Mail::assertSent(ReviewMail::class, 1);
        (new ReviewMail($order))->assertSeeInHtml('/products/chair?review=1')->assertSeeInHtml('Report a problem')->assertDontSeeInHtml('Google');
        $this->assertDatabaseHas('customer_notices', ['order_id' => $order->id, 'title' => 'How was your order?']);

        // With a problem reported, or on its way to an own agent, it is not the moment.
        DB::table('order_returns')->insert(['order_id' => $order->id, 'reason' => 'Broken', 'status' => 'pending', 'created_at' => now()]);
        $this->assertFalse(OrderMailer::mayAskReview($order->fresh()));
        OrderEmail::query()->delete();
        $order->update(['shipping_by' => 'own_agent']);
        OrderMailer::planReview($order);
        $this->assertEqualsWithDelta(33, now()->diffInDays(OrderEmail::sole()->next_try_at), 0.1);
    }

    public function test_after_a_quiet_time_staff_sees_late_emails_and_sends_them(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        Mail::fake();
        $order = $this->paidOrder();
        Mail::fake();
        OrderEmail::query()->delete();
        foreach (range(1, 12) as $ref) {
            OrderEmail::create(['order_id' => $order->id, 'kind' => 'receipt', 'ref' => $ref, 'status' => 'waiting', 'next_try_at' => now()->subHours($ref)]);
        }
        // The invoice of a paid order is no longer true, and one that is not due yet stays.
        OrderEmail::where('ref', 12)->update(['kind' => 'invoice']);
        OrderEmail::where('ref', 1)->update(['next_try_at' => now()->addHour()]);

        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $late = collect($this->getJson('/api/v1/admin/getDashboardStats')->json('queue'))->firstWhere('code', 'late_emails');
        $this->assertSame(11, $late['waiting']);
        $this->postJson('/api/v1/admin/sendLateEmails')->assertOk()->assertJsonPath('left', 1);
        $this->postJson('/api/v1/admin/sendLateEmails')->assertOk()->assertJsonPath('left', 0);
        $this->postJson('/api/v1/admin/sendLateEmails')->assertOk();
        Mail::assertSent(OrderConfirmationMail::class, 10);
        $this->assertSame(['invoice' => 'skipped', 'receipt' => 'waiting'], OrderEmail::whereIn('ref', [1, 12])->pluck('status', 'kind')->sortKeys()->all());

        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/v1/admin/sendLateEmails')->assertForbidden();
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
