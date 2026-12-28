<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SalesReportTest extends TestCase
{
    use RefreshDatabase;

    private function report(string $period = '30d'): array
    {
        return $this->getJson("/api/v1/admin/getSalesReport?period={$period}&timezone=Africa/Nairobi")->assertOk()->json();
    }

    private function order(string $number, int $total): Order
    {
        return Order::create(['order_number' => $number, 'customer_name' => 'Asha', 'customer_phone' => '+255712000000', 'shipping_address_line1' => 'Street 1', 'shipping_city' => 'City', 'payment_method' => 'manual_transfer', 'payment_status' => 'pending', 'order_status' => 'pending_payment', 'subtotal_tzs' => $total, 'shipping_fee_tzs' => 0, 'total_tzs' => $total]);
    }

    public function test_money_stays_in_the_month_it_came_and_went_back(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class]);
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());

        $this->travelTo('2026-11-30 10:00:00');
        $order = $this->order('ALL-1', 600000);
        $this->travelTo('2026-12-01 10:00:00');
        $order->update(['payment_status' => 'paid']);
        DB::table('order_shipping_quotes')->insert(['order_id' => $order->id, 'amount_tzs' => 90000, 'received_tzs' => 91000, 'status' => 'paid', 'refund' => 'returned', 'paid_at' => '2026-12-03 10:00:00', 'valid_until' => '2026-12-20', 'created_at' => now(), 'updated_at' => now()]);
        $this->travelTo('2026-12-05 10:00:00');
        $order->update(['payment_status' => 'refunded']);

        $this->travelTo('2026-12-06 10:00:00');
        $december = $this->report()['kpis'];
        $this->assertEquals([600000, 1, 691000, 91000], [$december['total_revenue_tzs'], $december['total_orders'], $december['refunds_tzs'], $december['shipping_tzs']]);

        // Somebody edits the order in January: nothing moves.
        $this->travelTo('2027-01-20 10:00:00');
        $order->update(['shipping_notes' => 'Called']);
        $january = $this->report()['kpis'];
        $this->assertEquals([0, 0], [$january['total_revenue_tzs'], $january['refunds_tzs']]);
        $quarter = $this->report('90d');
        $this->assertEquals([600000, 691000], [$quarter['kpis']['total_revenue_tzs'], $quarter['kpis']['refunds_tzs']]);
        $this->assertSame('Dec 1', $quarter['chart'][0]['label']);
    }

    public function test_seven_days_are_seven_days_on_the_clock_of_the_person_who_looks(): void
    {
        $this->seed([RoleSeeder::class, AdminUserSeeder::class]);
        Sanctum::actingAs(User::where('email', 'admin@alladin.store')->firstOrFail());
        // 21:30 UTC on the 21st is already the 22nd in Nairobi: the first of the seven days up to the 28th.
        foreach (['2026-12-21 20:59:00' => 1000, '2026-12-21 21:30:00' => 20000, '2026-12-28 09:00:00' => 300000] as $time => $total) {
            $this->travelTo($time);
            $this->order('ALL-'.$total, $total)->update(['payment_status' => 'paid']);
        }
        $report = $this->report('7d');
        $this->assertEquals(320000, $report['kpis']['total_revenue_tzs']);
        $this->assertSame(['Dec 22', 'Dec 28'], array_column($report['chart'], 'label'));
        // The one before belongs to the seven days before, so the change is counted from it.
        $this->assertGreaterThan(100, $report['kpis']['total_revenue_change_pct']);
    }
}
