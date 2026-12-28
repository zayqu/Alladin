<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Models\Order;
use App\Services\OrderMailer;
use App\Services\OrderPaymentFulfillmentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OrderConfirmationMailTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
    }

    private function order(): Order
    {
        DB::table('currencies')->updateOrInsert(['code' => 'USD'], ['name' => 'US Dollar', 'symbol' => '$', 'rate_to_tzs' => 2500, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()]);

        return Order::create([
            'order_number' => 'ALL-MAIL1', 'customer_name' => 'Buyer', 'customer_email' => 'buyer@shop.test',
            'customer_phone' => '712345678', 'shipping_address_line1' => 'Plot 1', 'shipping_city' => 'Dar es Salaam',
            'payment_method' => 'manual_transfer', 'payment_status' => 'pending', 'order_status' => 'pending_payment',
            'currency_id' => DB::table('currencies')->where('code', 'USD')->value('id'),
            'subtotal_tzs' => 10000, 'shipping_fee_tzs' => 0, 'discount_tzs' => 0, 'total_tzs' => 10000,
        ]);
    }

    public function test_paid_order_emails_the_customer_once_in_their_currency(): void
    {
        Mail::fake();
        $order = $this->order();
        $order->update(['payment_method' => 'paypal']);
        $service = app(OrderPaymentFulfillmentService::class);

        $this->assertTrue($service->fulfillPaidOrder($order));
        $service->fulfillPaidOrder($order->fresh());

        Mail::assertSentCount(1);
        Mail::assertSent(OrderConfirmationMail::class, function ($mail) {
            $html = $mail->render();

            return $mail->hasTo('buyer@shop.test') && str_contains($html, 'ALL-MAIL1') && str_contains($html, '$ 4.00');
        });
    }

    public function test_a_mail_failure_never_undoes_the_payment(): void
    {
        Mail::shouldReceive('mailer')->once()->andThrow(new \RuntimeException('mail down'));
        $order = $this->order();

        $this->assertTrue(app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order));
        $this->assertSame('paid', $order->fresh()->payment_status);
    }

    public function test_a_bank_transfer_is_always_stated_in_the_shillings_to_send(): void
    {
        $order = $this->order();
        $order->update(['payment_method' => 'manual_transfer', 'total_tzs' => 10000.2]);

        foreach (['My bank 123', null] as $bankDetails) {
            $order->update(['payment_status' => $bankDetails ? 'pending' : 'paid']);
            $html = (new OrderConfirmationMail($order, 'USD', '$', $bankDetails))->render();
            $this->assertStringContainsString('TZS 10,001', $html);
            $this->assertStringNotContainsString('$ ', $html);
        }

        // A currency without a rate must never be printed next to an amount in shillings.
        $order->update(['payment_method' => 'paypal']);
        $this->assertStringContainsString('TZS 10,001', (new OrderConfirmationMail($order, 'XYZ', 'X'))->render());
    }

    public function test_an_unpaid_order_never_gets_a_receipt(): void
    {
        Mail::fake();
        $order = $this->order();
        $mailer = app(OrderMailer::class);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'My bank 123', 'is_active' => false, 'mode' => 'live']);

        // Bank transfer was switched off before the invoice went out: nothing leaves, and it is tried again.
        $this->assertSame('waiting', $mailer->sendNow($order, OrderMailer::INVOICE)->status);
        $this->assertSame('skipped', $mailer->sendNow($order, OrderMailer::RECEIPT)->status);
        DB::table('payment_gateways')->update(['is_active' => true]);
        foreach ([['reserved_until' => now()->subMinute()], ['reserved_until' => null, 'order_status' => 'cancelled']] as $over) {
            $order->update($over);
            $this->assertSame('skipped', $mailer->sendNow($order, OrderMailer::INVOICE)->status);
        }
        Mail::assertNothingSent();

        $order->update(['order_status' => 'pending_payment']);
        $this->assertSame('sent', $mailer->sendNow($order, OrderMailer::INVOICE)->status);
        Mail::assertSent(OrderConfirmationMail::class, fn ($mail) => str_starts_with($mail->envelope()->subject, 'Invoice') && ! str_contains($mail->render(), 'received your payment'));

        $this->expectException(\LogicException::class);
        new OrderConfirmationMail($order, 'TZS', 'TZS');
    }
}
