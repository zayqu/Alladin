<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Support\MoneyConverter;
use App\Support\OrderedCartLines;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** FB-047 to FB-049: one press on "Place order" is one order, for what was on screen, at the price on screen. */
class OneDecisionTest extends TestCase
{
    use RefreshDatabase;

    private const DELIVERY = [
        'customer_name' => 'Buyer Person', 'customer_phone' => '+5581912345678', 'shipping_address_line1' => '12 Market Street',
        'shipping_city' => 'Recife', 'shipping_country' => 'Brazil', 'payment_method' => 'manual_transfer',
    ];

    private Product $a;

    private Product $b;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        MoneyConverter::clearCache();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        [$this->a, $this->b] = array_map(fn ($name) => Product::create(['category_id' => 1, 'name' => $name, 'slug' => strtolower($name), 'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => 10, 'status' => 'active']), ['Alpha', 'Beta']);
        $this->signIn('maria');
    }

    private function signIn(string $who): void
    {
        Sanctum::actingAs(User::firstOrCreate(['email' => "$who@x.test"], ['name' => $who, 'password' => 'secret123', 'role_id' => DB::table('roles')->where('name', 'customer')->value('id')]));
    }

    private function add(Product $product, int $quantity): void
    {
        $this->postJson('/api/v1/addCartItem', ['product_id' => $product->id, 'quantity' => $quantity])->assertOk();
    }

    private function seen(): array
    {
        $rows = collect($this->postJson('/api/v1/getCart')->assertOk()->json('items'));

        return ['reviewed' => $rows->map(fn ($r) => ['product_id' => $r['product_id'], 'color' => $r['color'], 'quantity' => $r['quantity'], 'price_tzs' => $r['price_tzs']])->all(),
            'reviewed_total_tzs' => $rows->sum(fn ($r) => $r['quantity'] * $r['price_tzs'])];
    }

    public function test_the_same_decision_sent_again_finds_the_same_order(): void
    {
        $this->add($this->a, 10);
        $send = self::DELIVERY + $this->seen() + ['checkout_key' => 'first-decision'];
        $id = $this->postJson('/api/v1/checkout', $send)->assertCreated()->assertJsonMissingPath('order.checkout_key')->json('order.id');
        // The answer was lost. The cart is empty and the pieces are taken, by this very order.
        foreach ([1, 2] as $_) {
            $this->postJson('/api/v1/checkout', $send)->assertOk()->assertJsonPath('order.id', $id)->assertJsonPath('already_placed', true)->assertJsonPath('payment.instructions', 'Pay here');
        }
        $this->assertSame([1, 1], [Order::count(), DB::table('payments')->count()]);
        $this->assertSame(1, DB::table('order_emails')->where('kind', 'invoice')->count());

        // Somebody else with the same key never sees this order.
        $this->signIn('john');
        $this->postJson('/api/v1/checkout', $send)->assertNotFound()->assertJsonMissingPath('order');
    }

    public function test_buy_now_can_be_repeated_on_purpose(): void
    {
        $send = self::DELIVERY + ['items' => [['product_id' => $this->a->id, 'quantity' => 2]]];
        $first = $this->postJson('/api/v1/checkout', $send + ['checkout_key' => 'decision-one'])->assertCreated()->json('order.id');
        $this->postJson('/api/v1/checkout', $send + ['checkout_key' => 'decision-one'])->assertOk()->assertJsonPath('order.id', $first);
        $this->postJson('/api/v1/checkout', $send + ['checkout_key' => 'decision-two'])->assertCreated();
        // Another number of pieces is another decision, also with the old key.
        $this->postJson('/api/v1/checkout', ['items' => [['product_id' => $this->a->id, 'quantity' => 3]], 'checkout_key' => 'decision-one'] + self::DELIVERY)->assertCreated();
        $this->assertSame(3, Order::count());
    }

    public function test_nothing_is_ordered_that_was_not_on_screen(): void
    {
        $this->add($this->a, 5);
        $this->add($this->b, 5);
        $seen = $this->seen();

        $this->b->update(['status' => 'draft']);
        $this->postJson('/api/v1/checkout', self::DELIVERY + $seen)->assertStatus(409)->assertJsonPath('code', 'basket_changed')->assertJsonPath('changes', ['Beta is no longer in your order.']);
        $this->b->update(['status' => 'active']);

        $this->a->update(['price' => 1200]);
        $this->postJson('/api/v1/checkout', self::DELIVERY + $seen)->assertStatus(409)->assertJsonPath('changes', ['Alpha costs TZS 1,200 now, not TZS 1,000.']);
        $this->a->update(['price' => 1000]);

        $this->add($this->a, 2);
        $this->postJson('/api/v1/checkout', self::DELIVERY + $seen)->assertStatus(409)->assertJsonPath('changes', ['Alpha: 7 pieces now, not 5.']);
        $this->assertSame(0, Order::count());

        $this->postJson('/api/v1/checkout', self::DELIVERY + $this->seen())->assertCreated();
        // Apps from before this rule do not say what they showed; they keep working.
        $this->add($this->b, 1);
        $this->postJson('/api/v1/checkout', self::DELIVERY)->assertCreated();
    }

    public function test_pieces_added_while_paying_stay_in_the_cart(): void
    {
        DB::table('payment_gateways')->where('provider_code', '!=', 'manual_transfer')->update(['is_active' => false]);
        $this->add($this->a, 4);
        $order = Order::findOrFail($this->postJson('/api/v1/checkout', self::DELIVERY + $this->seen())->assertCreated()->json('order.id'));
        $this->assertSame(0, CartItem::count());
        // As with an online payment, where the cart is emptied only when the money is there.
        $line = CartItem::withTrashed()->first();
        $line->restore();
        $line->update(['quantity' => 6]);
        $payment = $order->payments()->first();
        $payment->update(['raw_payload' => ['cart_lines' => [$line->id => 4]]]);
        OrderedCartLines::remove($payment->fresh());
        OrderedCartLines::remove($payment->fresh());
        $this->assertSame(2, (int) CartItem::first()->quantity);
    }

    public function test_a_coupon_gives_what_it_showed_or_asks_again(): void
    {
        $coupon = Coupon::create(['code' => 'ONCE', 'type' => 'fixed', 'value' => 500, 'minimum_order_tzs' => 0, 'usage_limit' => 1, 'usage_count' => 0, 'is_active' => true]);
        $buy = fn (int $pieces, array $more = []) => $this->postJson('/api/v1/checkout', $more + self::DELIVERY + ['items' => [['product_id' => $this->a->id, 'quantity' => $pieces]], 'coupon_code' => 'once']);

        $this->postJson('/api/v1/applyCoupon', ['code' => 'once', 'subtotal_tzs' => 2000])->assertOk()->assertJsonPath('discount_tzs', 500);
        $coupon->update(['value' => 300]);
        $buy(2, ['reviewed_total_tzs' => 1500])->assertStatus(409)->assertJsonPath('discount_tzs', 300);
        $coupon->update(['value' => 500, 'expires_at' => now()->subMinute()]);
        $buy(2)->assertStatus(422)->assertJsonPath('code', 'coupon_problem');
        $coupon->update(['expires_at' => null]);
        $this->assertSame(0, Order::count());

        // The last use is kept for the first order, and comes free again with it.
        $id = $buy(2, ['reviewed_total_tzs' => 1500])->assertCreated()->assertJsonPath('order.discount_tzs', '500.00')->json('order.id');
        $this->signIn('john');
        $this->postJson('/api/v1/applyCoupon', ['code' => 'ONCE', 'subtotal_tzs' => 2000])->assertStatus(422);
        $buy(2)->assertStatus(422)->assertJsonPath('code', 'coupon_problem');
        Order::whereKey($id)->update(['reserved_until' => now()->subMinute()]);
        $buy(2)->assertCreated();
    }

    public function test_a_coupon_is_never_worth_more_than_the_order(): void
    {
        Coupon::create(['code' => 'BIG', 'type' => 'fixed', 'value' => 12000, 'minimum_order_tzs' => 0, 'is_active' => true]);
        $this->postJson('/api/v1/applyCoupon', ['code' => 'BIG', 'subtotal_tzs' => 10000])->assertOk()->assertJsonPath('discount_tzs', 10000);
        // Nothing left to pay: the order is paid at once and takes its pieces.
        $this->postJson('/api/v1/checkout', self::DELIVERY + ['items' => [['product_id' => $this->a->id, 'quantity' => 10]], 'coupon_code' => 'BIG'])->assertCreated()
            ->assertJsonPath('order.total_tzs', '0.00')->assertJsonPath('order.payment_status', 'paid')->assertJsonPath('payment.instructions', null);
        $this->assertSame([0, 1], [(int) $this->a->fresh()->stock_quantity, (int) Coupon::first()->usage_count]);

        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        $this->postJson('/api/v1/admin/addCoupon', ['code' => 'WRONG', 'type' => 'percentage', 'value' => 101])->assertStatus(422);
        $this->postJson('/api/v1/admin/addCoupon', ['code' => 'ZERO', 'type' => 'fixed', 'value' => 0])->assertStatus(422);
        $this->postJson('/api/v1/admin/addCoupon', ['code' => 'FINE', 'type' => 'fixed', 'value' => 5000])->assertCreated();
        $this->putJson('/api/v1/admin/updateCoupon/'.Coupon::where('code', 'FINE')->value('id'), ['type' => 'percentage'])->assertStatus(422);
    }
}
