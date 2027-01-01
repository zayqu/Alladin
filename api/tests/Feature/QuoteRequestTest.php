<?php

namespace Tests\Feature;

use App\Mail\MessageMail;
use App\Mail\QuoteMail;
use App\Models\Order;
use App\Models\Quote;
use App\Models\QuoteRequest;
use App\Models\User;
use App\Support\MoneyConverter;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** From "what does this cost?" to an order with exactly the price that was sent. */
class QuoteRequestTest extends TestCase
{
    use RefreshDatabase;

    private User $buyer;

    private User $other;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $this->withoutDefer();
        Mail::fake();
        Storage::fake('local');
        $this->buyer = $this->customer('buyer@shop.test');
        $this->other = $this->customer('other@shop.test');
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
    }

    private function customer(string $email): User
    {
        return User::create(['name' => 'Amina', 'email' => $email, 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]);
    }

    private function as(User $user): self
    {
        Sanctum::actingAs($user);

        return $this;
    }

    private function staff(): self
    {
        return $this->as(User::where('email', 'admin@alladin.store')->firstOrFail());
    }

    private function ask(array $data = []): int
    {
        return $this->as($this->buyer)->post('/api/v1/customer/addQuoteRequest', $data + [
            'what' => 'Gold wedding chair, white cushion', 'quantity' => 200, 'unit' => 'pieces', 'deliver_country' => 'Tanzania', 'deliver_city' => 'Arusha', 'client_key' => 'k1',
        ], ['Accept' => 'application/json'])->assertCreated()->json('id');
    }

    private function price(int $id, array $data = [])
    {
        return $this->staff()->postJson('/api/v1/admin/sendQuote/'.$id, $data + ['title' => 'Liliana chair', 'quantity' => 200, 'unit_price' => 58214, 'currency_code' => 'TZS', 'days' => 7, 'production_days' => 25]);
    }

    private function buy(int $quoteId, array $data = [])
    {
        return $this->postJson('/api/v1/checkout', $data + [
            'quote_id' => $quoteId, 'customer_name' => 'Amina Person', 'customer_phone' => '+255712345678', 'customer_email' => 'buyer@shop.test', 'shipping_address_line1' => 'Plot 1 Samora Avenue',
            'shipping_city' => 'Arusha', 'shipping_region' => 'Arusha', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
        ]);
    }

    private function mine(int $id): array
    {
        return $this->as($this->buyer)->getJson('/api/v1/customer/getQuoteRequest/'.$id)->assertOk()->json('request');
    }

    public function test_a_request_is_kept_once_and_only_its_owner_and_staff_see_it(): void
    {
        $id = $this->ask(['photos' => [UploadedFile::fake()->image('chair.jpg')]]);
        $this->assertSame($id, $this->ask());
        Mail::assertSent(QuoteMail::class, 1);

        $request = $this->mine($id);
        $this->assertSame('looking', $request['state']);
        $photo = $request['photos'][0];
        $this->get('/api/v1/customer/getRequestPhoto/'.$photo)->assertOk();

        $this->as($this->other);
        $this->getJson('/api/v1/customer/getQuoteRequest/'.$id)->assertNotFound();
        $this->getJson('/api/v1/customer/getRequestPhoto/'.$photo)->assertNotFound();
        $this->getJson('/api/v1/customer/getConversation/request-'.$id)->assertNotFound();
        $this->getJson('/api/v1/admin/getQuoteRequests')->assertForbidden();

        $this->staff()->getJson('/api/v1/admin/getQuoteRequests?status=waiting&search=SR-'.(1000 + $id))->assertOk()->assertJsonCount(1, 'requests.data')->assertJsonPath('requests.data.0.customer', 'Amina');
        $this->get('/api/v1/admin/getRequestPhoto/'.$photo)->assertOk();
        $this->assertContains('price_requests', array_column($this->getJson('/api/v1/admin/getDashboardStats')->json('queue'), 'code'));
    }

    public function test_an_accepted_price_becomes_an_order_with_exactly_that_price(): void
    {
        $id = $this->ask();
        $this->price($id)->assertOk();
        Mail::assertSent(QuoteMail::class, fn ($mail) => $mail->quote && $mail->hasTo('buyer@shop.test'));
        $quote = $this->mine($id)['quotes'][0];
        $this->assertSame(['ready', 'offered'], [$this->mine($id)['state'], $quote['state']]);

        $this->as($this->other)->buy($quote['id'])->assertStatus(422);
        $this->postJson('/api/v1/getBuyNow', ['quote_id' => $quote['id']])->assertStatus(422);

        $this->as($this->buyer)->postJson('/api/v1/getBuyNow', ['quote_id' => $quote['id']])->assertOk()->assertJsonPath('items.0.quantity', 200);
        $order = Order::find($this->buy($quote['id'])->assertCreated()->json('order.id'));
        $this->assertEquals(58214 * 200, $order->total_tzs);
        $this->assertSame('Liliana chair', $order->items[0]->product_name);
        $this->assertNull($order->items[0]->product_id);
        $this->assertSame('ordered', $this->mine($id)['state']);
        $this->assertSame($order->id, $this->mine($id)['quotes'][0]['order']['id']);

        // Once only. The order opens and is paid like any other.
        $this->buy($quote['id'])->assertStatus(422);
        $this->getJson('/api/v1/customer/getMyOrder/'.$order->id)->assertOk();
        $this->getJson('/api/v1/customer/getMyOrders')->assertOk();
        $this->staff()->getJson('/api/v1/admin/getOrder/'.$order->id)->assertOk();
        $this->postJson('/api/v1/admin/markPaymentPaid/'.$order->id, $this->bankMoney($order->total_tzs))->assertOk();
        $this->assertSame(['paid', false], [$order->fresh()->payment_status, $order->fresh()->stock_short]);
        $this->postJson('/api/v1/admin/closeQuoteRequest/'.$id, ['reason' => 'x'])->assertStatus(422);
    }

    public function test_a_cancelled_order_frees_the_price_again(): void
    {
        $id = $this->ask();
        $this->price($id);
        $quoteId = Quote::value('id');
        $orderId = $this->as($this->buyer)->buy($quoteId)->assertCreated()->json('order.id');
        $this->postJson('/api/v1/orders/'.$orderId.'/cancel')->assertOk();
        $this->assertSame('ready', $this->mine($id)['state']);
        $this->buy($quoteId)->assertCreated();
    }

    public function test_an_old_or_replaced_price_cannot_be_accepted(): void
    {
        $id = $this->ask();
        $this->price($id);
        $first = Quote::value('id');
        $this->as($this->buyer)->postJson('/api/v1/customer/answerQuote/'.$id, ['quote_id' => $first, 'answer' => 'changes'])->assertStatus(422);
        $this->postJson('/api/v1/customer/answerQuote/'.$id, ['quote_id' => $first, 'answer' => 'changes', 'parts' => ['Price'], 'details' => 'Can you do 55,000?'])->assertOk()->assertJsonPath('request.state', 'looking')->assertJsonPath('request.quotes.0.state', 'offered');
        Mail::assertSent(MessageMail::class, 1);
        $this->staff()->getJson('/api/v1/admin/getConversation/request-'.$id)->assertOk()->assertJsonPath('messages.0.body', "Please change price Q-1001: price.\nCan you do 55,000?");

        $this->price($id, ['quote_id' => $first, 'unit_price' => 55000])->assertOk();
        $now = $this->mine($id);
        $this->assertCount(1, $now['quotes']);
        $this->assertSame([2, 58214, 'ready'], [$now['quotes'][0]['version'], (int) $now['quotes'][0]['before']['unit_price_tzs'], $now['state']]);
        $this->buy($first)->assertStatus(422);

        $this->travel(8)->days();
        $this->assertSame('expired', $this->mine($id)['state']);
        $this->buy($now['quotes'][0]['id'])->assertStatus(422);
        $this->postJson('/api/v1/customer/answerQuote/'.$id, ['quote_id' => $now['quotes'][0]['id'], 'answer' => 'update'])->assertOk();
        $this->assertSame('waiting', QuoteRequest::value('status'));
        $this->assertSame(0, Order::count());
    }

    public function test_several_prices_can_be_compared_and_refused(): void
    {
        $id = $this->ask();
        $this->price($id);
        $this->price($id, ['title' => 'Seoul chair', 'unit_price' => 60000]);
        [$a, $b] = array_column($this->mine($id)['quotes'], 'id');
        $this->postJson('/api/v1/customer/answerQuote/'.$id, ['quote_id' => $a, 'answer' => 'decline'])->assertOk()->assertJsonPath('request.state', 'ready');
        $this->staff()->postJson('/api/v1/admin/withdrawQuote/'.$id, ['quote_id' => $b])->assertOk();
        $this->assertSame('looking', $this->mine($id)['state']);

        $this->staff()->postJson('/api/v1/admin/closeQuoteRequest/'.$id, ['reason' => 'No suitable supplier'])->assertOk();
        $this->assertSame(['closed', 'No suitable supplier'], [$this->mine($id)['state'], $this->mine($id)['closed_reason']]);
        $this->price($id)->assertStatus(422);
    }

    /** FB-101: prices of one request are alternatives, unless we send one more after the order. */
    public function test_only_one_of_the_compared_prices_becomes_an_order(): void
    {
        $id = $this->ask();
        $this->price($id);
        $this->price($id, ['title' => 'Seoul chair', 'unit_price' => 60000]);
        [$a, $b] = array_column($this->mine($id)['quotes'], 'id');
        $this->travel(1)->minutes();
        $order = Order::find($this->buy($a)->assertCreated()->json('order.id'));
        $this->assertSame(['accepted', 'passed'], array_column($this->mine($id)['quotes'], 'state'));
        $this->buy($b)->assertStatus(422)->assertSee('another price');
        $this->postJson('/api/v1/getBuyNow', ['quote_id' => $b])->assertStatus(422);
        $this->assertSame(1, Order::count());

        // Meant as one more order: a price we send after the first one.
        $this->travel(1)->minutes();
        $this->price($id, ['title' => 'Seoul chair, second hall'])->assertOk();
        $more = $this->mine($id)['quotes'][2];
        $this->assertSame(['offered', 'ordered'], [$more['state'], $this->mine($id)['state']]);
        $this->buy($more['id'])->assertCreated();

        // A cancelled order frees the choice again, but the second order still counts.
        $this->postJson("/api/v1/orders/{$order->id}/cancel")->assertOk();
        $this->assertSame('passed', $this->mine($id)['quotes'][1]['state']);
        $this->postJson('/api/v1/orders/'.Order::latest('id')->value('id').'/cancel')->assertOk();
        $this->assertSame(['offered', 'offered', 'offered'], array_column($this->mine($id)['quotes'], 'state'));
        $this->buy($b)->assertCreated();
    }

    /** FB-102: goods that are made for a customer cannot be packed or leave before a person saw them. */
    public function test_goods_made_to_order_wait_until_they_are_here(): void
    {
        $id = $this->ask();
        $this->price($id);
        $order = Order::find($this->buy($this->mine($id)['quotes'][0]['id'])->json('order.id'));
        $confirm = fn (array $data = ['all_here' => true]) => $this->staff()->postJson('/api/v1/admin/confirmOrderGoods/'.$order->id, $data);
        $move = fn (string $to) => $this->staff()->putJson('/api/v1/admin/updateOrderStatus/'.$order->id, ['order_status' => $to]);

        $confirm()->assertStatus(422);
        $this->staff()->postJson('/api/v1/admin/recordOrderMoney/'.$order->id, $this->bankMoney($order->total_tzs))->assertOk();
        $this->getJson('/api/v1/admin/getOrder/'.$order->id)->assertJsonPath('waits_for_goods', true);
        foreach (['processing', 'shipped', 'delivered'] as $to) {
            $move($to)->assertStatus(422);
        }
        $confirm([])->assertStatus(422);
        $confirm()->assertOk();
        $confirm()->assertOk();
        $this->assertSame(1, DB::table('order_activity_logs')->where('activity_type', 'goods_checked')->count());
        $move('processing')->assertOk();
        $this->getJson('/api/v1/admin/getOrder/'.$order->id)->assertJsonPath('waits_for_goods', false);
        $this->as($this->buyer)->getJson('/api/v1/customer/getMyOrder/'.$order->id)->assertOk()->assertJsonMissingPath('order.goods_checked_at');
    }

    /** FB-104: never more than one order can keep. */
    public function test_a_total_that_no_order_can_keep_is_refused_before_it_is_sent(): void
    {
        $id = $this->ask();
        $this->price($id, ['quantity' => 10_000_000, 'unit_price' => 1_000_000_000])->assertStatus(422)->assertSee('higher than one order');
        $this->price($id, ['quantity' => 1000, 'unit_price' => 1_000_000_000])->assertStatus(422);
        $this->assertSame(0, Quote::count());
        $this->price($id, ['quantity' => 999, 'unit_price' => 1_000_000_000])->assertOk();
        $this->buy($this->mine($id)['quotes'][0]['id'])->assertCreated()->assertJsonPath('order.total_tzs', '999000000000.00');
    }

    /** FB-105: a customer with many requests reaches the oldest one too. */
    public function test_old_requests_come_page_by_page(): void
    {
        foreach (range(1, 103) as $n) {
            QuoteRequest::create(['user_id' => $this->buyer->id, 'what' => "Chair {$n}", 'quantity' => 1, 'unit' => 'pieces', 'deliver_country' => 'France', 'deliver_city' => 'Lyon', 'client_key' => "k{$n}", 'status' => 'waiting']);
        }
        QuoteRequest::create(['user_id' => $this->other->id, 'what' => 'Private', 'quantity' => 1, 'unit' => 'pieces', 'deliver_country' => 'France', 'deliver_city' => 'Lyon', 'client_key' => 'o1', 'status' => 'waiting']);
        $first = $this->as($this->buyer)->getJson('/api/v1/customer/getQuoteRequests')->assertOk()->assertJsonPath('more', true)->json('requests');
        $rest = $this->getJson('/api/v1/customer/getQuoteRequests?before='.end($first)['id'])->assertOk()->assertJsonPath('more', false)->assertDontSee('Private')->json('requests');
        $this->assertSame([100, 3, 'Chair 1', 103], [count($first), count($rest), end($rest)['what'], count(array_unique(array_column([...$first, ...$rest], 'id')))]);
    }

    public function test_a_price_in_another_currency_is_fixed_in_shillings_when_it_is_sent(): void
    {
        DB::table('currencies')->updateOrInsert(['code' => 'USD'], ['name' => 'Dollar', 'symbol' => '$', 'rate_to_tzs' => 2600, 'is_active' => true, 'decimal_places' => 2]);
        MoneyConverter::clearCache();
        $id = $this->ask();
        $this->price($id, ['unit_price' => 22.5, 'currency_code' => 'USD'])->assertOk();
        DB::table('currencies')->where('code', 'USD')->update(['rate_to_tzs' => 3000]);
        $this->assertEquals(58500, $this->mine($id)['quotes'][0]['unit_price_tzs']);
        $this->price($id, ['currency_code' => 'XXX'])->assertStatus(422);
    }

    public function test_the_account_takes_its_requests_along(): void
    {
        $this->ask(['photos' => [UploadedFile::fake()->image('chair.jpg')]]);
        $this->assertCount(1, Storage::disk('local')->allFiles('quote-requests'));
        $this->as($this->buyer)->postJson('/api/v1/customer/deleteAccount', ['password' => 'secret123', 'confirmation' => 'DELETE', 'confirm' => 'DELETE'])->assertOk();
        $this->assertSame([], Storage::disk('local')->allFiles('quote-requests'));
        $this->assertSame(0, QuoteRequest::count());
    }
}
