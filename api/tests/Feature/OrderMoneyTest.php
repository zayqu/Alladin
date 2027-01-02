<?php

namespace Tests\Feature;

use App\Mail\PartPaidMail;
use App\Models\Order;
use App\Models\OrderReceipt;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Services\AdminPermissionService;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** FB-074, FB-075, FB-097, FB-098: an order is paid only by money that a person saw in the bank, once. */
class OrderMoneyTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private Product $chair;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        $this->chair = Product::create(['category_id' => 1, 'name' => 'Chair', 'slug' => 'chair', 'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => 100, 'status' => 'active']);
        $this->customer = User::factory()->create(['email' => 'buyer@x.test', 'language' => 'sw']);
        Mail::fake();
    }

    private function buyer(): static
    {
        Sanctum::actingAs($this->customer);

        return $this;
    }

    private function staff(string $method, string $path, array $data = []): TestResponse
    {
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());

        return $this->json($method, '/api/v1/admin/'.$path, $data);
    }

    private function order(string $method = 'manual_transfer'): Order
    {
        $id = $this->buyer()->postJson('/api/v1/checkout', [
            'customer_name' => 'Asha', 'customer_phone' => '712345678', 'shipping_address_line1' => 'Plot 12, Sinza', 'shipping_city' => 'Dar es Salaam',
            'shipping_region' => 'Dar es Salaam', 'shipping_country' => 'Tanzania', 'payment_method' => $method,
            'items' => [['product_id' => $this->chair->id, 'quantity' => 10]],
        ])->assertCreated()->json('order.id');

        return Order::findOrFail($id);
    }

    private function receipts(Order $order): int
    {
        return DB::table('order_emails')->where('order_id', $order->id)->where('kind', 'receipt')->count();
    }

    private function queue(): array
    {
        return collect($this->staff('GET', 'getDashboardStats')->assertOk()->json('queue'))->pluck('waiting', 'code')->all();
    }

    public function test_an_order_is_never_paid_without_amount_bank_reference_and_day(): void
    {
        $order = $this->order();
        foreach ([[], ['received_tzs' => 10000], ['received_tzs' => 10000, 'bank_reference' => 'FT1234'], ['received_tzs' => 0, 'bank_reference' => 'FT1234', 'received_on' => '2026-12-31'],
            ['received_tzs' => 10000, 'bank_reference' => 'FT1234', 'received_on' => now()->addDays(3)->toDateString()]] as $money) {
            $this->staff('PUT', "updateOrderPaymentStatus/{$order->id}", ['payment_status' => 'paid'] + $money)->assertStatus(422);
            $this->staff('POST', "markPaymentPaid/{$order->id}", $money)->assertStatus(422);
            $this->staff('POST', "recordOrderMoney/{$order->id}", $money)->assertStatus(422);
        }
        // The order number is not a bank reference, also not with other signs in it.
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(10000, ['bank_reference' => strtolower(str_replace('-', ' ', $order->order_number))]))->assertStatus(422);
        $this->assertSame(['pending', 0, 100], [$order->fresh()->payment_status, OrderReceipt::count(), $this->chair->fresh()->stock_quantity]);

        $this->buyer()->postJson("/api/v1/admin/recordOrderMoney/{$order->id}", $this->bankMoney(10000))->assertForbidden();
    }

    public function test_the_same_transfer_counts_once_in_the_whole_shop(): void
    {
        [$first, $second] = [$this->order(), $this->order()];
        $money = $this->bankMoney(10000, ['bank_reference' => 'FT 26-001/AB']);
        $this->staff('POST', "recordOrderMoney/{$first->id}", $money)->assertOk()->assertJsonPath('money.paid', true);
        // A lost answer: the same line again changes nothing.
        $this->staff('POST', "recordOrderMoney/{$first->id}", $money)->assertOk()->assertJsonPath('money.received', 10000);
        $this->assertSame([1, 90], [OrderReceipt::count(), $this->chair->fresh()->stock_quantity]);
        $this->assertSame(1, $this->receipts($first));

        $this->staff('POST', "recordOrderMoney/{$second->id}", ['bank_reference' => 'ft26001ab'] + $money)->assertStatus(422)->assertSee($first->order_number);
        $this->assertSame('pending', $second->fresh()->payment_status);
        $this->staff('POST', "recordOrderMoney/{$second->id}", $this->bankMoney(10000))->assertOk();

        // The same for the money of the shipping.
        $quote = $this->shipping($first, 5000);
        $this->staff('POST', "markShippingPaid/{$first->id}", $this->bankMoney(5000, ['quote_id' => $quote, 'bank_reference' => 'FT26001AB']))->assertStatus(422);
        $this->staff('POST', "markShippingPaid/{$first->id}", ['quote_id' => $quote, 'received_tzs' => 5000])->assertStatus(422);
        $this->staff('POST', "markShippingPaid/{$first->id}", $this->bankMoney(5000, ['quote_id' => $quote]))->assertOk();
        $this->staff('GET', "getOrder/{$first->id}")->assertOk()->assertJsonPath('money.received', 10000)->assertJsonPath('receipts.0.purpose', 'shipping');

        // Nothing of this is for the customer.
        $this->assertStringNotContainsString('FT 26', $this->buyer()->getJson("/api/v1/customer/getMyOrder/{$first->id}")->assertOk()->getContent());
    }

    /** FB-106: one transfer may pay several orders, but all parts together are never more than what the bank shows. */
    public function test_one_transfer_for_several_orders_is_never_more_than_itself(): void
    {
        $orders = [$this->order(), $this->order(), $this->order()];
        $pay = fn (int $n, int $amount, array $more = []) => $this->staff('POST', "recordOrderMoney/{$orders[$n]->id}", $this->bankMoney($amount, $more + ['bank_reference' => 'NMB 777 888']));

        $pay(0, 10000, ['transfer_tzs' => 9000])->assertStatus(422);
        $pay(0, 10000, ['transfer_tzs' => 16000])->assertOk()->assertJsonPath('money.paid', true);
        $this->staff('GET', "getOrder/{$orders[0]->id}")->assertJsonPath('receipts.0.transfer_tzs', 16000)->assertJsonPath('receipts.0.used_tzs', 10000);
        $pay(1, 10000)->assertStatus(422)->assertSee('TZS 6,000 of it is left')->assertSee($orders[0]->order_number);
        $pay(1, 6000, ['bank_reference' => 'nmb-777-888'])->assertOk()->assertJsonPath('money.missing', 4000);
        // Nothing is left, and a tail on the reference does not make new money.
        $pay(2, 1)->assertStatus(422);
        foreach (['NMB 777 888 part 2', 'nmb777888-B'] as $tail) {
            $pay(2, 10000, ['bank_reference' => $tail])->assertStatus(422)->assertSee('something added');
        }
        $this->assertSame([16000, 16000], [(int) DB::table('bank_transfers')->sum('amount_tzs'), (int) OrderReceipt::whereNull('voided_at')->sum('amount_tzs')]);

        // The bank shows more than was written first: the whole amount is corrected by writing it, never below what is used.
        $pay(2, 1, ['transfer_tzs' => 15000])->assertStatus(422);
        $pay(2, 10000, ['transfer_tzs' => 26000])->assertOk()->assertJsonPath('money.paid', true);

        // A mistake taken back frees its part, and only its part.
        $this->staff('PUT', "updateOrderPaymentStatus/{$orders[2]->id}", ['payment_status' => 'pending'])->assertOk();
        $pay(1, 10001)->assertStatus(422);
        $pay(1, 4000)->assertOk()->assertJsonPath('money.paid', true);

        // Money that came in is never the proof of money that went out.
        $this->staff('POST', "recordOrderMoney/{$orders[1]->id}", $this->bankMoney(500))->assertOk();
        $this->staff('POST', "recordOrderMoneyBack/{$orders[1]->id}", $this->bankMoney(500, ['bank_reference' => 'NMB 777 888']))->assertStatus(422);
    }

    private function shipping(Order $order, int $amount): int
    {
        $this->staff('PUT', "updateOrderStatus/{$order->id}", ['order_status' => 'processing'])->assertOk();
        $quote = $this->staff('POST', "sendShippingQuote/{$order->id}", ['amount_tzs' => $amount])->assertCreated()->json('shipping_quote.id');
        $this->buyer()->postJson("/api/v1/customer/answerShippingQuote/{$order->id}", ['quote_id' => $quote, 'accept' => true])->assertOk();

        return $quote;
    }

    public function test_the_list_of_orders_says_when_the_shipping_waits_for_the_customer(): void
    {
        $order = $this->order();
        $see = fn () => $this->buyer()->getJson('/api/v1/customer/getMyOrders')->assertOk()->json('orders.data.0.shipping_quote');
        $this->assertNull($see());
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(10000))->assertOk();
        $quote = $this->shipping($order, 5000);
        $this->assertSame(['status' => 'accepted'], $see());
        $this->staff('POST', "markShippingPaid/{$order->id}", ['quote_id' => $quote] + $this->bankMoney(5000, ['bank_reference' => 'SHIP 4455']))->assertOk();
        $this->assertSame(['status' => 'paid'], $see());
    }

    public function test_money_in_parts_pays_only_when_all_of_it_is_there(): void
    {
        $order = $this->order();
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(6000))->assertOk()->assertJsonPath('money.paid', false)->assertJsonPath('money.missing', 4000);
        $this->assertSame(['pending', 'pending_payment', 100], [$order->fresh()->payment_status, $order->fresh()->order_status, $this->chair->fresh()->stock_quantity]);
        Mail::assertSent(PartPaidMail::class, fn ($mail) => $mail->hasTo('buyer@x.test') && str_contains($mail->locale('sw')->render(), 'TZS 4,000'));
        $this->assertSame(0, $this->receipts($order));

        $see = $this->buyer()->getJson("/api/v1/customer/getMyOrder/{$order->id}")->assertOk()->assertJsonPath('order.part_paid', ['received_tzs' => 6000, 'missing_tzs' => 4000]);
        $this->assertContains('A part of your money arrived', $see->json('activities.*.title'));
        $this->postJson("/api/v1/orders/{$order->id}/cancel")->assertStatus(422);
        $this->assertDatabaseHas('customer_notices', ['order_id' => $order->id, 'body' => 'TZS 6,000 arrived. TZS 4,000 is still missing.']);

        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(4000))->assertOk()->assertJsonPath('money.paid', true)->assertJsonPath('money.extra', 0);
        $this->assertSame(['paid', 'awaiting_fulfillment', 90], [$order->fresh()->payment_status, $order->fresh()->order_status, $this->chair->fresh()->stock_quantity]);
        $this->buyer()->getJson("/api/v1/customer/getMyOrder/{$order->id}")->assertJsonPath('order.part_paid', null);
        $this->assertArrayNotHasKey('money_back', $this->queue());
    }

    public function test_less_money_is_enough_only_with_a_written_reason(): void
    {
        $order = $this->order();
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(9700, ['short_reason' => 'x']))->assertStatus(422);
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(9700, ['short_reason' => 'A bank on the way kept a fee']))->assertOk()->assertJsonPath('money.paid', true)->assertJsonPath('money.missing', 300);
        $this->assertDatabaseHas('order_activity_logs', ['order_id' => $order->id, 'activity_type' => 'less_money', 'note' => 'TZS 300: A bank on the way kept a fee', 'show_to_customer' => false]);
        Mail::assertNotSent(PartPaidMail::class);
    }

    public function test_extra_money_waits_until_it_went_back(): void
    {
        $order = $this->order();
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(10000))->assertOk();
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(10000))->assertOk()->assertJsonPath('money.extra', 10000);
        $this->assertSame(90, $this->chair->fresh()->stock_quantity);
        $this->assertSame(1, $this->queue()['money_back']);
        $this->assertSame([$order->id], $this->staff('GET', 'getOrders?needs=money_back')->json('orders.data.*.id'));

        $this->staff('POST', "recordOrderMoneyBack/{$order->id}", $this->bankMoney(10001))->assertStatus(422);
        $this->staff('POST', "recordOrderMoneyBack/{$order->id}", $this->bankMoney(10000))->assertOk()->assertJsonPath('money.extra', 0)->assertJsonPath('money.received', 10000);
        $this->assertSame('paid', $order->fresh()->payment_status);
        $this->assertArrayNotHasKey('money_back', $this->queue());
        $this->staff('POST', "recordOrderMoneyBack/{$order->id}", $this->bankMoney(1))->assertStatus(422);
        $this->assertContains('We sent money back to you', $this->buyer()->getJson("/api/v1/customer/getMyOrder/{$order->id}")->json('activities.*.title'));
    }

    public function test_money_for_a_cancelled_order_is_written_down_but_never_packed(): void
    {
        $order = $this->order();
        $this->buyer()->postJson("/api/v1/orders/{$order->id}/cancel")->assertOk();
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(3000))->assertOk()->assertJsonPath('money.paid', false);
        $this->assertSame(1, $this->queue()['money_back']);
        Mail::assertNotSent(PartPaidMail::class);

        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(7000))->assertOk()->assertJsonPath('money.paid', true);
        $this->assertSame(['paid', 'cancelled', 100], [$order->fresh()->payment_status, $order->fresh()->order_status, $this->chair->fresh()->stock_quantity]);
        $this->assertDatabaseHas('customer_notices', ['order_id' => $order->id, 'title' => 'Payment received', 'body' => 'This order was cancelled after payment. Message us about your money.']);
        $this->assertSame(0, $this->receipts($order));

        $this->staff('PUT', "updateOrderPaymentStatus/{$order->id}", ['payment_status' => 'refunded', 'refund_reference' => 'BACK-1'])->assertOk();
        $this->assertSame(0, (int) OrderReceipt::where('order_id', $order->id)->sum('amount_tzs'));
        $this->staff('POST', "recordOrderMoney/{$order->id}", $this->bankMoney(100))->assertStatus(422);
    }

    public function test_a_payment_marked_by_mistake_keeps_its_lines_and_frees_the_reference(): void
    {
        [$wrong, $right] = [$this->order(), $this->order()];
        $money = $this->bankMoney(10000);
        $this->staff('POST', "recordOrderMoney/{$wrong->id}", $money)->assertOk();
        $this->staff('PUT', "updateOrderPaymentStatus/{$wrong->id}", ['payment_status' => 'pending'])->assertOk();
        $this->assertNotNull(OrderReceipt::where('order_id', $wrong->id)->sole()->voided_at);
        $this->staff('POST', "recordOrderMoney/{$right->id}", $money)->assertOk()->assertJsonPath('money.paid', true);
        $this->staff('GET', "getOrder/{$wrong->id}")->assertJsonPath('money.received', 0)->assertJsonPath('receipts.0.reference', $money['bank_reference']);
    }

    public function test_who_only_ships_cannot_say_that_money_arrived(): void
    {
        $order = $this->order();
        $role = DB::table('roles')->where('name', 'admin')->value('id');
        $shipper = User::create(['name' => 'S', 'email' => 'ship@x.test', 'password' => 'secret123', 'role_id' => $role]);
        $shipping = DB::table('submenus')->where('code', 'ord-shipping')->first();
        app(AdminPermissionService::class)->syncUserRights($shipper->id, [['menu_id' => $shipping->menu_id, 'submenu_id' => $shipping->id, 'action_id' => DB::table('actions')->where('code', 'edit')->value('id')]]);
        Sanctum::actingAs($shipper);
        foreach (['recordOrderMoney', 'recordOrderMoneyBack', 'markPaymentPaid'] as $path) {
            $this->postJson("/api/v1/admin/{$path}/{$order->id}", $this->bankMoney(10000))->assertForbidden();
        }
        $this->assertSame('pending', $order->fresh()->payment_status);
        // The same person may still move the shipment.
        $this->putJson("/api/v1/admin/updateOrderStatus/{$order->id}", ['order_status' => 'cancelled'])->assertOk();
    }

    public function test_an_order_cancelled_while_the_payment_page_opens_stays_cancelled(): void
    {
        $order = $this->order();
        Config::set('services.azampay', array_merge(config('services.azampay'), ['app_name' => 'a', 'client_id' => 'c', 'client_secret' => 's', 'vendor_id' => 'v']));
        DB::table('payment_gateways')->where('provider_code', 'azampay')->update(['is_active' => true]);
        $meanwhile = fn () => Order::whereKey($order->id)->update(['order_status' => 'cancelled']);
        Http::fake([
            '*/AppRegistration/GenerateToken' => Http::response(['data' => ['accessToken' => 'tok']]),
            '*/api/v1/Partner/PostCheckout' => function () use (&$meanwhile) {
                $meanwhile();

                return Http::response('"https://checkout.example/pay/1"');
            },
        ]);
        $this->buyer()->postJson("/api/v1/orders/{$order->id}/pay", ['payment_method' => 'azampay'])->assertStatus(422);
        $this->assertSame(['cancelled', 'manual_transfer'], [$order->fresh()->order_status, $order->fresh()->payment_method]);

        // Paid by the staff in the same moment: it stays paid, and the stock goes down once.
        $second = $this->order();
        $meanwhile = function () use ($second) {
            $this->staff('POST', "recordOrderMoney/{$second->id}", $this->bankMoney(10000))->assertOk();
        };
        $this->buyer()->postJson("/api/v1/orders/{$second->id}/pay", ['payment_method' => 'azampay'])->assertStatus(422);
        $this->assertSame(['paid', 'awaiting_fulfillment', 90], [$second->fresh()->payment_status, $second->fresh()->order_status, $this->chair->fresh()->stock_quantity]);

        // An earlier payment page is not forgotten when another one opens.
        $third = $this->order();
        Payment::where('order_id', $third->id)->update(['provider' => 'paypal', 'external_reference' => 'PP-OLD']);
        $meanwhile = fn () => null;
        $this->buyer()->postJson("/api/v1/orders/{$third->id}/pay", ['payment_method' => 'azampay'])->assertOk();
        $this->assertSame('PP-OLD', Payment::where('order_id', $third->id)->sole()->raw_payload['earlier'][0]['reference']);

        // With a part in the bank, nobody pays the full amount again somewhere else.
        $this->staff('POST', "recordOrderMoney/{$third->id}", $this->bankMoney(100))->assertOk();
        $this->buyer()->postJson("/api/v1/orders/{$third->id}/pay", ['payment_method' => 'azampay'])->assertStatus(422);
        $this->buyer()->postJson("/api/v1/orders/{$third->id}/pay", ['payment_method' => 'manual_transfer'])->assertOk();
    }
}
