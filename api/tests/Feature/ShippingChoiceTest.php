<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Mail\OwnerOrderMail;
use App\Mail\ShippingQuoteMail;
use App\Models\Order;
use App\Models\Product;
use App\Models\ShippingQuote;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\OrderPaymentFulfillmentService;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ShippingChoiceTest extends TestCase
{
    use RefreshDatabase;

    private const DELIVERY = [
        'customer_name' => 'Buyer Person', 'customer_phone' => '+255712345678', 'shipping_address_line1' => 'Plot 1 Samora Avenue',
        'shipping_city' => 'Dar es Salaam', 'shipping_region' => 'Dar es Salaam', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
    ];

    private const AGENT = [
        'shipping_by' => 'own_agent', 'agent_name' => 'Silent Ocean', 'agent_phone' => '+86 131 1111 2222', 'agent_mark' => 'MAZ-01',
        'shipping_address_line1' => 'Room 5, 88 Baiyun Road', 'shipping_city' => 'Guangzhou',
    ];

    private User $customer;

    private User $admin;

    private Product $chair;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        $this->chair = Product::create(['category_id' => 1, 'name' => 'Chair', 'slug' => 'chair', 'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => 1000, 'status' => 'active']);
        $this->customer = User::factory()->create(['email' => 'buyer@x.test']);
        $this->admin = User::where('email', 'admin@alladin.store')->firstOrFail();
        Mail::fake();
    }

    private function order(array $details): TestResponse
    {
        Sanctum::actingAs($this->customer);

        return $this->postJson('/api/v1/checkout', $details + self::DELIVERY + ['items' => [['product_id' => $this->chair->id, 'quantity' => 10]]]);
    }

    private function packed(array $details = []): Order
    {
        $order = Order::findOrFail($this->order($details)->assertCreated()->json('order.id'));
        app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order);
        $order->update(['order_status' => 'processing']);

        return $order;
    }

    private function asAdmin(string $method, string $path, array $data = []): TestResponse
    {
        Sanctum::actingAs($this->admin);

        return $this->json($method, '/api/v1/admin/'.$path, $data);
    }

    private function answer(Order $order, int $quoteId, bool $accept): TestResponse
    {
        Sanctum::actingAs($this->customer);

        return $this->postJson("/api/v1/customer/answerShippingQuote/{$order->id}", ['quote_id' => $quoteId, 'accept' => $accept]);
    }

    private function waiting(): array
    {
        return collect($this->asAdmin('GET', 'getDashboardStats')->assertOk()->json('queue'))->pluck('waiting', 'code')->all();
    }

    public function test_customers_cannot_set_a_shipping_price_and_older_apps_mean_alladin(): void
    {
        $order = $this->order(['shipping_fee_tzs' => 5])->assertCreated()->json('order');
        $order = Order::findOrFail($order['id']);
        $this->assertEquals([0, 10000, 'alladin'], [$order->shipping_fee_tzs, $order->total_tzs, $order->shipping_by]);
    }

    public function test_express_is_a_choice_only_while_the_shop_offers_it(): void
    {
        StoreSetting::current()->update(['express_time' => null]);
        $this->order(['shipping_speed' => 'express'])->assertStatus(422)->assertJsonStructure(['errors' => ['shipping_speed']]);
        $this->assertNull(Order::findOrFail($this->order(self::AGENT + ['shipping_speed' => 'express'])->assertCreated()->json('order.id'))->shipping_speed);

        $this->asAdmin('PUT', 'updateStoreSettings', ['express_time' => '7 days'])->assertSuccessful();
        $this->getJson('/api/v1/getStoreThemePublic')->assertJsonPath('theme.express_time', '7 days');
        $id = $this->order(['shipping_speed' => 'express'])->assertCreated()->json('order.id');
        $this->getJson("/api/v1/customer/getMyOrder/{$id}")->assertOk()->assertJsonPath('order.shipping_speed', 'express');
        $order = Order::findOrFail($id);
        (new OwnerOrderMail($order))->assertSeeInHtml('EXPRESS');
        (new OrderConfirmationMail($order, 'TZS', 'TZS', 'Pay here'))->assertSeeInHtml('express shipping price');
    }

    public function test_a_customer_can_take_an_own_agent_until_a_shipping_price_is_accepted(): void
    {
        $agent = ['shipping_by' => null] + self::AGENT;
        $order = $this->packed([]);
        $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 5000])->assertCreated();

        Sanctum::actingAs(User::factory()->create());
        $this->postJson("/api/v1/customer/useOwnAgent/{$order->id}", $agent)->assertNotFound();
        Sanctum::actingAs($this->customer);
        $this->postJson("/api/v1/customer/useOwnAgent/{$order->id}", ['agent_phone' => '1'] + $agent)->assertStatus(422)->assertJsonStructure(['errors' => ['agent_phone']]);
        $this->postJson("/api/v1/customer/useOwnAgent/{$order->id}", $agent)->assertOk();

        $order->refresh();
        $this->assertSame(['own_agent', 'Silent Ocean', 'Guangzhou', 'China', null], [$order->shipping_by, $order->agent_name, $order->shipping_city, $order->shipping_country, $order->shipping_region]);
        $this->assertSame('withdrawn', ShippingQuote::sole()->status);
        $this->assertArrayHasKey('ship', $this->waiting());
        Sanctum::actingAs($this->customer);
        $seen = $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")->assertOk()->assertDontSee('Address before')->json('activities');
        $this->assertContains('Goes to your own agent', array_column($seen, 'title'));

        // An accepted price is money on its way: now only the team can change it.
        $second = $this->packed([]);
        $this->asAdmin('POST', "sendShippingQuote/{$second->id}", ['amount_tzs' => 5000])->assertCreated();
        Sanctum::actingAs($this->customer);
        $this->postJson("/api/v1/customer/answerShippingQuote/{$second->id}", ['quote_id' => ShippingQuote::latest('id')->value('id'), 'accept' => true])->assertOk();
        $this->postJson("/api/v1/customer/useOwnAgent/{$second->id}", $agent)->assertStatus(422)->assertJsonStructure(['errors' => ['shipping']]);
        $this->assertSame('alladin', $second->fresh()->shipping_by);
    }

    public function test_an_own_agent_gets_the_goods_in_china_and_needs_no_shipping_price(): void
    {
        $this->order(['agent_name' => '', 'agent_phone' => '12', 'shipping_address_line1' => 'x'] + self::AGENT)->assertStatus(422)
            ->assertJsonStructure(['errors' => ['agent_name', 'agent_phone', 'shipping_address_line1']]);

        $order = $this->packed(self::AGENT);
        $this->assertSame(['own_agent', 'Silent Ocean', 'MAZ-01', 'Guangzhou', 'China', null], [$order->shipping_by, $order->agent_name, $order->agent_mark, $order->shipping_city, $order->shipping_country, $order->shipping_region]);
        $this->assertSame(['backup' => 1, 'ship' => 1, 'no_photo' => 1], $this->waiting());
        $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 100])->assertStatus(422);

        // The next checkout offers both addresses again, each for its own choice.
        Sanctum::actingAs($this->customer);
        $this->getJson('/api/v1/getDeliveryOptions')->assertOk()->assertJsonPath('last', null)
            ->assertJsonPath('last_agent.agent_name', 'Silent Ocean')->assertJsonPath('last_agent.agent_city', 'Guangzhou');
        // An agent left over in the form is not kept with an order that Alladin ships.
        $this->assertNull(Order::findOrFail($this->order(['agent_name' => 'Old Agent'])->assertCreated()->json('order.id'))->agent_name);
    }

    public function test_the_shipping_price_goes_from_offer_to_paid(): void
    {
        $unpaid = $this->order([])->assertCreated()->json('order.id');
        $this->asAdmin('POST', "sendShippingQuote/$unpaid", ['amount_tzs' => 100])->assertStatus(422);

        $order = $this->packed();
        $this->assertSame(1, $this->waiting()['shipping_price']);
        $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 0])->assertStatus(422);
        $first = $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 900000])->assertCreated()->json('shipping_quote.id');
        $quote = $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 850000, 'note' => 'By sea, 40 days'])->assertCreated()->json('shipping_quote');
        Mail::assertSent(ShippingQuoteMail::class, fn ($mail) => ! $mail->forOwner && $mail->hasTo('buyer@x.test'));
        $this->assertArrayNotHasKey('shipping_price', $this->waiting());

        // The first price was replaced, and another customer sees or answers nothing.
        $this->answer($order, $first, true)->assertStatus(422);
        Sanctum::actingAs(User::factory()->create());
        $this->postJson("/api/v1/customer/answerShippingQuote/{$order->id}", ['quote_id' => $quote['id'], 'accept' => true])->assertNotFound();

        Sanctum::actingAs($this->customer);
        $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")->assertOk()->assertJsonPath('shipping_quote.status', 'offered')->assertJsonPath('shipping_quote.instructions', null);
        $this->answer($order, $quote['id'], true)->assertOk()->assertJsonPath('shipping_quote.status', 'accepted')
            ->assertJsonPath('shipping_quote.reference', $order->order_number.'-S2')->assertJsonPath('shipping_quote.instructions', 'Pay here');
        $this->answer($order, $quote['id'], true)->assertOk();
        Mail::assertSent(ShippingQuoteMail::class, 3);
        $this->assertSame(1, $this->waiting()['shipping_money']);
        $this->assertArrayNotHasKey('ship', $this->waiting());
        $this->assertSame([$order->id], $this->asAdmin('GET', 'getOrders?shipping=accepted')->assertOk()->json('orders.data.*.id'));

        // The money of the first price does not pay this one, too little is refused, and nothing is paid twice.
        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $first, 'received_tzs' => 900000])->assertStatus(422);
        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote['id']])->assertStatus(422);
        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote['id'], 'received_tzs' => 849999])->assertStatus(422);
        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote['id'], 'received_tzs' => 850000, 'bank_reference' => 'CRDB 77'])->assertOk();
        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote['id'], 'received_tzs' => 850000])->assertStatus(422);
        $this->asAdmin('GET', "getOrder/{$order->id}")->assertOk()->assertJsonPath('shipping_quotes.0.reference', $order->order_number.'-S2')->assertJsonPath('shipping_quotes.1.reference', $order->order_number.'-S')
            ->assertJsonPath('shipping_quotes.0.bank_reference', 'CRDB 77')->assertJsonPath('shipping_quotes.0.received_tzs', 850000);
        $this->assertSame(1, $this->waiting()['ship']);
        $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 1])->assertStatus(422);
        $this->asAdmin('POST', "withdrawShippingQuote/{$order->id}", ['quote_id' => $quote['id']])->assertStatus(422);
        // The goods were paid apart and did not change.
        $this->assertEquals(10000, $order->fresh()->total_tzs);
        Sanctum::actingAs($this->customer);
        $titles = $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")->json('activities.*.title');
        $this->assertContains('Shipping paid', $titles);
        $this->assertContains('You accepted the shipping price', $titles);
        $this->assertStringNotContainsString('CRDB 77', $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")->getContent());
    }

    /** Packed, with a shipping price that the customer accepted. */
    private function accepted(int $amount): Order
    {
        $order = $this->packed();
        $id = $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => $amount])->assertCreated()->json('shipping_quote.id');
        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $id, 'received_tzs' => $amount])->assertStatus(422);
        $this->answer($order, $id, true)->assertOk();

        return $order;
    }

    public function test_a_cancelled_order_no_longer_waits_for_shipping_money(): void
    {
        $order = $this->accepted(50000);
        $this->asAdmin('PUT', "updateOrderStatus/{$order->id}", ['order_status' => 'cancelled'])->assertOk();
        $quote = ShippingQuote::where('order_id', $order->id)->first();
        $this->assertSame('withdrawn', $quote->status);
        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote->id, 'received_tzs' => 50000])->assertStatus(422);
        $this->assertArrayNotHasKey('shipping_money', $this->waiting());
    }

    public function test_a_refund_says_what_happens_with_the_shipping_money(): void
    {
        foreach ([['returned', null], ['kept', 'The goods had already left']] as [$answer, $why]) {
            $order = $this->accepted(50000);
            $quote = ShippingQuote::where('order_id', $order->id)->first();
            $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote->id, 'received_tzs' => 50000])->assertOk();
            $refund = fn (array $more) => $this->asAdmin('PUT', "updateOrderPaymentStatus/{$order->id}", $more + ['payment_status' => 'refunded', 'refund_reference' => 'BANK-'.$answer]);

            $refund([])->assertStatus(422)->assertJsonValidationErrors('shipping_refund');
            if ($why) {
                $refund(['shipping_refund' => $answer])->assertStatus(422)->assertJsonValidationErrors('shipping_refund_note');
            }
            $this->assertSame('paid', $order->fresh()->payment_status);
            $refund(['shipping_refund' => $answer, 'shipping_refund_note' => $why])->assertOk();
            $this->assertSame([$answer, $why, 'refunded'], [$quote->fresh()->refund, $quote->fresh()->refund_note, $order->fresh()->payment_status]);
            Sanctum::actingAs($this->customer);
            $seen = $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")->assertOk()->assertJsonPath('shipping_quote.refund', $answer);
            $this->assertStringNotContainsString('already left', $seen->getContent());
        }
    }

    public function test_a_late_or_refused_price_asks_for_a_new_one(): void
    {
        $order = $this->packed();
        $id = $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 500, 'days' => 2])->assertCreated()->json('shipping_quote.id');
        $this->travel(4)->days();
        $this->assertSame('expired', ShippingQuote::find($id)->state());
        $this->answer($order, $id, true)->assertStatus(422);
        $this->assertSame(1, $this->waiting()['shipping_price']);

        $id = $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 400])->assertCreated()->json('shipping_quote.id');
        $this->answer($order, $id, false)->assertOk()->assertJsonPath('shipping_quote.status', 'declined');
        $this->assertSame(1, $this->waiting()['shipping_price']);
    }

    public function test_the_emails_say_who_ships(): void
    {
        foreach ([[[], 'After packing we send you the shipping price'], [self::AGENT, 'We hand your goods to your agent: Silent Ocean']] as [$details, $words]) {
            $order = Order::findOrFail($this->order($details)->assertCreated()->json('order.id'));
            $this->assertStringContainsString($words, (new OrderConfirmationMail($order, 'TZS', 'TZS', 'Pay here'))->render());
            $this->assertStringContainsString($details ? 'mark MAZ-01' : 'Send the price after packing', (new OwnerOrderMail($order))->render());
        }
        $quote = ShippingQuote::create(['order_id' => $order->id, 'amount_tzs' => 850000, 'reference' => $order->order_number.'-S', 'note' => 'By sea', 'valid_until' => '2027-01-10', 'status' => 'accepted']);
        $this->assertStringContainsString('TZS 850,000', (new ShippingQuoteMail($quote))->render());
        $this->assertStringContainsString($order->order_number.'-S', (new ShippingQuoteMail($quote, true))->render());
    }
}
