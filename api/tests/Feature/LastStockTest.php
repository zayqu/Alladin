<?php

namespace Tests\Feature;

use App\Mail\OrderConfirmationMail;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\MoneyConverter;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LastStockTest extends TestCase
{
    use RefreshDatabase;

    private Product $chair;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        $this->chair = Product::create(['category_id' => 1, 'name' => 'Chair', 'slug' => 'chair', 'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => 10, 'status' => 'active']);
    }

    protected function tearDown(): void
    {
        MoneyConverter::clearCache();
        parent::tearDown();
    }

    private function buy(string $who, int $pieces = 10, array $more = []): TestResponse
    {
        Sanctum::actingAs(User::firstOrCreate(['email' => "{$who}@x.test"], ['name' => $who, 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]));

        return $this->postJson('/api/v1/checkout', $more + [
            'customer_name' => 'Buyer Person', 'customer_phone' => '+255712345678', 'customer_email' => "{$who}@x.test", 'shipping_address_line1' => 'Plot 1 Samora Avenue',
            'shipping_city' => 'Dar es Salaam', 'shipping_region' => 'Dar es Salaam', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
            'items' => [['product_id' => $this->chair->id, 'quantity' => $pieces]],
        ]);
    }

    private function admin(string $method, string $path, array $data = []): TestResponse
    {
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());

        return $this->json($method, '/api/v1/admin/'.$path, $data);
    }

    private function stock(): int
    {
        return (int) $this->chair->fresh()->stock_quantity;
    }

    private function shown(): int
    {
        return $this->getJson('/api/v1/getProductPublic/chair')->assertOk()->json('product.stock_quantity');
    }

    public function test_the_last_pieces_are_promised_to_one_customer_only(): void
    {
        $first = $this->buy('asha')->assertCreated()->json('order');
        $this->assertNotNull($first['reserved_until']);
        $this->assertSame([10, 0], [$this->stock(), $this->shown()]);
        $this->buy('juma', 1)->assertStatus(422)->assertJsonPath('code', 'sold_out');
        $this->postJson('/api/v1/addCartItem', ['product_id' => $this->chair->id, 'quantity' => 1])->assertStatus(422);

        // Cancelling lets go of them at once, and only once.
        Sanctum::actingAs(User::where('email', 'asha@x.test')->first());
        $this->postJson("/api/v1/orders/{$first['id']}/cancel")->assertOk();
        $this->assertSame([10, 10], [$this->stock(), $this->shown()]);
        $this->buy('juma')->assertCreated();
    }

    public function test_late_money_is_accepted_but_never_takes_pieces_of_someone_else(): void
    {
        $late = $this->buy('asha')->json('order.id');
        $this->travel(4)->days();
        $this->assertSame(10, $this->shown());
        $second = $this->buy('juma')->assertCreated()->json('order.id');

        // The first customer opens the bank details again: do not pay.
        Sanctum::actingAs(User::where('email', 'asha@x.test')->first());
        $this->postJson("/api/v1/orders/{$late}/pay", ['payment_method' => 'manual_transfer'])->assertStatus(422)->assertJsonPath('code', 'sold_out');

        // The money came anyway.
        $this->admin('POST', "recordOrderMoney/{$late}", $this->bankMoney(Order::find($late)->total_tzs))->assertOk()->assertJsonPath('stock_short', true);
        $this->assertSame(['paid', 10], [Order::find($late)->payment_status, $this->stock()]);
        $this->admin('POST', "recordOrderMoney/{$second}", $this->bankMoney(Order::find($second)->total_tzs))->assertOk()->assertJsonPath('stock_short', false);
        $this->assertSame(0, $this->stock());

        // The customer knows the money arrived, and is neither told that we pack nor asked for more.
        $see = function () use ($late) {
            Sanctum::actingAs(User::where('email', 'asha@x.test')->first());

            return $this->getJson("/api/v1/customer/getMyOrder/{$late}")->assertOk()->assertJsonMissingPath('order.stock_short');
        };
        $see()->assertJsonPath('order.stock_review', true)->assertJsonPath('route.now', 'We look for the missing pieces');
        $this->assertTrue($this->getJson('/api/v1/customer/getMyOrders')->assertOk()->assertJsonMissingPath('orders.data.0.stock_short')->json('orders.data.0.stock_review'));
        $mail = new OrderConfirmationMail(Order::find($late), 'TZS', 'TZS');
        $this->assertStringContainsString('Some pieces of this order are sold out', $mail->render());
        $this->assertStringNotContainsString('being prepared', $mail->render());
        $this->assertStringNotContainsString('After packing', $mail->render());
        $this->admin('POST', "sendShippingQuote/{$late}", ['amount_tzs' => 100])->assertStatus(422);

        $this->assertContains('stock_short', array_column($this->admin('GET', 'getDashboardStats')->json('queue'), 'code'));
        $this->assertSame([$late], $this->admin('GET', 'getOrders?needs=stock')->json('orders.data.*.id'));
        $this->admin('POST', "takeOrderStock/{$late}")->assertStatus(422);
        $this->chair->update(['stock_quantity' => 12]);
        $this->admin('POST', "takeOrderStock/{$late}")->assertOk();
        $this->assertSame([2, false], [$this->stock(), Order::find($late)->stock_short]);
        $see()->assertJsonPath('order.stock_review', false)->assertJsonPath('route.now', 'Order confirmed');
        $this->assertDatabaseHas('customer_notices', ['order_id' => $late, 'title' => 'Your products are here']);
    }

    public function test_an_expired_hold_can_be_renewed_while_the_pieces_are_there(): void
    {
        $id = $this->buy('asha')->json('order.id');
        $this->travel(4)->days();
        $this->postJson("/api/v1/orders/{$id}/pay", ['payment_method' => 'manual_transfer'])->assertOk();
        $this->assertTrue(Order::find($id)->reserved_until->isFuture());
        $this->assertSame(0, $this->shown());
    }

    private function move(int $id, string $to): TestResponse
    {
        return $this->admin('PUT', "updateOrderStatus/{$id}", ['order_status' => $to]);
    }

    private function pay(int $id, array $data = ['payment_status' => 'paid']): void
    {
        $this->admin('PUT', "updateOrderPaymentStatus/{$id}", $data['payment_status'] === 'paid' ? $data + $this->bankMoney(Order::find($id)->total_tzs) : $data)->assertOk();
    }

    private function paidOrder(string $who, int $pieces = 4, array $more = []): int
    {
        $id = $this->buy($who, $pieces, $more)->assertCreated()->json('order.id');
        $this->pay($id);

        return $id;
    }

    public function test_cancelling_and_refunding_give_back_once_while_the_goods_are_here(): void
    {
        $coupon = Coupon::create(['code' => 'TEN', 'type' => 'fixed', 'value' => 10, 'minimum_order_tzs' => 0, 'is_active' => true]);
        $id = $this->paidOrder('asha', 4, ['coupon_code' => 'TEN']);
        $this->pay($id, ['payment_status' => 'pending']);
        $this->pay($id);
        $this->assertSame([6, 1], [$this->stock(), (int) $coupon->fresh()->usage_count]);

        $this->move($id, 'cancelled')->assertOk();
        $this->assertSame(10, $this->stock());
        $this->move($id, 'shipped')->assertStatus(422);
        $this->move($id, 'processing')->assertOk();
        $this->assertSame(6, $this->stock());
        $this->move($id, 'cancelled')->assertOk();
        $this->pay($id, ['payment_status' => 'refunded', 'refund_reference' => 'BANK-12345']);
        $this->assertSame(10, $this->stock());
        $this->move($id, 'processing')->assertStatus(422);
    }

    public function test_goods_that_left_never_come_back_by_a_change_of_status(): void
    {
        $agent = ['shipping_by' => 'own_agent', 'agent_name' => 'Ali Cargo', 'agent_phone' => '+8613800000000'];
        foreach ([['refund'], ['cancelled', 'refund'], ['delivered', 'cancelled', 'refund'], ['delivered', 'shipped', 'cancelled']] as $n => $steps) {
            Product::whereKey($this->chair->id)->update(['stock_quantity' => 10]);
            $id = $this->paidOrder("buyer{$n}", 4, $agent);
            $this->move($id, 'shipped')->assertOk();
            foreach ($steps as $step) {
                $step === 'refund' ? $this->pay($id, ['payment_status' => 'refunded', 'refund_reference' => "BANK-1234{$n}"]) : $this->move($id, $step)->assertOk();
            }
            $this->assertSame(6, $this->stock(), implode(', ', $steps));
            $this->move($id, 'processing')->assertStatus(422);
        }

        // Shipped by mistake: back to preparing, and then the pieces are ours again.
        Product::whereKey($this->chair->id)->update(['stock_quantity' => 10]);
        $id = $this->paidOrder('mistake', 4, $agent);
        $this->move($id, 'shipped')->assertOk();
        $this->move($id, 'processing')->assertOk();
        $this->move($id, 'cancelled')->assertOk();
        $this->assertSame(10, $this->stock());
    }

    public function test_nothing_is_prepared_or_leaves_before_everything_is_settled(): void
    {
        $id = $this->buy('asha', 4)->assertCreated()->json('order.id');
        $ready = fn () => $this->admin('GET', 'getOrders?shipping=ready')->json('orders.data.*.id');
        foreach (['processing', 'shipped', 'delivered'] as $to) {
            $this->move($id, $to)->assertStatus(422);
            $this->admin('POST', "updateOrderShipment/{$id}", ['order_status' => $to, 'note' => 'x'])->assertStatus(422);
        }
        // A place or a note on an unpaid order keeps its pieces reserved.
        $place = DB::table('shipping_locations')->insertGetId(['name' => 'Guangzhou', 'sort_order' => 0, 'is_active' => true]);
        $this->admin('POST', "updateOrderShipment/{$id}", ['shipping_location_id' => $place])->assertOk();
        $this->assertSame(['pending_payment', 6], [Order::find($id)->order_status, $this->shown()]);

        // Every mix of paid, enough pieces and shipping settled: only the complete one leaves, by both ways.
        $this->pay($id);
        foreach ([false, true] as $paid) {
            foreach ([false, true] as $short) {
                foreach ([0, 5000] as $shippingPaid) {
                    foreach (['updateOrderStatus', 'updateOrderShipment'] as $way) {
                        Order::whereKey($id)->update(['order_status' => 'processing', 'dispatched_at' => null, 'payment_status' => $paid ? 'paid' : 'pending', 'stock_short' => $short, 'shipping_fee_tzs' => $shippingPaid]);
                        $may = $paid && ! $short && $shippingPaid > 0;
                        $this->assertSame($may ? [$id] : [], $ready());
                        $this->admin($way === 'updateOrderStatus' ? 'PUT' : 'POST', "{$way}/{$id}", ['order_status' => 'shipped'])->assertStatus($may ? 200 : 422);
                        $this->assertSame($may, Order::find($id)->dispatched_at !== null);
                    }
                }
            }
        }
    }

    public function test_a_product_without_an_exchange_rate_is_never_free(): void
    {
        DB::table('currencies')->insert(['code' => 'CNY', 'name' => 'Yuan', 'symbol' => 'Y', 'rate_to_tzs' => 0, 'is_active' => true]);
        $lamp = Product::create(['category_id' => 1, 'name' => 'Lamp', 'slug' => 'lamp', 'price' => 12, 'currency_code' => 'CNY', 'stock_quantity' => 10, 'status' => 'active']);
        $both = ['items' => [['product_id' => $this->chair->id, 'quantity' => 1], ['product_id' => $lamp->id, 'quantity' => 1]]];
        foreach ([['rate_to_tzs' => 0], ['rate_to_tzs' => 380, 'is_active' => false]] as $broken) {
            DB::table('currencies')->where('code', 'CNY')->update($broken);
            MoneyConverter::clearCache();
            $this->buy('asha', 1, $both)->assertStatus(422)->assertJsonPath('code', 'price_missing');
            $this->postJson('/api/v1/getBuyNow', $both)->assertStatus(422);
        }
        $this->assertSame([0, 0, 0], [Order::count(), DB::table('payments')->count(), DB::table('order_emails')->count()]);
        $this->assertContains('no_price', array_column($this->admin('GET', 'getDashboardStats')->json('queue'), 'code'));

        DB::table('currencies')->where('code', 'CNY')->update(['is_active' => true]);
        MoneyConverter::clearCache();
        $this->assertEquals(5560, $this->buy('asha', 1, $both)->assertCreated()->json('order.total_tzs'));
    }

    public function test_the_route_follows_the_order_from_us_to_the_customer(): void
    {
        $id = $this->buy('asha', 4)->assertCreated()->json('order.id');
        StoreSetting::current()->update(['ships_from' => 'Guangzhou, China']);
        $places = collect(['China warehouse', 'International transit', 'Customs', 'Out for delivery'])->map(fn ($name, $n) => DB::table('shipping_locations')->insertGetId(['name' => $name, 'sort_order' => $n * 10, 'is_active' => true]));
        $route = function () use ($id) {
            $seen = $this->admin('GET', "getOrder/{$id}")->assertOk()->json('route');
            Sanctum::actingAs(User::where('email', 'asha@x.test')->first());
            $this->assertSame($seen, $this->getJson("/api/v1/customer/getMyOrder/{$id}")->assertOk()->json('route'));

            return $seen ? [$seen['now'], (float) $seen['progress']] : null;
        };
        $this->assertNull($route());

        $this->pay($id);
        // A place counts only once the goods have left.
        $this->admin('POST', "updateOrderShipment/{$id}", ['shipping_location_id' => $places[2]])->assertOk();
        $this->assertSame(['We pack your order', 0.1], $route());
        Order::whereKey($id)->update(['shipping_fee_tzs' => 5000]);
        $this->move($id, 'shipped')->assertOk();
        $this->assertSame(['Customs', 0.6], $route());
        $this->admin('POST', "updateOrderShipment/{$id}", ['shipping_location_id' => $places[1], 'note' => 'By sea'])->assertOk();
        $this->assertSame(['International transit', 0.4], $route());
        $this->move($id, 'delivered')->assertOk();
        $this->assertSame(['Delivered', 1.0], $route());

        $all = $this->admin('GET', "getOrder/{$id}")->json('route');
        $this->assertSame(['Guangzhou, China', 'Dar es Salaam, Tanzania'], [$all['from'], $all['to']]);
        $this->pay($id, ['payment_status' => 'refunded', 'refund_reference' => 'BANK-777']);
        $this->assertNull($route());
    }
}
