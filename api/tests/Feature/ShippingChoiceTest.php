<?php

namespace Tests\Feature;

use App\Mail\ShippingQuoteMail;
use App\Models\Order;
use App\Models\Product;
use App\Models\ShippingQuote;
use App\Models\User;
use App\Services\OrderPaymentFulfillmentService;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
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

    private function order(array $details): \Illuminate\Testing\TestResponse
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

    private function asAdmin(string $method, string $path, array $data = []): \Illuminate\Testing\TestResponse
    {
        Sanctum::actingAs($this->admin);

        return $this->json($method, '/api/v1/admin/'.$path, $data);
    }

    private function answer(Order $order, int $quoteId, bool $accept): \Illuminate\Testing\TestResponse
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

    public function test_an_own_agent_gets_the_goods_in_china_and_needs_no_shipping_price(): void
    {
        $this->order(['agent_name' => '', 'agent_phone' => '12', 'shipping_address_line1' => 'x'] + self::AGENT)->assertStatus(422)
            ->assertJsonStructure(['errors' => ['agent_name', 'agent_phone', 'shipping_address_line1']]);

        $order = $this->packed(self::AGENT);
        $this->assertSame(['own_agent', 'Silent Ocean', 'MAZ-01', 'Guangzhou', 'China', null], [$order->shipping_by, $order->agent_name, $order->agent_mark, $order->shipping_city, $order->shipping_country, $order->shipping_region]);
        $this->assertSame(['ship' => 1, 'no_photo' => 1], $this->waiting());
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
            ->assertJsonPath('shipping_quote.reference', $order->order_number.'-S')->assertJsonPath('shipping_quote.instructions', 'Pay here');
        $this->answer($order, $quote['id'], true)->assertOk();
        Mail::assertSent(ShippingQuoteMail::class, 3);
        $this->assertSame(1, $this->waiting()['shipping_money']);
        $this->assertArrayNotHasKey('ship', $this->waiting());
        $this->assertSame([$order->id], $this->asAdmin('GET', 'getOrders?shipping=accepted')->assertOk()->json('orders.data.*.id'));

        $this->asAdmin('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote['id']])->assertOk();
        $this->assertSame(1, $this->waiting()['ship']);
        $this->asAdmin('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => 1])->assertStatus(422);
        $this->asAdmin('POST', "withdrawShippingQuote/{$order->id}", ['quote_id' => $quote['id']])->assertStatus(422);
        // The goods were paid apart and did not change.
        $this->assertEquals(10000, $order->fresh()->total_tzs);
        Sanctum::actingAs($this->customer);
        $titles = $this->getJson("/api/v1/customer/getMyOrder/{$order->id}")->json('activities.*.title');
        $this->assertContains('Shipping paid', $titles);
        $this->assertContains('You accepted the shipping price', $titles);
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
            $this->assertStringContainsString($words, (new \App\Mail\OrderConfirmationMail($order, 'TZS', 'TZS', 'Pay here'))->render());
            $this->assertStringContainsString($details ? 'mark MAZ-01' : 'Send the price after packing', (new \App\Mail\OwnerOrderMail($order))->render());
        }
        $quote = ShippingQuote::create(['order_id' => $order->id, 'amount_tzs' => 850000, 'note' => 'By sea', 'valid_until' => '2027-01-10', 'status' => 'accepted']);
        $this->assertStringContainsString('TZS 850,000', (new ShippingQuoteMail($quote))->render());
        $this->assertStringContainsString($order->order_number.'-S', (new ShippingQuoteMail($quote, true))->render());
    }
}
