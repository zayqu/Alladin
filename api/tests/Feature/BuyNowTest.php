<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderPaymentFulfillmentService;
use App\Support\MoneyConverter;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class BuyNowTest extends TestCase
{
    use RefreshDatabase;

    private const DELIVERY = [
        'customer_name' => 'Buyer Person', 'customer_phone' => '+255712345678', 'shipping_address_line1' => 'Plot 1 Samora Avenue',
        'shipping_city' => 'Dar es Salaam', 'shipping_region' => 'Dar es Salaam', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
    ];

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
        DB::table('categories')->insert(['id' => 1, 'name' => 'Chairs', 'slug' => 'chairs', 'is_active' => true]);
        DB::table('payment_gateways')->updateOrInsert(['provider_code' => 'manual_transfer'], ['display_name' => 'Bank transfer', 'instructions' => 'Pay here', 'is_active' => true, 'mode' => 'live']);
        MoneyConverter::clearCache();
        Sanctum::actingAs(User::factory()->create());
    }

    protected function tearDown(): void
    {
        MoneyConverter::clearCache();
        parent::tearDown();
    }

    private function chair(string $name, array $colors = [], array $extra = []): Product
    {
        $chair = Product::create($extra + ['category_id' => 1, 'name' => $name, 'slug' => strtolower($name), 'price' => 1000, 'currency_code' => 'TZS', 'stock_quantity' => 100, 'minimum_order_quantity' => 10, 'status' => 'active']);
        foreach ($colors as $n => $color) {
            DB::table('product_images')->insert(['product_id' => $chair->id, 'path' => "p/$name$n.jpg", 'color' => $color, 'sort_order' => $n, 'is_primary' => $n === 0]);
        }

        return $chair;
    }

    private function currency(string $code, float $rate, int $decimals): int
    {
        DB::table('currencies')->updateOrInsert(['code' => $code], ['name' => $code, 'symbol' => $code, 'rate_to_tzs' => $rate, 'decimal_places' => $decimals, 'is_active' => true, 'deleted_at' => null]);
        MoneyConverter::clearCache();

        return (int) DB::table('currencies')->where('code', $code)->value('id');
    }

    /** @return array<string, int> */
    private function cart(): array
    {
        return collect($this->postJson('/api/v1/getCart')->assertOk()->json('items'))->pluck('quantity', 'product_name')->all();
    }

    public function test_buy_now_orders_only_the_chosen_product_and_leaves_the_cart_alone(): void
    {
        $a = $this->chair('Alpha');
        $b = $this->chair('Beta', ['Gold', 'Silver']);
        $this->postJson('/api/v1/addCartItem', ['product_id' => $a->id, 'quantity' => 12])->assertOk();
        $this->postJson('/api/v1/addCartItem', ['product_id' => $b->id, 'color' => 'Gold', 'quantity' => 40])->assertOk();
        $before = ['Alpha' => 12, 'Beta (Gold)' => 40];

        $chosen = [['product_id' => $b->id, 'color' => 'gold', 'quantity' => 6], ['product_id' => $b->id, 'color' => 'Silver', 'quantity' => 4]];
        $this->postJson('/api/v1/getBuyNow', ['items' => $chosen])->assertOk()->assertJsonCount(2, 'items')
            ->assertJsonPath('items.0.product_name', 'Beta (Gold)')->assertJsonPath('items.0.quantity', 6)->assertJsonPath('items.0.price_tzs', 1000);
        $this->assertSame($before, $this->cart());

        $id = $this->postJson('/api/v1/checkout', self::DELIVERY + ['items' => $chosen])->assertCreated()->json('order.id');
        $order = Order::findOrFail($id);
        $this->assertSame(['Beta (Gold)' => 6, 'Beta (Silver)' => 4], $order->items()->pluck('quantity', 'product_name')->map(fn ($q) => (int) $q)->all());
        $this->assertEquals(10000, $order->total_tzs);
        $this->assertSame($before, $this->cart());

        app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order);
        $this->assertSame($before, $this->cart());
    }

    public function test_too_few_unknown_or_sold_out_pieces_are_refused(): void
    {
        $b = $this->chair('Beta', ['Gold', 'Silver'], ['stock_quantity' => 15]);
        $draft = $this->chair('Draft', [], ['status' => 'draft']);
        $gold = fn (int $quantity) => ['items' => [['product_id' => $b->id, 'color' => 'Gold', 'quantity' => $quantity]]];

        foreach (['getBuyNow' => [], 'checkout' => self::DELIVERY] as $route => $details) {
            $this->postJson("/api/v1/$route", $details + $gold(9))->assertStatus(422)->assertJsonPath('code', 'minimum_order_quantity');
            $this->postJson("/api/v1/$route", $details + $gold(16))->assertStatus(422);
            $this->postJson("/api/v1/$route", $details + ['items' => [['product_id' => $b->id, 'color' => 'Pink', 'quantity' => 10]]])->assertStatus(422);
            $this->postJson("/api/v1/$route", $details + ['items' => [['product_id' => $draft->id, 'quantity' => 10]]])->assertStatus(422);
        }
        $this->assertSame(0, Order::count());
    }

    public function test_an_order_from_the_cart_takes_out_only_what_was_ordered(): void
    {
        $a = $this->chair('Alpha');
        $b = $this->chair('Beta');
        $this->postJson('/api/v1/addCartItem', ['product_id' => $a->id, 'quantity' => 10])->assertOk();
        $order = Order::findOrFail($this->postJson('/api/v1/checkout', self::DELIVERY)->assertCreated()->json('order.id'));
        $this->assertSame([], $this->cart());

        // Alpha goes back into the cart on the same line. Paying the first order must not take it out again.
        $this->postJson('/api/v1/addCartItem', ['product_id' => $a->id, 'quantity' => 11])->assertOk();
        $this->postJson('/api/v1/addCartItem', ['product_id' => $b->id, 'quantity' => 10])->assertOk();
        $this->assertSame(1, CartItem::withTrashed()->where('product_id', $a->id)->count());
        app(OrderPaymentFulfillmentService::class)->fulfillPaidOrder($order);
        $this->assertSame(['Alpha' => 11, 'Beta' => 10], $this->cart());
    }

    public static function currencies(): array
    {
        // 22.77 dollars is 64,823.913 shillings: seen as 64,824. In Kenya it is 2,936.9…: seen as 2,937.
        return ['shillings' => ['TZS', 1, 0, 64824], 'dollars' => ['USD', 2846.9, 2, 22.77], 'Kenya' => ['KES', 22.072, 0, 2937]];
    }

    #[DataProvider('currencies')]
    public function test_every_total_is_the_price_shown_times_the_quantity(string $code, float $rate, int $decimals, float $shown): void
    {
        $this->currency('USD', 2846.9, 2);
        $currency = $this->currency($code, $rate, $decimals);
        $chair = $this->chair('Oval', ['Gold', 'Silver'], ['price' => 22.77, 'currency_code' => 'USD', 'minimum_order_quantity' => 1]);
        $total = function (array $lines, string $route) use ($chair, $currency, $rate, $decimals) {
            if ($route === 'getCart') {
                CartItem::query()->forceDelete();
                foreach ($lines as $color => $quantity) {
                    $this->postJson('/api/v1/addCartItem', ['product_id' => $chair->id, 'color' => $color, 'quantity' => $quantity, 'currency_id' => $currency])->assertOk();
                }
            }
            $items = collect($lines)->map(fn ($quantity, $color) => ['product_id' => $chair->id, 'color' => $color, 'quantity' => $quantity])->values()->all();
            $rows = $this->postJson("/api/v1/$route", ['currency_id' => $currency, 'items' => $items])->assertOk()->json('items');

            return round(collect($rows)->sum(fn ($row) => $row['price_tzs'] * $row['quantity']) / $rate, $decimals);
        };

        foreach ([['Gold' => 1], ['Gold' => 9], ['Gold' => 10], ['Gold' => 6, 'Silver' => 4], ['Gold' => 100]] as $lines) {
            foreach (['getBuyNow', 'getCart'] as $route) {
                $this->assertEquals(round($shown * array_sum($lines), $decimals), $total($lines, $route), "$code $route ".json_encode($lines));
            }
        }
    }
}
