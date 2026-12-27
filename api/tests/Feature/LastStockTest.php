<?php

namespace Tests\Feature;

use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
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
        $this->admin('PUT', "updateOrderPaymentStatus/{$late}", ['payment_status' => 'paid'])->assertOk()->assertJsonPath('stock_short', true);
        $this->assertSame(['paid', 10], [Order::find($late)->payment_status, $this->stock()]);
        $this->admin('PUT', "updateOrderPaymentStatus/{$second}", ['payment_status' => 'paid'])->assertOk()->assertJsonPath('stock_short', false);
        $this->assertSame(0, $this->stock());

        $this->assertContains('stock_short', array_column($this->admin('GET', 'getDashboardStats')->json('queue'), 'code'));
        $this->assertSame([$late], $this->admin('GET', 'getOrders?needs=stock')->json('orders.data.*.id'));
        $this->admin('POST', "takeOrderStock/{$late}")->assertStatus(422);
        $this->chair->update(['stock_quantity' => 12]);
        $this->admin('POST', "takeOrderStock/{$late}")->assertOk();
        $this->assertSame([2, false], [$this->stock(), Order::find($late)->stock_short]);
    }

    public function test_an_expired_hold_can_be_renewed_while_the_pieces_are_there(): void
    {
        $id = $this->buy('asha')->json('order.id');
        $this->travel(4)->days();
        $this->postJson("/api/v1/orders/{$id}/pay", ['payment_method' => 'manual_transfer'])->assertOk();
        $this->assertTrue(Order::find($id)->reserved_until->isFuture());
        $this->assertSame(0, $this->shown());
    }

    public function test_cancelling_and_refunding_give_back_once_unless_the_goods_left(): void
    {
        $coupon = Coupon::create(['code' => 'TEN', 'type' => 'fixed', 'value' => 10, 'minimum_order_tzs' => 0, 'is_active' => true]);
        $id = $this->buy('asha', 4, ['coupon_code' => 'TEN'])->assertCreated()->json('order.id');
        $status = function (string $to) use (&$id) {
            $this->admin('PUT', "updateOrderStatus/{$id}", ['order_status' => $to])->assertOk();
        };
        $pay = function (array $data) use (&$id) {
            $this->admin('PUT', "updateOrderPaymentStatus/{$id}", $data)->assertOk();
        };

        // Prepared before the money was marked: the pieces still leave the stock, once.
        $status('processing');
        $pay(['payment_status' => 'paid']);
        $this->assertSame([6, 'processing'], [$this->stock(), Order::find($id)->order_status]);
        $pay(['payment_status' => 'pending']);
        $pay(['payment_status' => 'paid']);
        $this->assertSame([6, 1], [$this->stock(), (int) $coupon->fresh()->usage_count]);

        $status('cancelled');
        $this->assertSame(10, $this->stock());
        $status('processing');
        $this->assertSame(6, $this->stock());
        $pay(['payment_status' => 'refunded', 'refund_reference' => 'BANK-12345']);
        $this->assertSame(10, $this->stock());

        $id = $this->buy('juma', 4)->assertCreated()->json('order.id');
        $pay(['payment_status' => 'paid']);
        $status('delivered');
        $pay(['payment_status' => 'refunded', 'refund_reference' => 'BANK-12346']);
        $this->assertSame(6, $this->stock());
    }
}
