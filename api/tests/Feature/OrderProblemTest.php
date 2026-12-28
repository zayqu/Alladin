<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderProblemTest extends TestCase
{
    use RefreshDatabase;

    private function order(User $user, string $status): array
    {
        $order = Order::create([
            'order_number' => 'ALL-'.$status.$user->id, 'user_id' => $user->id, 'customer_name' => 'Buyer', 'customer_phone' => '+255712345678',
            'shipping_address_line1' => 'Plot 1', 'shipping_city' => 'Arusha', 'shipping_country' => 'Tanzania', 'payment_method' => 'manual_transfer',
            'payment_status' => 'paid', 'order_status' => $status, 'subtotal_tzs' => 100, 'shipping_fee_tzs' => 0, 'discount_tzs' => 0, 'total_tzs' => 100,
        ]);
        $category = DB::table('categories')->insertGetId(['name' => 'Chairs', 'slug' => 'c'.$order->id, 'is_active' => true]);
        $chair = Product::create(['category_id' => $category, 'name' => 'Oval Chair', 'slug' => 'oval'.$order->id, 'price' => 10, 'currency_code' => 'TZS', 'stock_quantity' => 10, 'status' => 'active']);
        $item = OrderItem::create(['order_id' => $order->id, 'product_id' => $chair->id, 'product_name' => 'Oval Chair (Gold)', 'sku' => '', 'quantity' => 10, 'unit_price_tzs' => 10, 'line_total_tzs' => 100]);

        return [$order->id, $item->id];
    }

    public function test_a_customer_reports_a_problem_once_and_sees_the_answer_but_not_the_notes(): void
    {
        $this->seed(RoleSeeder::class);
        Sanctum::actingAs($user = User::factory()->create());
        [$order, $item] = $this->order($user, 'delivered');
        $report = ['order_item_id' => $item, 'reason' => 'Damaged', 'quantity' => 3, 'details' => 'The legs are bent'];

        $this->postJson("/api/v1/customer/reportProblem/{$order}", ['quantity' => 11] + $report)->assertStatus(422);
        $this->postJson("/api/v1/customer/reportProblem/{$order}", ['reason' => 'x'] + $report)->assertStatus(422);
        $this->postJson("/api/v1/customer/reportProblem/{$order}", $report)->assertCreated()
            ->assertJsonPath('problems.0.reason', 'Damaged, 3 of 10 pieces: The legs are bent');
        $this->postJson("/api/v1/customer/reportProblem/{$order}", $report)->assertStatus(422);

        DB::table('order_returns')->update(['status' => 'approved', 'admin_notes' => 'private']);
        $this->getJson("/api/v1/customer/getMyOrder/{$order}")->assertOk()
            ->assertJsonPath('problems.0.status', 'approved')->assertDontSee('private');
    }

    public function test_only_the_buyer_and_only_after_shipping(): void
    {
        $this->seed(RoleSeeder::class);
        $user = User::factory()->create();
        [$early, $earlyItem] = $this->order($user, 'processing');
        [$order, $item] = $this->order($user, 'shipped');
        $report = ['reason' => 'Damaged', 'quantity' => 1, 'details' => 'The legs are bent'];

        $this->postJson("/api/v1/customer/reportProblem/{$order}", $report)->assertUnauthorized();
        Sanctum::actingAs($user);
        $this->postJson("/api/v1/customer/reportProblem/{$early}", $report + ['order_item_id' => $earlyItem])->assertStatus(422);
        $this->postJson("/api/v1/customer/reportProblem/{$order}", $report + ['order_item_id' => $earlyItem])->assertStatus(422);
        Sanctum::actingAs(User::factory()->create());
        $this->postJson("/api/v1/customer/reportProblem/{$order}", $report + ['order_item_id' => $item])->assertNotFound();
        $this->assertSame(0, DB::table('order_returns')->count());
    }

    public function test_every_line_has_its_own_reports_and_never_more_than_was_received(): void
    {
        $this->seed(RoleSeeder::class);
        Sanctum::actingAs($user = User::factory()->create());
        [$order, $first] = $this->order($user, 'delivered');
        // Another design with the very same name.
        $second = OrderItem::create(['order_id' => $order, 'product_id' => OrderItem::find($first)->product_id, 'product_name' => 'Oval Chair (Gold)', 'sku' => '', 'quantity' => 5, 'unit_price_tzs' => 20, 'line_total_tzs' => 100])->id;
        $report = fn (int $item, int $quantity) => $this->postJson("/api/v1/customer/reportProblem/{$order}", ['order_item_id' => $item, 'reason' => 'Damaged', 'quantity' => $quantity, 'details' => 'The legs are bent']);

        $report($first, 6)->assertCreated();
        $report($second, 5)->assertCreated()->assertJsonPath('problems.0.order_item_id', $second);
        $report($first, 1)->assertStatus(422);
        DB::table('order_returns')->where('order_item_id', $first)->update(['status' => 'completed']);
        $report($first, 5)->assertStatus(422)->assertJsonPath('error', 'You already reported some of these. You can report 4 more.');
        $report($first, 4)->assertCreated();
        // What was not accepted does not count.
        DB::table('order_returns')->where('order_item_id', $second)->update(['status' => 'rejected']);
        $report($second, 5)->assertCreated();
        $this->assertSame([6, 5, 4, 5], DB::table('order_returns')->orderBy('id')->pluck('quantity')->map(fn ($q) => (int) $q)->all());
    }
}
