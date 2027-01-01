import React from "react";
import StatusBadge from "@/components/StatusBadge.jsx";
import { Link } from "react-router-dom";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { usePermissions } from "@/hooks/permission.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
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

/** The 30 days ending today, with the sales of each */
const buildLast30DaysRevenue = (rows) => {
  const byDate = {};
  for (const r of rows || []) {
    const key = String(r.date ?? "").slice(0, 10);
    if (key) byDate[key] = { revenue: Number(r.revenue) || 0, count: Number(r.count) || 0 };
  }
  const out = [];
  for (let i = 29; i >= 0; i -= 1) {
    // The server groups sales by UTC day.
    const key = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    const slot = byDate[key] ?? { revenue: 0, count: 0 };
    out.push({ date: key, revenue: slot.revenue, count: slot.count });
  }
  return out;
};

/** What each waiting list means, and the page where it is handled. */
const QUEUES = {
  backup: ["Backup needs you", "No password yet, or no new backup for two days", "/settings/general#backup"],
  money_back: ["Money to send back", "More came than the order costs, or the order was cancelled", "/orders/all?needs=money_back"],
  proofs: ["Payment receipts to check", "A customer says the money is sent. Look in your bank account, then confirm", "/orders/all?needs=proof"],
  messages: ["Messages to answer", "A customer wrote to you and waits for an answer", "/customers/messages"],
  price_requests: ["Price requests to answer", "A customer asks what something costs", "/sourcing/requests"],
  transfers: ["Bank transfers to check", "See if the money is in your bank account, then mark the order as paid", "/orders/all?status=pending_payment"],
  prepare: ["Paid orders to prepare", "The customer has paid and is waiting", "/orders/all?status=awaiting_fulfillment"],
  stock_short: ["Paid orders without enough stock", "The money came after the pieces were sold. Get more, or talk to the customer", "/orders/all?needs=stock"],
  failed_emails: ["Emails that were not delivered", "Open the order and send the email again", "/orders/all?needs=email"],
  late_emails: ["Emails that are late", "The shop sends them when somebody visits. Send them now if it was quiet", "/orders/all", "sendLateEmails"],
  agent_prices: ["Prices from shipping agents", "Compare them, choose one, then send the customer your price", "/orders/all?needs=agent"],
  shipping_price: ["Orders that need a shipping price", "Packed. Tell the customer what shipping costs", "/orders/all?shipping=needs_price"],
  shipping_money: ["Shipping payments to check", "The customer accepted. See if the money is in your bank account", "/orders/all?shipping=accepted"],
  ship: ["Orders to ship", "Packed, with shipping paid or the customer’s own agent", "/orders/all?shipping=ready"],
  returns: ["Problems reported by customers", "Accept or refuse each one", "/orders/returns"],
  reviews: ["Reviews to approve", "Customers see a review only after you approve it", "/customers/reviews"],
  out_of_stock: ["Published products out of stock", "Nobody can order these", "/inventory/stock"],
  no_price: ["Published products without a price", "Their currency has no exchange rate, so nobody can order them", "/catalogue/products"],
  no_photo: ["Published products without a photo", "Customers see an empty picture", "/catalogue/products"],
};

function waitingSince(date) {
  if (!date) return "";
  const hours = Math.max(0, (Date.now() - new Date(String(date).replace(" ", "T").replace(/(Z|[+-]\d\d:?\d\d)?$/, (z) => z || "Z"))) / 3_600_000);
  if (hours < 1) return "Less than an hour";
  if (hours < 24) return `${Math.floor(hours)} ${Math.floor(hours) === 1 ? "hour" : "hours"}`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"}`;
}

function ActionQueue({ queue, onChange }) {
  const { canPath, canAction } = usePermissions();
  const [sending, setSending] = React.useState(false);
  const send = async (path) => {
    setSending(true);
    try {
      const { data } = await api.post(`/api/v1/admin/${path}`, null, { timeout: 180_000 });
      toast(data.message);
      onChange();
    } catch (error) {
      toast.error(formatApiErrorMessage(error, "The emails could not be sent. Try again later"));
    } finally {
      setSending(false);
    }
  };
  const rows = queue.filter((q) => QUEUES[q.code] && canPath(QUEUES[q.code][2].split(/[?#]/)[0]) && (!QUEUES[q.code][3] || canAction("ord-all", "edit")));
  return (
    <section>
      <h2 className="admin-section-title mb-3">Needs your action</h2>
      <div className="admin-card overflow-hidden">
        {rows.length === 0 ? (
          <p className="px-5 py-6" style={{ color: "var(--ink-3)" }}>Nothing is waiting for you.</p>
        ) : (
          rows.map((q, i) => {
            const [title, hint, to, action] = QUEUES[q.code];
            const Row = action ? "button" : Link;
            return (
              <Row key={q.code} {...(action ? { type: "button", disabled: sending, onClick: () => void send(action) } : { to })} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-zinc-50 disabled:opacity-60 dark:hover:bg-zinc-800" style={{ borderTop: i ? "1px solid var(--line)" : 0 }}>
                <span className="w-10 shrink-0 text-2xl font-bold tabular-nums">{q.waiting}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm" style={{ color: "var(--ink-3)" }}>{hint}</span>
                </span>
                {q.oldest ? <span className="hidden shrink-0 text-sm sm:block" style={{ color: "var(--ink-3)" }}>Oldest: {waitingSince(q.oldest).toLowerCase()}</span> : null}
                <span className="shrink-0 font-semibold">{action ? (sending ? "Sending…" : "Send now") : "Open"}</span>
              </Row>
            );
          })
        )}
      </div>
    </section>
  );
}

const quickActions = [
  { label: "Add product", Icon: HiOutlineCube, to: "/catalogue/products/add" },
  { label: "All orders", Icon: HiOutlineShoppingCart, to: "/orders/all" },
  { label: "Customers", Icon: HiOutlineUsers, to: "/customers/all" },
  { label: "Add coupon", Icon: HiOutlineTicket, to: "/marketing/coupons/add" },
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
  const [queue, setQueue] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(null);

  const fetchStats = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data } = await api.get("/api/v1/admin/getDashboardStats");
      setStats(data.stats ?? null);
      setQueue(Array.isArray(data.queue) ? data.queue : []);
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
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Dashboard</h1>
          <p className="admin-page-subtitle">
            Sales count paid orders only.
          </p>
        </div>
        <div className="flex shrink-0 flex-row-reverse items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => void fetchStats()}
            className="admin-btn-outline"
          >
            Refresh
          </button>
          <span className="text-sm text-zinc-500">{today}</span>
        </div>
      </div>

      {loadError ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {loadError} Refresh, or sign in again.
        </div>
      ) : null}

      {stats ? <ActionQueue queue={queue} onChange={() => void fetchStats()} /> : null}

      <h2 className="admin-section-title !mb-3">Your shop</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Total sales",
            value: formatMoneyTzs(stats?.total_revenue_tzs ?? 0),
            color: "text-zinc-900 dark:text-zinc-100",
            bg: "color-mix(in srgb, var(--admin-accent) 14%, transparent)",
            Icon: HiOutlineBanknotes,
            iconClass: "text-brand",
          },
          {
            label: "Orders",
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
            label: "Low stock",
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
                <p className="admin-stat-label">{kpi.label}</p>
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
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Pending", value: stats?.pending_orders ?? 0, color: "text-zinc-900 dark:text-zinc-100" },
          { label: "In transit", value: stats?.shipping_orders ?? 0, color: "text-zinc-900 dark:text-zinc-100" },
          { label: "Products", value: stats?.total_products ?? 0, color: "text-zinc-900 dark:text-zinc-100" },
        ].map((s) => (
          <div
            key={s.label}
            className="admin-card p-4"
          >
            <p className="admin-stat-label">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Revenue chart */}
        <div className="md:col-span-2 admin-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Sales, last 30 days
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
                  <p className="hidden w-full text-center text-xs text-zinc-500 lg:block">
                    {i % 5 === 0 ? bar.date?.slice(5).replace("-", "/") : "\u00a0"}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-36 text-zinc-400 text-sm">
              No sales yet
            </div>
          )}
        </div>

        {/* Recent orders */}
        <div className="admin-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Recent orders</h2>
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
                  <StatusBadge status={order.order_status} />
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
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Top products</h2>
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
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Shortcuts</h2>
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
