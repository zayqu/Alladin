<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Mail\OwnerOrderMail;
use App\Models\Order;
use App\Models\User;
use App\Services\OrderPaymentFulfillmentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OwnerOrderMailTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
    }

    private function user(string $role, string $email): User
    {
        $roleId = DB::table('roles')->where('name', $role)->value('id') ?? DB::table('roles')->insertGetId(['name' => $role]);

        return User::create(['name' => 'U', 'email' => $email, 'password' => 'secret123', 'role_id' => $roleId]);
    }

    private function bankOrder(): int
    {
        DB::table('payment_gateways')->where('provider_code', 'manual_transfer')->update(['is_active' => true, 'instructions' => 'Bank details']);
        $category = DB::table('categories')->insertGetId(['name' => 'C', 'slug' => 'c', 'is_active' => true]);
        $product = DB::table('products')->insertGetId(['category_id' => $category, 'name' => 'Lamp', 'slug' => 'lamp', 'price' => 10000, 'currency_code' => 'TZS', 'stock_quantity' => 50, 'status' => 'active']);
        Sanctum::actingAs($this->user('customer', 'buyer@shop.test'));
        $this->postJson('/api/v1/addCartItem', ['product_id' => $product, 'quantity' => 2])->assertOk();

        return $this->postJson('/api/v1/checkout', [
            'customer_name' => 'Asha', 'customer_phone' => '712345678', 'customer_email' => 'buyer@shop.test',
            'shipping_address_line1' => 'Plot 12', 'shipping_city' => 'London', 'shipping_country' => 'United Kingdom', 'payment_method' => 'manual_transfer',
        ])->assertCreated()->json('order.id');
    }

    public function test_a_bank_order_tells_the_owner_once_and_marking_it_paid_tells_the_customer(): void
    {
        Mail::fake();
        $this->user('admin', 'owner@shop.test');
        $this->user('staff', 'staff@shop.test');
        $id = $this->bankOrder();
        $this->postJson("/api/v1/orders/{$id}/pay", ['payment_method' => 'manual_transfer'])->assertOk();

        $order = Order::findOrFail($id);
        Mail::assertSent(OwnerOrderMail::class, 1);
        Mail::assertSent(OwnerOrderMail::class, function (OwnerOrderMail $mail) use ($order) {
            $html = $mail->render();
            foreach ([$order->order_number, 'TZS 20,000', 'Asha', '2 × Lamp', "/orders/view/{$order->id}"] as $text) {
                $this->assertStringContainsString($text, $html);
            }

            return $mail->hasTo('owner@shop.test') && ! $mail->hasTo('staff@shop.test') && $mail->hasReplyTo('buyer@shop.test')
                && $mail->hasSubject("Bank transfer to check: TZS 20,000, {$order->order_number}");
        });

        Mail::assertSent(OrderConfirmationMail::class, 1);
        Mail::assertSent(OrderConfirmationMail::class, function ($mail) use ($order) {
            $html = $mail->render();
            foreach (['Invoice', 'Bank details', $order->order_number, 'TZS 20,000', 'Lamp', '/account/messages/'.$order->id, 'cannot receive replies'] as $text) {
                $this->assertStringContainsString($text, $html);
            }

            return $mail->hasTo('buyer@shop.test') && $mail->hasSubject("Invoice for your Alladin order {$order->order_number}");
        });

        app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order);
        Mail::assertSent(OwnerOrderMail::class, 1);
        Mail::assertSent(OrderConfirmationMail::class, 2);
        Mail::assertSent(OrderConfirmationMail::class, fn ($mail) => ! $mail->bankDetails && ! str_contains($mail->render(), 'Bank details'));
    }

    public function test_an_online_payment_tells_the_owner(): void
    {
        Mail::fake();
        $this->user('admin', 'owner@shop.test');
        $order = Order::findOrFail($this->bankOrder());
        $order->update(['payment_method' => 'paypal']);

        app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order);

        Mail::assertSent(OwnerOrderMail::class, fn (OwnerOrderMail $mail) => str_starts_with($mail->envelope()->subject, 'Paid order: '));
    }

    public function test_an_order_is_kept_when_the_email_cannot_be_sent(): void
    {
        $this->user('admin', 'owner@shop.test');
        Mail::shouldReceive('mailer')->andThrow(new \RuntimeException('mail down'));

        $this->assertDatabaseHas('orders', ['id' => $this->bankOrder(), 'order_status' => 'pending_payment']);
    }
}
