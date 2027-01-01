<?php

namespace App\Http\Controllers;

use App\Services\DatabaseBackup;
use App\Services\OrderMailer;
use App\Services\OrderMoney;
use App\Services\ShippingQuotes;
use App\Support\PanelRoles;
use Exception;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AdminDashboardController extends Controller
{
    // ─────────────────────────────────────────────────────────────────────────
    // GET /admin/getDashboardStats
    // ─────────────────────────────────────────────────────────────────────────
    public function getDashboardStats()
    {
        try {
            $totalOrders = DB::table('orders')->whereNull('deleted_at')->count();

            $totalRevenue = DB::table('orders')
                ->whereNull('deleted_at')
                ->where('payment_status', 'paid')
                ->sum('total_tzs');

            $pendingOrders = DB::table('orders')
                ->whereNull('deleted_at')
                ->whereIn('order_status', ['pending_payment', 'awaiting_fulfillment'])
                ->count();

            $shippingOrders = DB::table('orders')
                ->whereNull('deleted_at')
                ->whereIn('order_status', ['processing', 'shipped'])
                ->count();

            $totalCustomers = DB::table('users')
                ->join('roles', 'users.role_id', '=', 'roles.id')
                ->where('roles.name', 'customer')
                ->whereNull('users.deleted_at')
                ->count();

            $totalProducts = DB::table('products')->whereNull('deleted_at')->count();

            $outOfStockProducts = DB::table('products')
                ->whereNull('deleted_at')
                ->where('status', 'active')
                ->where('stock_quantity', '=', 0)
                ->count();

            $lowStockProducts = DB::table('products')
                ->whereNull('deleted_at')
                ->where('status', 'active')
                ->where('stock_quantity', '>', 0)
                ->where('stock_quantity', '<=', 5)
                ->count();

            $inStockOkProducts = DB::table('products')
                ->whereNull('deleted_at')
                ->where('status', 'active')
                ->where('stock_quantity', '>', 5)
                ->count();

            $recentOrders = DB::table('orders as o')
                ->leftJoin('currencies as cur', 'o.currency_id', '=', 'cur.id')
                ->whereNull('o.deleted_at')
                ->select(
                    'o.id',
                    'o.order_number',
                    'o.customer_name',
                    'o.total_tzs',
                    'o.order_status',
                    'o.payment_status',
                    'o.created_at',
                    'cur.symbol as currency_symbol',
                    'cur.code as currency_code'
                )
                ->orderByDesc('o.created_at')
                ->limit(10)
                ->get();

            $revenueByDay = DB::table('orders')
                ->whereNull('deleted_at')
                ->where('payment_status', 'paid')
                ->where('paid_at', '>=', now()->subDays(30))
                ->selectRaw('DATE(paid_at) as date, SUM(total_tzs) as revenue, COUNT(*) as count')
                ->groupByRaw('DATE(paid_at)')
                ->orderBy('date')
                ->get();

            $topProducts = DB::table('order_items as oi')
                ->join('orders as ord', 'oi.order_id', '=', 'ord.id')
                ->join('products as p', 'oi.product_id', '=', 'p.id')
                ->whereNull('oi.deleted_at')
                ->whereNull('ord.deleted_at')
                ->whereNull('p.deleted_at')
                ->whereNotIn('ord.order_status', ['cancelled', 'refunded'])
                ->selectRaw('p.id, p.name, p.sku, SUM(oi.quantity) as total_sold, SUM(oi.line_total_tzs) as total_revenue')
                ->groupBy('p.id', 'p.name', 'p.sku')
                ->orderByDesc('total_sold')
                ->limit(10)
                ->get();

            return response()->json([
                'message' => 'Dashboard stats fetched successfully',
                'stats' => [
                    'total_orders' => (int) $totalOrders,
                    'total_revenue_tzs' => (float) $totalRevenue,
                    'pending_orders' => (int) $pendingOrders,
                    'shipping_orders' => (int) $shippingOrders,
                    'total_customers' => (int) $totalCustomers,
                    'total_products' => (int) $totalProducts,
                    'low_stock_products' => (int) $lowStockProducts,
                    'out_of_stock_products' => (int) $outOfStockProducts,
                    'in_stock_ok_products' => (int) $inStockOkProducts,
                ],
                'queue' => $this->queue(),
                'recent_orders' => $recentOrders,
                'revenue_by_day' => $revenueByDay->map(fn ($row) => [
                    'date' => is_string($row->date) ? substr($row->date, 0, 10) : $row->date,
                    'revenue' => (float) $row->revenue,
                    'count' => (int) $row->count,
                ]),
                'top_products' => $topProducts,
            ], 200);
        } catch (Exception $e) {
            Log::error('getDashboardStats: '.$e->getMessage());

            return response()->json(['error' => 'Error fetching dashboard stats'], 500);
        }
    }

    /**
     * What is waiting for the team, oldest first. Empty queues are left out.
     *
     * @return array<int, array{code: string, waiting: int, oldest: ?string}>
     */
    private function queue(): array
    {
        $orders = fn () => DB::table('orders')->whereNull('deleted_at');
        $shipping = fn () => DB::table('orders as o')->whereNull('o.deleted_at');
        $queues = [
            'proofs' => DB::table('payment_proofs as pp')->join('orders as o', 'o.id', '=', 'pp.order_id')->whereNull('o.deleted_at')->where('o.order_status', 'pending_payment')->where('pp.status', 'sent'),
            'money_back' => OrderMoney::toGiveBack($shipping()),
            'messages' => DB::table('conversations as c')->join('users as u', 'u.id', '=', 'c.user_id')->whereNull('u.deleted_at')->where('c.needs_answer', true),
            'price_requests' => DB::table('quote_requests as qr')->join('users as u', 'u.id', '=', 'qr.user_id')->whereNull('u.deleted_at')->where('qr.status', 'waiting'),
            'transfers' => $orders()->where('order_status', 'pending_payment')->where('payment_method', 'manual_transfer')->whereIn('payment_status', ['pending', 'unpaid']),
            'prepare' => $orders()->where('order_status', 'awaiting_fulfillment')->where('payment_status', 'paid'),
            'stock_short' => $orders()->where('stock_short', true),
            'failed_emails' => DB::table('order_emails')->where('status', 'failed')->whereNotNull('order_id'),
            'late_emails' => OrderMailer::late(),
            'agent_prices' => ShippingQuotes::needingPrice($shipping())->join('shipping_agent_jobs as j', 'j.order_id', '=', 'o.id')->where('j.status', 'offered')->where('j.valid_until', '>=', now()->toDateString())
                ->whereNotExists(fn ($q) => $q->selectRaw('1')->from('shipping_agent_jobs as c')->whereColumn('c.order_id', 'o.id')->where('c.status', 'chosen')),
            'shipping_price' => ShippingQuotes::needingPrice($shipping()),
            'shipping_money' => ShippingQuotes::awaitingMoney($shipping()),
            'ship' => ShippingQuotes::readyToShip($shipping()),
            'returns' => DB::table('order_returns')->whereNull('deleted_at')->where('status', 'pending'),
            'reviews' => DB::table('product_reviews')->whereNull('deleted_at')->where('is_approved', false),
            'out_of_stock' => DB::table('products')->whereNull('deleted_at')->where('status', 'active')->where('stock_quantity', 0),
            'no_price' => DB::table('products as p')->whereNull('p.deleted_at')->where('p.status', 'active')
                ->where(fn ($q) => $q->where('p.price', '<=', 0)->orWhere(fn ($c) => $c->where('p.currency_code', '!=', 'TZS')
                    ->whereNotExists(fn ($r) => $r->select(DB::raw(1))->from('currencies as c')->whereColumn('c.code', 'p.currency_code')->whereNull('c.deleted_at')->where('c.is_active', true)->where('c.rate_to_tzs', '>', 0)))),
            'no_photo' => DB::table('products as p')->whereNull('p.deleted_at')->where('p.status', 'active')
                ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('product_images as i')->whereColumn('i.product_id', 'p.id')->whereNull('i.deleted_at')),
        ];

        $out = PanelRoles::isAdministrator(request()->user()?->id) && DatabaseBackup::needsAttention() ? [['code' => 'backup', 'waiting' => 1, 'oldest' => null]] : [];
        foreach ($queues as $code => $query) {
            if ($waiting = (clone $query)->count()) {
                $timed = ! in_array($code, ['out_of_stock', 'no_photo', 'no_price'], true);
                $out[] = ['code' => $code, 'waiting' => $waiting, 'oldest' => $timed ? $query->min(['proofs' => 'pp.created_at', 'messages' => 'c.last_message_at', 'price_requests' => 'qr.waiting_since', 'late_emails' => 'next_try_at', 'agent_prices' => 'j.answered_at'][$code] ?? 'created_at') : null];
            }
        }

        return $out;
    }
}
