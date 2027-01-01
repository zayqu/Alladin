<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\User;
use Database\Seeders\AdminPermissionSeeder;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** FB-076 and FB-083: returns and supplier orders follow what was really bought and what really arrived. */
class ReturnsAndSuppliesTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private Product $chair;

    private Product $table;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, AdminUserSeeder::class, AdminPermissionSeeder::class]);
        $this->customer = User::factory()->create();
        $category = DB::table('categories')->insertGetId(['name' => 'C', 'slug' => 'c', 'is_active' => true]);
        [$this->chair, $this->table] = array_map(fn ($name) => Product::create(['category_id' => $category, 'name' => $name, 'slug' => strtolower($name), 'price' => 10, 'currency_code' => 'TZS', 'stock_quantity' => 5, 'status' => 'active']), ['Chair', 'Table']);
    }

    private function staff(string $method, string $path, array $data = []): TestResponse
    {
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());

        return $this->json($method, '/api/v1/admin/'.$path, $data);
    }

    /** @return array{0: Order, 1: int, 2: int} the order, its gold line (10 pieces) and its white line (4 pieces) */
    private function order(string $status): array
    {
        $order = Order::create([
            'order_number' => 'ALL-'.uniqid(), 'user_id' => $this->customer->id, 'customer_name' => 'B', 'customer_phone' => '1', 'shipping_address_line1' => 'x', 'shipping_city' => 'y',
            'payment_method' => 'manual_transfer', 'payment_status' => 'paid', 'order_status' => $status, 'subtotal_tzs' => 140, 'total_tzs' => 140,
        ]);
        $line = fn (string $colour, int $pieces) => OrderItem::create(['order_id' => $order->id, 'product_id' => $this->chair->id, 'product_name' => "Chair ({$colour})", 'color' => $colour, 'sku' => '', 'quantity' => $pieces, 'unit_price_tzs' => 10, 'line_total_tzs' => 10 * $pieces])->id;

        return [$order, $line('Gold', 10), $line('White', 4)];
    }

    public function test_staff_and_customer_returns_share_the_same_limits(): void
    {
        [$order, $gold, $white] = $this->order('delivered');
        [$other, $foreign] = $this->order('delivered');
        $add = fn (array $more) => $this->staff('POST', 'addReturn', $more + ['order_id' => $order->id, 'order_item_id' => $gold, 'quantity' => 6, 'reason' => 'Bent legs']);

        $add(['order_item_id' => $foreign])->assertStatus(422);
        $add(['order_item_id' => null])->assertStatus(422);
        $add(['quantity' => 0])->assertStatus(422);
        $add(['quantity' => 11])->assertStatus(422);
        $id = $add([])->assertCreated()->json('id');
        $this->assertDatabaseHas('order_returns', ['id' => $id, 'order_item_id' => $gold, 'product_id' => $this->chair->id, 'product_name' => 'Chair (Gold)', 'quantity' => 6]);

        // Six of ten are taken, whoever reports the next ones. Another colour has its own count.
        $add(['quantity' => 5])->assertStatus(422);
        $second = $add(['quantity' => 4])->assertCreated()->json('id');
        $add(['order_item_id' => $white, 'quantity' => 4])->assertCreated();
        $report = ['order_item_id' => $gold, 'reason' => 'Damaged', 'quantity' => 1, 'details' => 'The legs are bent'];
        Sanctum::actingAs($this->customer);
        $this->postJson("/api/v1/customer/reportProblem/{$order->id}", $report)->assertStatus(422);

        // A refused return frees its pieces; taking it back needs them to be free still.
        $this->staff('PUT', "updateReturn/{$second}", ['status' => 'rejected'])->assertOk();
        Sanctum::actingAs($this->customer);
        $this->postJson("/api/v1/customer/reportProblem/{$order->id}", $report)->assertStatus(422);
        $this->staff('PUT', "updateReturn/{$id}", ['status' => 'approved'])->assertOk();
        Sanctum::actingAs($this->customer);
        $this->postJson("/api/v1/customer/reportProblem/{$order->id}", $report)->assertCreated();
        $this->staff('PUT', "updateReturn/{$second}", ['status' => 'pending'])->assertStatus(422);
        $this->staff('PUT', "updateReturn/{$id}", ['quantity' => 10])->assertStatus(422);
        $this->staff('PUT', "updateReturn/{$id}", ['quantity' => 9])->assertOk();

        // The product of a return never changes, and the stock only changes by hand.
        $this->staff('PUT', "updateReturn/{$id}", ['product_id' => $this->table->id, 'reason' => 'Still bent'])->assertOk();
        $this->assertSame([$this->chair->id, 5], [DB::table('order_returns')->where('id', $id)->value('product_id'), $this->chair->fresh()->stock_quantity]);
        $this->staff('GET', "getOrder/{$order->id}")->assertOk();
        $this->assertDatabaseHas('order_activity_logs', ['order_id' => $order->id, 'activity_type' => 'return', 'new_value' => 'approved', 'show_to_customer' => false]);
        $this->staff('DELETE', "deleteReturn/{$id}")->assertOk();
        $this->assertDatabaseHas('order_activity_logs', ['order_id' => $order->id, 'activity_type' => 'return', 'new_value' => 'deleted']);
    }

    public function test_goods_that_have_not_left_cannot_come_back(): void
    {
        [$order, $gold] = $this->order('processing');
        $this->staff('POST', 'addReturn', ['order_id' => $order->id, 'order_item_id' => $gold, 'quantity' => 1, 'reason' => 'x'])->assertStatus(422);
        $this->assertSame(0, DB::table('order_returns')->count());
    }

    public function test_an_old_return_without_a_line_can_still_be_answered(): void
    {
        [$order] = $this->order('delivered');
        $id = DB::table('order_returns')->insertGetId(['order_id' => $order->id, 'status' => 'pending', 'reason' => 'old', 'created_at' => now()]);
        $this->staff('PUT', "updateReturn/{$id}", ['status' => 'approved', 'quantity' => 3])->assertOk();
        $this->assertDatabaseHas('order_returns', ['id' => $id, 'status' => 'approved', 'quantity' => null]);
    }

    private function supplies(array $more = []): TestResponse
    {
        $supplier = DB::table('suppliers')->insertGetId(['company_name' => 'Factory '.uniqid(), 'is_active' => true]);

        return $this->staff('POST', 'addPurchaseOrder', $more + ['supplier_id' => $supplier, 'status' => 'ordered', 'items' => [
            ['product_id' => $this->chair->id, 'quantity_ordered' => 10, 'unit_cost_tzs' => 4], ['product_id' => $this->table->id, 'quantity_ordered' => 2, 'unit_cost_tzs' => 9],
        ]]);
    }

    public function test_a_supplier_order_is_received_only_by_counted_pieces(): void
    {
        foreach (['received', 'partial', 'cancelled', 'closed'] as $status) {
            $this->supplies(['status' => $status])->assertStatus(422);
        }
        $closed = DB::table('suppliers')->insertGetId(['company_name' => 'Gone', 'is_active' => false]);
        $this->supplies(['supplier_id' => $closed])->assertStatus(422);

        $store = DB::table('warehouses')->insertGetId(['code' => 'W1', 'name' => 'Store', 'is_active' => true]);
        $id = $this->supplies(['warehouse_id' => $store])->assertCreated()->json('purchase_order.id');
        $this->staff('PUT', "updatePurchaseOrder/{$id}", ['notes' => 'x'])->assertStatus(422);
        [$chairs, $tables] = PurchaseOrderItem::where('purchase_order_id', $id)->orderBy('id')->pluck('id')->all();
        $line = fn (int $item, int $before, int $arrived) => ['id' => $item, 'before' => $before, 'arrived' => $arrived];
        $receive = fn (array $lines, bool $shop = true) => $this->staff('POST', "receivePurchaseOrder/{$id}", ['lines' => $lines, 'add_to_stock' => $shop]);

        $receive([$line($chairs, 0, 0)])->assertStatus(422);
        $receive([$line($chairs, 0, 11)])->assertStatus(422);
        $receive([$line(999, 0, 1)])->assertStatus(422);
        $receive([$line($chairs, 0, 6)])->assertOk()->assertJsonPath('purchase_order.status', 'partial');
        // The same delivery sent twice is not counted twice.
        $receive([$line($chairs, 0, 6)])->assertStatus(422);
        $this->assertSame([11, 6], [$this->chair->fresh()->stock_quantity, (int) DB::table('warehouse_product')->value('quantity')]);
        $this->staff('DELETE', "deletePurchaseOrder/{$id}")->assertStatus(422);
        $this->staff('POST', 'deletePurchaseOrdersBatch', ['purchase_order_ids' => [$id]])->assertOk()->assertJsonPath('deleted_count', 0);

        $receive([$line($chairs, 6, 4), $line($tables, 0, 2)], false)->assertOk()->assertJsonPath('purchase_order.status', 'received');
        $this->assertSame([11, 5], [$this->chair->fresh()->stock_quantity, $this->table->fresh()->stock_quantity]);
        $this->assertNotNull(PurchaseOrder::find($id)->received_at);
        $receive([$line($chairs, 10, 1)])->assertStatus(422);
        $this->staff('POST', "endPurchaseOrder/{$id}")->assertStatus(422);
    }

    public function test_a_supplier_order_can_end_before_everything_came(): void
    {
        $id = $this->supplies()->json('purchase_order.id');
        $this->staff('POST', "endPurchaseOrder/{$id}")->assertOk()->assertJsonPath('purchase_order.status', 'cancelled');
        $item = PurchaseOrderItem::where('purchase_order_id', $id)->value('id');
        $this->staff('POST', "receivePurchaseOrder/{$id}", ['lines' => [['id' => $item, 'before' => 0, 'arrived' => 1]], 'add_to_stock' => true])->assertStatus(422);
        $this->staff('DELETE', "deletePurchaseOrder/{$id}")->assertOk();

        $id = $this->supplies()->json('purchase_order.id');
        $item = PurchaseOrderItem::where('purchase_order_id', $id)->value('id');
        $this->staff('POST', "receivePurchaseOrder/{$id}", ['lines' => [['id' => $item, 'before' => 0, 'arrived' => 1]], 'add_to_stock' => false])->assertOk();
        $this->staff('POST', "endPurchaseOrder/{$id}")->assertOk()->assertJsonPath('purchase_order.status', 'closed');

        $draft = $this->supplies(['status' => 'draft'])->json('purchase_order.id');
        $this->staff('POST', "receivePurchaseOrder/{$draft}", ['lines' => [['id' => 1, 'before' => 0, 'arrived' => 1]], 'add_to_stock' => true])->assertStatus(422);
        $this->staff('PUT', "updatePurchaseOrder/{$draft}", ['status' => 'ordered'])->assertOk();
    }
}
