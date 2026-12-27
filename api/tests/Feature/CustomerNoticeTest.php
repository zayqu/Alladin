<?php

namespace Tests\Feature;

use App\Mail\MessageMail;
use App\Mail\OrderConfirmationMail;
use App\Mail\ShippingQuoteMail;
use App\Models\CustomerNotice;
use App\Models\Order;
use App\Models\PushDevice;
use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Factory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** The customer hears once about what others did, and sees what can still be done about it. */
class CustomerNoticeTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    private Order $order;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $this->withoutDefer();
        Mail::fake();
        Http::fake(['exp.host/*' => Http::response(['data' => [['status' => 'ok']]])]);
        $this->buyer = User::create(['name' => 'Amina', 'email' => 'buyer@shop.test', 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]);
        $this->order = Order::create([
            'order_number' => 'ALL-NEWS1', 'user_id' => $this->buyer->id, 'customer_name' => 'Amina', 'customer_email' => 'buyer@shop.test', 'customer_phone' => '712345678',
            'shipping_address_line1' => 'Plot 1', 'shipping_city' => 'Arusha', 'shipping_by' => 'alladin', 'payment_method' => 'manual_transfer', 'payment_status' => 'pending',
            'order_status' => 'pending_payment', 'subtotal_tzs' => 2000, 'total_tzs' => 2000,
        ]);
    }

    private function buyer(): self
    {
        Sanctum::actingAs($this->buyer->fresh());

        return $this;
    }

    private function staff(): self
    {
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());

        return $this;
    }

    private function notices(): array
    {
        return $this->buyer()->getJson('/api/v1/customer/getNotices')->assertOk()->json('notices');
    }

    private function paid(): void
    {
        $this->staff()->postJson('/api/v1/admin/updateOrderPaymentStatus/'.$this->order->id, ['payment_status' => 'paid']);
        if ($this->order->fresh()->payment_status !== 'paid') {
            $this->putJson('/api/v1/admin/updateOrderPaymentStatus/'.$this->order->id, ['payment_status' => 'paid'])->assertOk();
        }
    }

    public function test_an_order_tells_its_steps_once_and_reading_clears_the_number(): void
    {
        $this->paid();
        $this->staff()->putJson('/api/v1/admin/updateOrderStatus/'.$this->order->id, ['order_status' => 'processing'])->assertOk();
        $this->staff()->postJson('/api/v1/admin/sendShippingQuote/'.$this->order->id, ['amount_tzs' => 850000, 'days' => 7])->assertSuccessful();

        $rows = $this->notices();
        $this->assertSame(['Your shipping price is ready', 'Preparing your order', 'Payment received'], array_column($rows, 'title'));
        $this->assertStringStartsWith('Accept or refuse, until', $rows[0]['action']);
        $this->getJson('/api/v1/customer/getUnreadMessages')->assertJsonPath('notices', 3);
        $this->postJson('/api/v1/customer/readNotices', ['id' => $rows[0]['id']])->assertJsonPath('unread', 0);

        // The customer's own answer is no news, but the action follows it.
        $this->postJson('/api/v1/customer/answerShippingQuote/'.$this->order->id, ['quote_id' => DB::table('order_shipping_quotes')->value('id'), 'accept' => true])->assertOk();
        $rows = $this->notices();
        $this->assertCount(3, $rows);
        $this->assertSame(['Send the shipping money', false], [$rows[0]['action'], $rows[0]['new']]);
    }

    public function test_nobody_reads_the_news_of_others_or_of_themselves(): void
    {
        $this->buyer()->postJson('/api/v1/orders/'.$this->order->id.'/cancel')->assertOk();
        $this->assertSame([], $this->notices());
        $other = User::create(['name' => 'Other', 'email' => 'other@shop.test', 'password' => 'secret123', 'role_id' => $this->buyer->role_id]);
        CustomerNotice::create(['user_id' => $this->buyer->id, 'kind' => 'order', 'event' => 'x', 'order_id' => $this->order->id, 'title' => 'Hello']);
        Sanctum::actingAs($other);
        $this->getJson('/api/v1/customer/getNotices')->assertJsonCount(0, 'notices');
        $this->postJson('/api/v1/customer/readNotices', ['id' => 99])->assertOk();
        $this->assertCount(1, $this->notices());
    }

    public function test_unread_messages_show_until_they_are_opened(): void
    {
        $this->staff()->postJson('/api/v1/admin/sendMessage/order-'.$this->order->id, ['body' => 'Hello Amina', 'key' => 'k'])->assertCreated();
        $this->buyer()->getJson('/api/v1/customer/getNotices')->assertJsonPath('conversations.0.about', 'ALL-NEWS1')->assertJsonPath('conversations.0.target.id', (string) $this->order->id);
        $this->getJson('/api/v1/customer/getConversation/'.$this->order->id)->assertOk();
        $this->getJson('/api/v1/customer/getNotices')->assertJsonCount(0, 'conversations');
    }

    public function test_a_phone_gets_the_news_without_the_words_of_a_message_and_a_gone_phone_is_forgotten(): void
    {
        $token = 'ExponentPushToken[abc123]';
        $this->buyer()->postJson('/api/v1/customer/addPushDevice', ['token' => 'nonsense', 'platform' => 'android'])->assertStatus(422);
        $this->postJson('/api/v1/customer/addPushDevice', ['token' => $token, 'platform' => 'android'])->assertOk();
        $this->staff()->postJson('/api/v1/admin/sendMessage/order-'.$this->order->id, ['body' => 'Secret words', 'key' => 'k'])->assertCreated();
        Http::assertSent(fn ($request) => $request[0]['to'] === $token && ! str_contains($request->body(), 'Secret words') && $request[0]['data']['target']['type'] === 'messages');

        Http::swap(new Factory);
        Http::fake(['exp.host/*' => Http::response(['data' => [['status' => 'error', 'message' => 'gone', 'details' => ['error' => 'DeviceNotRegistered']]]])]);
        $this->paid();
        $this->assertSame(0, PushDevice::count());
        $this->assertSame('paid', $this->order->fresh()->payment_status);
    }

    public function test_a_phone_follows_the_person_who_is_signed_in_on_it(): void
    {
        $token = 'ExponentPushToken[abc123]';
        $this->buyer()->postJson('/api/v1/customer/addPushDevice', ['token' => $token, 'platform' => 'android']);
        $other = User::create(['name' => 'Other', 'email' => 'other@shop.test', 'password' => 'secret123', 'role_id' => $this->buyer->role_id]);
        Sanctum::actingAs($other);
        $this->postJson('/api/v1/customer/addPushDevice', ['token' => $token, 'platform' => 'android'])->assertOk();
        $this->assertSame([$other->id], PushDevice::pluck('user_id')->all());
        $this->buyer()->postJson('/api/v1/customer/removePushDevice', ['token' => $token])->assertOk();
        $this->assertSame(1, PushDevice::count());
    }

    public function test_news_by_email_can_be_switched_off_but_the_receipt_always_comes(): void
    {
        $this->buyer()->getJson('/api/v1/customer/getNoticeSettings')->assertJsonPath('settings.email_order_news', true);
        $this->putJson('/api/v1/customer/updateNoticeSettings', ['email_order_news' => false, 'email_messages' => false])->assertOk();
        $this->paid();
        Mail::assertSent(OrderConfirmationMail::class);
        $this->staff()->postJson('/api/v1/admin/sendShippingQuote/'.$this->order->id, ['amount_tzs' => 850000, 'days' => 7])->assertSuccessful();
        $this->postJson('/api/v1/admin/sendMessage/order-'.$this->order->id, ['body' => 'Hello', 'key' => 'k'])->assertCreated();
        Mail::assertNotSent(ShippingQuoteMail::class);
        Mail::assertNotSent(MessageMail::class);
        // The shop still hears from the customer.
        $this->buyer()->postJson('/api/v1/customer/sendMessage/'.$this->order->id, ['body' => 'Hi', 'key' => 'c'])->assertCreated();
        Mail::assertSent(MessageMail::class, 1);
    }
}
