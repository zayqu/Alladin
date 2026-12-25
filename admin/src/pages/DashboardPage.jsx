import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import {
  HiOutlineArrowPath,
  HiOutlineBanknotes,
  HiOutlineCube,
  HiOutlineCog6Tooth,
  HiOutlineExclamationTriangle,
  HiOutlineGlobeAlt,
  HiOutlineShoppingCart,
  HiOutlineStar,
  HiOutlineTicket,
  HiOutlineUsers,
} from "react-icons/hi2";

const statusColor = (s) => {
  if (s === "delivered") return "bg-emerald-500/15 text-emerald-400";
  if (s === "shipped") return "bg-blue-500/15 text-blue-400";
  if (s === "processing") return "bg-indigo-500/15 text-indigo-400";
  if (s === "pending_payment" || s === "awaiting_fulfillment") return "bg-brand/15 text-brand";
  if (s === "cancelled" || s === "refunded") return "bg-red-500/15 text-red-400";
  return "bg-zinc-500/15 text-zinc-400";
};

/** Normalize API order_status for display */
const formatOrderStatus = (raw) => {
  if (!raw) return "";
  const labels = {
    pending_payment: "Pending payment",
    awaiting_fulfillment: "Awaiting fulfillment",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    refunded: "Refunded",
  };
  return labels[raw] ?? String(raw).replace(/_/g, " ");
};

/** 30 calendar days ending today; merge API rows by YYYY-MM-DD */
const buildLast30DaysRevenue = (rows) => {
  const byDate = {};
  for (const r of rows || []) {
    const key = String(r.date ?? "").slice(0, 10);
    if (key) byDate[key] = { revenue: Number(r.revenue) || 0, count: Number(r.count) || 0 };
  }
  const out = [];
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const slot = byDate[key] ?? { revenue: 0, count: 0 };
    out.push({ date: key, revenue: slot.revenue, count: slot.count });
  }
  return out;
};

const quickActions = [
  { label: "Add Product", Icon: HiOutlineCube, to: "/catalogue/products/add" },
  { label: "All Orders", Icon: HiOutlineShoppingCart, to: "/orders/all" },
  { label: "Customers", Icon: HiOutlineUsers, to: "/customers/all" },
  { label: "Add Coupon", Icon: HiOutlineTicket, to: "/marketing/coupons/add" },
  { label: "Reviews", Icon: HiOutlineStar, to: "/customers/reviews" },
  { label: "Shipping", Icon: HiOutlineGlobeAlt, to: "/orders/shipping" },
  { label: "Currencies", Icon: HiOutlineArrowPath, to: "/settings/store" },
  { label: "Settings", Icon: HiOutlineCog6Tooth, to: "/settings/general" },
];

const DashboardPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const [stats, setStats] = React.useState(null);
  const [recentOrders, setRecentOrders] = React.useState([]);
  const [topProducts, setTopProducts] = React.useState([]);
  const [revenueByDay, setRevenueByDay] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(null);

  const fetchStats = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data } = await api.get("/api/v1/admin/getDashboardStats");
      setStats(data.stats ?? null);
      setRecentOrders(Array.isArray(data.recent_orders) ? data.recent_orders : []);
      setTopProducts(Array.isArray(data.top_products) ? data.top_products : []);
      const raw = Array.isArray(data.revenue_by_day) ? data.revenue_by_day : [];
      setRevenueByDay(buildLast30DaysRevenue(raw));
    } catch (e) {
      const msg = e?.response?.data?.error ?? e?.message ?? "Could not load dashboard";
      setLoadError(typeof msg === "string" ? msg : "Could not load dashboard");
      toast.error(typeof msg === "string" ? msg : "Could not load dashboard");
      setStats(null);
      setRecentOrders([]);
      setTopProducts([]);
      setRevenueByDay(buildLast30DaysRevenue([]));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const maxRevenue = React.useMemo(
    () => Math.max(1, ...revenueByDay.map((d) => Number(d.revenue) || 0)),
    [revenueByDay]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="admin-spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="admin-page-title">Dashboard</h1>
          <p className="admin-page-subtitle">
            Live metrics from your database — revenue counts paid orders (cash on delivery once marked paid).
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchStats()}
            className="admin-btn-outline text-xs py-1.5 px-3"
          >
            Refresh
          </button>
          <div className="text-xs text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700">
            {today}
          </div>
        </div>
      </div>

      {loadError ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {loadError} — check API URL and that you are signed in.
        </div>
      ) : null}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total Revenue",
            value: formatMoneyTzs(stats?.total_revenue_tzs ?? 0),
            color: "text-brand",
            bg: "color-mix(in srgb, var(--admin-accent) 14%, transparent)",
            Icon: HiOutlineBanknotes,
            iconClass: "text-brand",
          },
          {
            label: "Total Orders",
            value: (stats?.total_orders ?? 0).toLocaleString(),
            color: "text-zinc-900 dark:text-zinc-100",
            bg: "color-mix(in srgb, var(--color-zinc-500) 16%, transparent)",
            Icon: HiOutlineShoppingCart,
            iconClass: "text-zinc-600 dark:text-zinc-300",
          },
          {
            label: "Customers",
            value: (stats?.total_customers ?? 0).toLocaleString(),
            color: "text-zinc-900 dark:text-zinc-100",
            bg: "color-mix(in srgb, var(--color-zinc-500) 16%, transparent)",
            Icon: HiOutlineUsers,
            iconClass: "text-zinc-600 dark:text-zinc-300",
          },
          {
            label: "Low Stock",
            value: (stats?.low_stock_products ?? 0).toLocaleString(),
            color: "text-zinc-900 dark:text-zinc-100",
            bg: "color-mix(in srgb, var(--color-zinc-500) 16%, transparent)",
            Icon: HiOutlineExclamationTriangle,
            iconClass: "text-zinc-600 dark:text-zinc-300",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="admin-card p-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">{kpi.label}</p>
                <p className={`text-2xl font-bold mt-1 ${kpi.color}`}>{kpi.value}</p>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: kpi.bg }}
              >
                {React.createElement(kpi.Icon, {
                  className: `w-5 h-5 ${kpi.iconClass}`,
                  "aria-hidden": true,
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Order status row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Pending", value: stats?.pending_orders ?? 0, color: "text-zinc-900 dark:text-zinc-100" },
          { label: "In transit", value: stats?.shipping_orders ?? 0, color: "text-zinc-900 dark:text-zinc-100" },
          { label: "Products", value: stats?.total_products ?? 0, color: "text-zinc-900 dark:text-zinc-100" },
          { label: "Low Stock", value: stats?.low_stock_products ?? 0, color: "text-zinc-900 dark:text-zinc-100" },
        ].map((s) => (
          <div
            key={s.label}
            className="admin-card p-4"
          >
            <p className="text-xs text-zinc-500 uppercase tracking-wider">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Revenue chart */}
        <div className="md:col-span-2 admin-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Revenue — Last 30 Days
            </h2>
            <span className="text-xs text-zinc-500">
              {formatMoneyTzs(revenueByDay.reduce((s, d) => s + Number(d.revenue), 0))} total
            </span>
          </div>
          {revenueByDay.length > 0 ? (
            <div className="flex items-end gap-1 h-36">
              {revenueByDay.map((bar, i) => (
                <div key={i} className="flex-1 min-w-0 flex flex-col items-center gap-1 group cursor-pointer">
                  <div
                    title={`${bar.date}: ${formatMoneyTzs(bar.revenue)}`}
                    className="w-full rounded-t-sm bg-brand group-hover:bg-brand-hover transition-all"
                    style={{ height: `${(Number(bar.revenue) / maxRevenue) * 130 + 4}px` }}
                  />
                  <p className="text-[8px] text-zinc-500 truncate w-full text-center">
                    {bar.date?.slice(5)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-36 text-zinc-400 text-sm">
              No revenue data yet
            </div>
          )}
        </div>

        {/* Recent orders */}
        <div className="admin-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Recent Orders</h2>
            <Link to="/orders/all" className="admin-link">
              View all
            </Link>
          </div>
          <div className="space-y-2">
            {recentOrders.map((order) => (
              <Link
                key={order.id}
                to={`/orders/view/${order.id}`}
                className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-brand/20 flex items-center justify-center text-brand font-bold text-xs shrink-0">
                    {(order.customer_name ?? "?").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-tight">
                      {order.customer_name}
                    </p>
                    <p className="text-xs text-zinc-500">#{order.order_number}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatMoneyTzs(order.total_tzs)}
                  </p>
                  <span className={`inline-block whitespace-nowrap text-xs px-1.5 py-0.5 rounded-full ${statusColor(order.order_status)}`}>
                    {formatOrderStatus(order.order_status)}
                  </span>
                </div>
              </Link>
            ))}
            {recentOrders.length === 0 && (
              <p className="text-zinc-400 text-sm text-center py-6">No orders yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Top products + quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="admin-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Top Products</h2>
          </div>
          <div className="space-y-3">
            {topProducts.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3">
                <span
                  className={`text-sm font-bold w-5 text-center ${i === 0 ? "text-brand" : "text-zinc-500"}`}
                >
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 truncate">{p.name}</p>
                  <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full mt-1 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{
                        width: `${Math.min(100, (p.total_sold / (topProducts[0]?.total_sold || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <span className="text-xs text-zinc-500 shrink-0">{p.total_sold} sold</span>
              </div>
            ))}
            {topProducts.length === 0 && (
              <p className="text-zinc-400 text-sm text-center py-6">No sales data yet</p>
            )}
          </div>
        </div>

        <div className="admin-card p-5 space-y-3">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action) => (
              <Link
                key={action.label}
                to={action.to}
                className="flex flex-col items-center gap-2 p-4 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-xl transition-colors text-center group"
              >
                {React.createElement(action.Icon, {
                  className: "w-7 h-7 text-zinc-600 dark:text-zinc-300",
                  "aria-hidden": true,
                })}
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors">
                  {action.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
