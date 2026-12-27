<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Models\Order;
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
            $html = (new OrderConfirmationMail($order, 'USD', '$', $bankDetails))->render();
            $this->assertStringContainsString('TZS 10,001', $html);
            $this->assertStringNotContainsString('$ ', $html);
        }

        // A currency without a rate must never be printed next to an amount in shillings.
        $order->update(['payment_method' => 'paypal']);
        $this->assertStringContainsString('TZS 10,001', (new OrderConfirmationMail($order, 'XYZ', 'X'))->render());
    }
}
