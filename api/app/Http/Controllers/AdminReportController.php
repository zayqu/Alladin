<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AdminReportController extends Controller
{
    /**
     * Whole days on the clock of the person who looks: "7d" is today and the six days before, and the period it is
     * compared with is exactly as long.
     *
     * @return array{0:string,1:Carbon,2:Carbon,3:Carbon,4:Carbon}
     */
    private function parsePeriod(Request $request): array
    {
        $period = $request->input('period', '30d');
        $today = Carbon::now($this->clock($request))->startOfDay();
        $months = $period === '12m' ? 12 : 0;
        $days = ['7d' => 7, '90d' => 90][$period] ?? 30;
        $back = fn (Carbon $from) => $months ? $from->copy()->subMonthsNoOverflow($months) : $from->copy()->subDays($days);
        $after = $today->copy()->addDay();
        $start = $back($after);
        $prevStart = $back($start);

        return [$period, $start->copy()->utc(), $after->copy()->subSecond()->utc(), $prevStart->utc(), $start->copy()->subSecond()->utc()];
    }

    private function clock(Request $request): string
    {
        $zone = (string) $request->input('timezone');

        return in_array($zone, \DateTimeZone::listIdentifiers(\DateTimeZone::ALL_WITH_BC), true) ? $zone : (string) config('app.timezone');
    }

    private function pctChange(float $cur, float $prev): float
    {
        if ($prev <= 0.0) {
            return $cur > 0 ? 100.0 : 0.0;
        }

        return round((($cur - $prev) / $prev) * 100, 1);
    }

    /** Orders refunded in this period, and shipping money that went back with them. */
    private function refundsSumTz(Carbon $start, Carbon $end): float
    {
        $shipping = DB::table('order_shipping_quotes as q')->join('orders as o', 'o.id', '=', 'q.order_id')
            ->whereNull('o.deleted_at')->where('q.refund', 'returned')->whereBetween('o.refunded_at', [$start, $end])
            ->sum(DB::raw('COALESCE(q.received_tzs, q.amount_tzs)'));

        return (float) DB::table('orders')->whereNull('deleted_at')->whereBetween('refunded_at', [$start, $end])->sum('total_tzs') + (float) $shipping;
    }

    /** Shipping that customers paid apart from the goods. */
    private function shippingSumTz(Carbon $start, Carbon $end): float
    {
        return (float) DB::table('order_shipping_quotes as q')->join('orders as o', 'o.id', '=', 'q.order_id')
            ->whereNull('o.deleted_at')->where('q.status', 'paid')->whereBetween('q.paid_at', [$start, $end])
            ->sum(DB::raw('COALESCE(q.received_tzs, q.amount_tzs)'));
    }

    private function paymentMethodUi(string $paymentMethod): array
    {
        if ($paymentMethod === 'cash_on_delivery') {
            return ['method' => 'cash', 'label' => 'Cash on delivery'];
        }
        if ($paymentMethod === 'manual_transfer') {
            return ['method' => 'cash', 'label' => 'Manual transfer (M-Pesa / bank)'];
        }

        return ['method' => 'credit_card', 'label' => match (true) {
            $paymentMethod === 'azampay' => 'AzamPay',
            $paymentMethod === 'paypal' => 'PayPal',
            $paymentMethod === 'selcom' => 'Selcom',
            default => ucfirst(str_replace('_', ' ', $paymentMethod)),
        }];
    }

    public function getSalesReport(Request $request)
    {
        try {
            [, $start, $end, $prevStart, $prevEnd] = $this->parsePeriod($request);

            $revCur = (float) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('paid_at', [$start, $end])
                ->sum('total_tzs');

            $ordersCur = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('paid_at', [$start, $end])
                ->count();

            $revPrev = (float) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('paid_at', [$prevStart, $prevEnd])
                ->sum('total_tzs');

            $ordersPrev = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('paid_at', [$prevStart, $prevEnd])
                ->count();

            $avgCur = $ordersCur > 0 ? round($revCur / $ordersCur, 2) : 0.0;
            $avgPrev = $ordersPrev > 0 ? round($revPrev / $ordersPrev, 2) : 0.0;

            $refundsCur = $this->refundsSumTz($start, $end);
            $refundsPrev = $this->refundsSumTz($prevStart, $prevEnd);

            $clock = $this->clock($request);
            $chartData = DB::table('orders')->whereNull('deleted_at')->whereBetween('paid_at', [$start, $end])->orderBy('paid_at')->get(['paid_at', 'total_tzs'])
                ->groupBy(fn ($row) => Carbon::parse($row->paid_at, 'UTC')->setTimezone($clock)->toDateString())
                ->map(fn ($rows, $day) => ['label' => Carbon::parse($day)->format('M j'), 'revenue_tzs' => (float) $rows->sum('total_tzs')])
                ->values();

            $categoryRows = DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->join('products as p', 'oi.product_id', '=', 'p.id')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->whereNull('p.deleted_at')
                ->whereBetween('ord.paid_at', [$start, $end])
                ->groupBy('c.id', 'c.name')
                ->selectRaw('c.name as category_name, SUM(oi.line_total_tzs) as revenue_tzs, SUM(oi.quantity) as units_sold, COUNT(DISTINCT ord.id) as orders_count')
                ->orderByDesc('revenue_tzs')
                ->get();

            $totalCatRev = $categoryRows->sum(fn ($r) => (float) $r->revenue_tzs);
            $categorySales = [];
            foreach ($categoryRows as $row) {
                $rev = (float) $row->revenue_tzs;
                $pct = $totalCatRev > 0 ? round(($rev / $totalCatRev) * 100, 1) : 0.0;
                $categorySales[] = [
                    'name' => $row->category_name,
                    'revenue_tzs' => $rev,
                    'percent' => $pct,
                    'orders' => (int) $row->orders_count,
                    'units_sold' => (int) $row->units_sold,
                ];
            }

            $recentOrders = DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('paid_at', [$start, $end])
                ->orderByDesc('paid_at')
                ->limit(10)
                ->select('id', 'order_number', 'customer_name', 'paid_at', 'total_tzs', 'order_status')
                ->get()
                ->map(fn ($o) => [
                    'id' => $o->id,
                    'order_number' => $o->order_number,
                    'customer_name' => $o->customer_name,
                    'created_at' => $o->paid_at,
                    'total_tzs' => (float) $o->total_tzs,
                    'order_status' => $o->order_status,
                ]);

            $pmRows = DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('paid_at', [$start, $end])
                ->groupBy('payment_method')
                ->selectRaw('payment_method, COUNT(*) as cnt')
                ->orderByDesc('cnt')
                ->get();

            $totalPm = $pmRows->sum(fn ($r) => (int) $r->cnt);
            $paymentMethods = [];
            foreach ($pmRows as $row) {
                $ui = $this->paymentMethodUi($row->payment_method);
                $cnt = (int) $row->cnt;
                $paymentMethods[] = [
                    'payment_method' => $row->payment_method,
                    'ui_method' => $ui['method'],
                    'label' => $ui['label'],
                    'count' => $cnt,
                    'percent' => $totalPm > 0 ? round(($cnt / $totalPm) * 100, 1) : 0.0,
                ];
            }

            return response()->json([
                'message' => 'Sales report',
                'period' => $request->input('period', '30d'),
                'kpis' => [
                    'total_revenue_tzs' => $revCur,
                    'total_orders' => $ordersCur,
                    'avg_order_value_tzs' => $avgCur,
                    'refunds_tzs' => $refundsCur,
                    'shipping_tzs' => $this->shippingSumTz($start, $end),
                    'total_revenue_change_pct' => $this->pctChange($revCur, $revPrev),
                    'total_orders_change_pct' => $this->pctChange((float) $ordersCur, (float) $ordersPrev),
                    'avg_order_value_change_pct' => $this->pctChange($avgCur, $avgPrev),
                    'refunds_change_pct' => $this->pctChange($refundsCur, $refundsPrev),
                ],
                'chart' => $chartData,
                'category_sales' => $categorySales,
                'recent_orders' => $recentOrders,
                'payment_methods' => $paymentMethods,
            ], 200);
        } catch (Exception $e) {
            Log::error('getSalesReport: '.$e->getMessage());

            return response()->json(['error' => 'Error building sales report'], 500);
        }
    }

    public function getProductsReport(Request $request)
    {
        try {
            [, $start, $end, $prevStart, $prevEnd] = $this->parsePeriod($request);

            $totalProducts = (int) DB::table('products')->whereNull('deleted_at')->count();

            $productsCreatedCur = (int) DB::table('products')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$start, $end])
                ->count();

            $productsCreatedPrev = (int) DB::table('products')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$prevStart, $prevEnd])
                ->count();

            $unitsSoldCur = (int) DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->where('ord.payment_status', 'paid')
                ->whereBetween('ord.paid_at', [$start, $end])
                ->sum('oi.quantity');

            $unitsSoldPrev = (int) DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->where('ord.payment_status', 'paid')
                ->whereBetween('ord.paid_at', [$prevStart, $prevEnd])
                ->sum('oi.quantity');

            $lowStock = (int) DB::table('products')
                ->whereNull('deleted_at')
                ->where('status', 'active')
                ->where('stock_quantity', '>', 0)
                ->where('stock_quantity', '<=', 5)
                ->count();

            $outStock = (int) DB::table('products')
                ->whereNull('deleted_at')
                ->where('status', 'active')
                ->where('stock_quantity', '=', 0)
                ->count();

            $bestRows = DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->join('products as p', 'oi.product_id', '=', 'p.id')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->whereNull('p.deleted_at')
                ->where('ord.payment_status', 'paid')
                ->whereBetween('ord.paid_at', [$start, $end])
                ->groupBy('p.id', 'p.name', 'c.name')
                ->selectRaw('p.id, p.name, c.name as category_name, SUM(oi.quantity) as units, SUM(oi.line_total_tzs) as revenue_tzs')
                ->orderByDesc('units')
                ->limit(10)
                ->get();

            $bestSellers = $bestRows->map(fn ($r) => [
                'id' => (int) $r->id,
                'name' => $r->name,
                'category' => $r->category_name,
                'units' => (int) $r->units,
                'revenue_tzs' => (float) $r->revenue_tzs,
            ]);

            $soldIds = DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->where('ord.payment_status', 'paid')
                ->whereBetween('ord.paid_at', [$start, $end])
                ->distinct()
                ->pluck('oi.product_id');

            $slowQuery = DB::table('products as p')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->whereNull('p.deleted_at')
                ->where('p.status', 'active')
                ->where('p.stock_quantity', '>', 0);

            if ($soldIds->isNotEmpty()) {
                $slowQuery->whereNotIn('p.id', $soldIds->all());
            }

            $slowRows = $slowQuery->orderByDesc('p.stock_quantity')
                ->limit(10)
                ->select('p.id', 'p.name', 'p.stock_quantity', 'c.name as category_name')
                ->get();

            $slowMovers = $slowRows->map(fn ($r) => [
                'id' => (int) $r->id,
                'name' => $r->name,
                'category' => $r->category_name,
                'stock' => (int) $r->stock_quantity,
                'period_revenue_tzs' => 0.0,
                'days_without_sale' => null,
            ]);

            $catCur = DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->join('products as p', 'oi.product_id', '=', 'p.id')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->whereNull('p.deleted_at')
                ->where('ord.payment_status', 'paid')
                ->whereBetween('ord.paid_at', [$start, $end])
                ->groupBy('c.id', 'c.name')
                ->selectRaw('c.name as category_name, COUNT(DISTINCT p.id) as product_count, SUM(oi.quantity) as units_sold, SUM(oi.line_total_tzs) as revenue_tzs')
                ->orderByDesc('revenue_tzs')
                ->get();

            $catPrev = DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->join('products as p', 'oi.product_id', '=', 'p.id')
                ->join('categories as c', 'p.category_id', '=', 'c.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->whereNull('p.deleted_at')
                ->where('ord.payment_status', 'paid')
                ->whereBetween('ord.paid_at', [$prevStart, $prevEnd])
                ->groupBy('c.id', 'c.name')
                ->selectRaw('c.name as category_name, SUM(oi.line_total_tzs) as revenue_tzs')
                ->get()
                ->keyBy('category_name');

            $categoryPerformance = [];
            foreach ($catCur as $row) {
                $rev = (float) $row->revenue_tzs;
                $units = (int) $row->units_sold;
                $avgPrice = $units > 0 ? round($rev / $units, 2) : 0.0;
                $prevRev = isset($catPrev[$row->category_name]) ? (float) $catPrev[$row->category_name]->revenue_tzs : 0.0;
                $growth = $this->pctChange($rev, $prevRev);

                $categoryPerformance[] = [
                    'name' => $row->category_name,
                    'products' => (int) $row->product_count,
                    'unitsSold' => $units,
                    'revenue_tzs' => $rev,
                    'avg_price_tzs' => $avgPrice,
                    'growth_pct' => $growth,
                ];
            }

            $stockAlerts = DB::table('products')
                ->whereNull('deleted_at')
                ->where('status', 'active')
                ->where(function ($q) {
                    $q->where('stock_quantity', '=', 0)
                        ->orWhereBetween('stock_quantity', [1, 5]);
                })
                ->orderBy('stock_quantity')
                ->limit(12)
                ->select('id', 'name', 'stock_quantity')
                ->get()
                ->map(fn ($p) => [
                    'id' => (int) $p->id,
                    'name' => $p->name,
                    'stock' => (int) $p->stock_quantity,
                    'level' => (int) $p->stock_quantity === 0 ? 'out' : 'low',
                ]);

            return response()->json([
                'message' => 'Products report',
                'period' => $request->input('period', '30d'),
                'kpis' => [
                    'total_products' => $totalProducts,
                    'units_sold' => $unitsSoldCur,
                    'low_stock_items' => $lowStock,
                    'out_of_stock' => $outStock,
                    'new_products_change_pct' => $this->pctChange((float) $productsCreatedCur, (float) $productsCreatedPrev),
                    'units_sold_change_pct' => $this->pctChange((float) $unitsSoldCur, (float) $unitsSoldPrev),
                ],
                'best_sellers' => $bestSellers,
                'slow_movers' => $slowMovers,
                'category_performance' => $categoryPerformance,
                'stock_alerts' => $stockAlerts,
            ], 200);
        } catch (Exception $e) {
            Log::error('getProductsReport: '.$e->getMessage());

            return response()->json(['error' => 'Error building products report'], 500);
        }
    }

    public function getCustomersReport(Request $request)
    {
        try {
            [, $start, $end, $prevStart, $prevEnd] = $this->parsePeriod($request);

            $totalCustomers = (int) DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('u.deleted_at')
                ->where('r.name', 'customer')
                ->count();

            $totalCustomersPrevEnd = (int) DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('u.deleted_at')
                ->where('r.name', 'customer')
                ->where('u.created_at', '<=', $prevEnd)
                ->count();

            $newCur = (int) DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('u.deleted_at')
                ->where('r.name', 'customer')
                ->whereBetween('u.created_at', [$start, $end])
                ->count();

            $newPrev = (int) DB::table('users as u')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('u.deleted_at')
                ->where('r.name', 'customer')
                ->whereBetween('u.created_at', [$prevStart, $prevEnd])
                ->count();

            $buyerRows = DB::table('orders as o')
                ->join('users as u', 'o.user_id', '=', 'u.id')
                ->join('roles as r', 'u.role_id', '=', 'r.id')
                ->whereNull('o.deleted_at')
                ->whereNull('u.deleted_at')
                ->where('r.name', 'customer')
                ->whereNotNull('o.user_id')
                ->where('o.payment_status', 'paid')
                ->groupBy('u.id', 'u.name', 'u.email')
                ->selectRaw('u.id, u.name, u.email, COUNT(o.id) as orders_count, SUM(o.total_tzs) as spent_tzs, MAX(o.created_at) as last_order_at')
                ->havingRaw('COUNT(o.id) > 0')
                ->orderByDesc('spent_tzs')
                ->get();

            $buyersWithOrders = $buyerRows->count();
            $avgLtv = $buyersWithOrders > 0 ? round($buyerRows->sum(fn ($r) => (float) $r->spent_tzs) / $buyersWithOrders, 2) : 0.0;

            $repeatBuyers = $buyerRows->filter(fn ($r) => (int) $r->orders_count >= 2)->count();
            $retentionProxyPct = $buyersWithOrders > 0 ? round(($repeatBuyers / $buyersWithOrders) * 100, 1) : 0.0;

            $buyersPrevWindow = DB::table('orders')
                ->whereNull('deleted_at')
                ->whereNotNull('user_id')
                ->where('payment_status', 'paid')
                ->whereBetween('created_at', [$prevStart, $prevEnd])
                ->distinct()
                ->count('user_id');

            $repeatPrev = (int) DB::table('orders as o')
                ->whereNull('o.deleted_at')
                ->whereNotNull('o.user_id')
                ->where('o.payment_status', 'paid')
                ->whereBetween('o.created_at', [$prevStart, $prevEnd])
                ->select('o.user_id')
                ->groupBy('o.user_id')
                ->havingRaw('COUNT(*) >= 2')
                ->get()
                ->count();

            $retentionPrev = $buyersPrevWindow > 0 ? round(($repeatPrev / $buyersPrevWindow) * 100, 1) : 0.0;

            $vipCount = 0;
            $wholesaleCount = 0;
            $regularCount = 0;
            $vipLtv = 0.0;
            $wholesaleLtv = 0.0;
            $regularLtv = 0.0;
            $vipOrders = 0.0;
            $wholesaleOrders = 0.0;
            $regularOrders = 0.0;

            foreach ($buyerRows as $row) {
                $spent = (float) $row->spent_tzs;
                $oc = (int) $row->orders_count;
                $avgOrder = $oc > 0 ? $spent / $oc : 0.0;

                $vip = $spent >= 2_000_000 || $oc >= 12;
                $wholesale = ! $vip && $oc >= 4 && $avgOrder >= 800_000;

                if ($vip) {
                    $vipCount++;
                    $vipLtv += $spent;
                    $vipOrders += $oc;
                } elseif ($wholesale) {
                    $wholesaleCount++;
                    $wholesaleLtv += $spent;
                    $wholesaleOrders += $oc;
                } else {
                    $regularCount++;
                    $regularLtv += $spent;
                    $regularOrders += $oc;
                }
            }

            $segmentTotal = max(1, $vipCount + $wholesaleCount + $regularCount);
            $segments = [
                [
                    'key' => 'vip',
                    'name' => 'VIP',
                    'color' => '#f59e0b',
                    'count' => $vipCount,
                    'percent' => round(($vipCount / $segmentTotal) * 100, 1),
                    'avg_ltv_tzs' => $vipCount > 0 ? round($vipLtv / $vipCount, 2) : 0.0,
                    'avg_orders' => $vipCount > 0 ? round($vipOrders / $vipCount, 1) : 0.0,
                ],
                [
                    'key' => 'wholesale',
                    'name' => 'High-volume',
                    'color' => '#3b82f6',
                    'count' => $wholesaleCount,
                    'percent' => round(($wholesaleCount / $segmentTotal) * 100, 1),
                    'avg_ltv_tzs' => $wholesaleCount > 0 ? round($wholesaleLtv / $wholesaleCount, 2) : 0.0,
                    'avg_orders' => $wholesaleCount > 0 ? round($wholesaleOrders / $wholesaleCount, 1) : 0.0,
                ],
                [
                    'key' => 'regular',
                    'name' => 'Regular',
                    'color' => '#71717a',
                    'count' => $regularCount,
                    'percent' => round(($regularCount / $segmentTotal) * 100, 1),
                    'avg_ltv_tzs' => $regularCount > 0 ? round($regularLtv / $regularCount, 2) : 0.0,
                    'avg_orders' => $regularCount > 0 ? round($regularOrders / $regularCount, 1) : 0.0,
                ],
            ];

            $topCustomers = $buyerRows->take(15)->map(function ($row) {
                $spent = (float) $row->spent_tzs;
                $oc = (int) $row->orders_count;
                $avgOrder = $oc > 0 ? $spent / $oc : 0.0;
                $vip = $spent >= 2_000_000 || $oc >= 12;
                $wholesale = ! $vip && $oc >= 4 && $avgOrder >= 800_000;
                $group = $vip ? 'VIP' : ($wholesale ? 'Wholesale' : 'Regular');

                return [
                    'id' => (int) $row->id,
                    'name' => $row->name,
                    'email' => $row->email,
                    'group' => $group,
                    'orders' => $oc,
                    'spent_tzs' => $spent,
                    'last_order_at' => $row->last_order_at,
                ];
            });

            $guestPaidCur = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereNull('user_id')
                ->where('payment_status', 'paid')
                ->whereBetween('created_at', [$start, $end])
                ->count();

            $loggedPaidCur = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereNotNull('user_id')
                ->where('payment_status', 'paid')
                ->whereBetween('created_at', [$start, $end])
                ->count();

            $checkoutMixTotal = max(1, $guestPaidCur + $loggedPaidCur);

            return response()->json([
                'message' => 'Customers report',
                'period' => $request->input('period', '30d'),
                'kpis' => [
                    'total_customers' => $totalCustomers,
                    'new_customers' => $newCur,
                    'avg_ltv_tzs' => $avgLtv,
                    'repeat_buyers_pct' => $retentionProxyPct,
                    'total_customers_change_pct' => $this->pctChange((float) $totalCustomers, (float) $totalCustomersPrevEnd),
                    'new_customers_change_pct' => $this->pctChange((float) $newCur, (float) $newPrev),
                    'repeat_buyers_change_pct' => $this->pctChange($retentionProxyPct, $retentionPrev),
                ],
                'segments' => $segments,
                'top_customers' => $topCustomers,
                'checkout_audience' => [
                    [
                        'name' => 'Guest checkout',
                        'count' => $guestPaidCur,
                        'percent' => round(($guestPaidCur / $checkoutMixTotal) * 100, 1),
                        'color' => '#f59e0b',
                    ],
                    [
                        'name' => 'Logged-in customers',
                        'count' => $loggedPaidCur,
                        'percent' => round(($loggedPaidCur / $checkoutMixTotal) * 100, 1),
                        'color' => '#8b5cf6',
                    ],
                ],
            ], 200);
        } catch (Exception $e) {
            Log::error('getCustomersReport: '.$e->getMessage());

            return response()->json(['error' => 'Error building customers report'], 500);
        }
    }

    public function getTrafficReport(Request $request)
    {
        try {
            [, $start, $end, $prevStart, $prevEnd] = $this->parsePeriod($request);

            $ordersCur = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$start, $end])
                ->count();

            $ordersPrev = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$prevStart, $prevEnd])
                ->count();

            $guestCur = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$start, $end])
                ->whereNull('user_id')
                ->count();

            $paidCur = (int) DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$start, $end])
                ->where('payment_status', 'paid')
                ->count();

            $days = max(1, Carbon::parse($start)->diffInDays(Carbon::parse($end)) + 1);
            $avgPerDay = round($ordersCur / $days, 1);

            $daily = DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$start, $end])
                ->selectRaw('DATE(created_at) as day, COUNT(*) as cnt')
                ->groupByRaw('DATE(created_at)')
                ->orderBy('day')
                ->get();

            $sessionLike = [];
            foreach ($daily as $row) {
                $day = is_string($row->day) ? substr($row->day, 0, 10) : $row->day;
                $sessionLike[] = [
                    'label' => Carbon::parse($day)->format('M j'),
                    'sessions' => (int) $row->cnt,
                    'today' => Carbon::parse($day)->isToday(),
                ];
            }

            $pmRows = DB::table('orders')
                ->whereNull('deleted_at')
                ->whereBetween('created_at', [$start, $end])
                ->groupBy('payment_method')
                ->selectRaw('payment_method, COUNT(*) as cnt')
                ->orderByDesc('cnt')
                ->get();

            $totalPm = $pmRows->sum(fn ($r) => (int) $r->cnt);
            $sources = [];
            foreach ($pmRows as $row) {
                $ui = $this->paymentMethodUi($row->payment_method);
                $cnt = (int) $row->cnt;
                $sources[] = [
                    'name' => $ui['label'].' orders',
                    'sessions' => $cnt,
                    'percent' => $totalPm > 0 ? round(($cnt / $totalPm) * 100, 1) : 0.0,
                    'color' => '#f59e0b',
                ];
            }

            $paidPct = $ordersCur > 0 ? round(($paidCur / $ordersCur) * 100, 1) : 0.0;
            $guestPct = $ordersCur > 0 ? round(($guestCur / $ordersCur) * 100, 1) : 0.0;

            return response()->json([
                'message' => 'Traffic-style report (derived from orders)',
                'period' => $request->input('period', '30d'),
                'disclaimer' => 'Web analytics (sessions, devices, pages) are not tracked yet. Figures below proxy demand using order placements.',
                'kpis' => [
                    [
                        'label' => 'Orders placed',
                        'value_key' => 'orders',
                        'raw' => $ordersCur,
                        'change_pct' => $this->pctChange((float) $ordersCur, (float) $ordersPrev),
                    ],
                    [
                        'label' => 'Guest checkout',
                        'value_key' => 'guest_pct',
                        'raw' => $guestPct,
                        'suffix' => '%',
                        'change_pct' => null,
                    ],
                    [
                        'label' => 'Paid share',
                        'value_key' => 'paid_pct',
                        'raw' => $paidPct,
                        'suffix' => '%',
                        'change_pct' => null,
                    ],
                    [
                        'label' => 'Avg orders / day',
                        'value_key' => 'avg_day',
                        'raw' => $avgPerDay,
                        'change_pct' => null,
                    ],
                ],
                'session_data' => $sessionLike,
                'traffic_sources' => $sources,
            ], 200);
        } catch (Exception $e) {
            Log::error('getTrafficReport: '.$e->getMessage());

            return response()->json(['error' => 'Error building traffic report'], 500);
        }
    }
}
