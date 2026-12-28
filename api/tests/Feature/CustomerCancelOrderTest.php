<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CustomerCancelOrderTest extends TestCase
{
    use RefreshDatabase;

    private function customer(string $email): User
    {
        $role = DB::table('roles')->where('name', 'customer')->value('id') ?? DB::table('roles')->insertGetId(['name' => 'customer']);

        return User::create(['name' => 'U', 'email' => $email, 'password' => 'secret123', 'role_id' => $role]);
    }

    public function test_only_the_buyer_can_cancel_and_only_before_paying(): void
    {
        DB::table('payment_gateways')->where('provider_code', 'manual_transfer')->update(['is_active' => true, 'instructions' => 'Bank']);
        $category = DB::table('categories')->insertGetId(['name' => 'C', 'slug' => 'c', 'sort_order' => 0, 'is_active' => true]);
        $product = DB::table('products')->insertGetId([
            'category_id' => $category, 'name' => 'Lamp', 'slug' => 'lamp', 'price' => 10000, 'currency_code' => 'TZS',
            'stock_quantity' => 50, 'status' => 'active', 'sort_order' => 0,
        ]);
        $buyer = $this->customer('buyer@example.com');
        $order = function () use ($buyer, $product): Order {
            Sanctum::actingAs($buyer);
            $this->postJson('/api/v1/addCartItem', ['product_id' => $product, 'quantity' => 2])->assertOk();
            $this->postJson('/api/v1/checkout', [
                'customer_name' => 'Buyer', 'customer_phone' => '712345678', 'shipping_address_line1' => 'Plot 12',
                'shipping_city' => 'London', 'shipping_country' => 'United Kingdom', 'payment_method' => 'manual_transfer',
            ])->assertSuccessful();

            return Order::latest('id')->firstOrFail();
        };

        $first = $order();
        Sanctum::actingAs($this->customer('other@example.com'));
        $this->postJson("/api/v1/orders/{$first->id}/cancel")->assertNotFound();

        Sanctum::actingAs($buyer);
        $this->postJson("/api/v1/orders/{$first->id}/cancel")->assertOk();
        $this->assertSame('cancelled', $first->fresh()->order_status);
        $this->assertSame(50, (int) DB::table('products')->where('id', $product)->value('stock_quantity'));
        $this->getJson("/api/v1/customer/getMyOrder/{$first->id}")->assertOk()
            ->assertJsonPath('order.payment_instructions', null)
            ->assertJsonPath('activities.0.detail', 'Cancelled by the customer');
        $this->postJson("/api/v1/orders/{$first->id}/pay", ['payment_method' => 'manual_transfer'])->assertUnprocessable();
        $this->postJson("/api/v1/orders/{$first->id}/cancel")->assertUnprocessable();

        $paid = $order();
        $paid->update(['payment_status' => 'paid', 'order_status' => 'awaiting_fulfillment']);
        $this->postJson("/api/v1/orders/{$paid->id}/cancel")->assertUnprocessable();
        $this->assertSame('awaiting_fulfillment', $paid->fresh()->order_status);
    }
}
