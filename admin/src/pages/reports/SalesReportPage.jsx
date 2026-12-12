import React from "react";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { PaymentMethodGlyph } from "@/ui/iconHelpers.jsx";

const fmtPct = (v) => `${v >= 0 ? "▲" : "▼"} ${Math.abs(Number(v))}% vs last period`;

export default function SalesReportPage() {
  const { formatMoneyTzs } = useFormatMoney();
  const [period, setPeriod] = React.useState("30d");
  const [loading, setLoading] = React.useState(true);
  const [kpis, setKpis] = React.useState(null);
  const [chart, setChart] = React.useState([]);
  const [categorySales, setCategorySales] = React.useState([]);
  const [recentOrders, setRecentOrders] = React.useState([]);
  const [paymentMethods, setPaymentMethods] = React.useState([]);

  const fetchReport = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/getSalesReport", { params: { period } });
      setKpis(data.kpis ?? null);
      setChart(Array.isArray(data.chart) ? data.chart : []);
      setCategorySales(Array.isArray(data.category_sales) ? data.category_sales : []);
      setRecentOrders(Array.isArray(data.recent_orders) ? data.recent_orders : []);
      setPaymentMethods(Array.isArray(data.payment_methods) ? data.payment_methods : []);
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not load sales report"));
      setKpis(null);
      setChart([]);
      setCategorySales([]);
      setRecentOrders([]);
      setPaymentMethods([]);
    } finally {
      setLoading(false);
    }
  }, [period]);

  React.useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const maxRev = React.useMemo(() => Math.max(1, ...chart.map((d) => Number(d.revenue_tzs) || 0)), [chart]);

  const kpiCards =
    kpis && !loading
      ? [
          {
            label: "Total Revenue",
            value: formatMoneyTzs(kpis.total_revenue_tzs),
            color: "text-brand",
            change: kpis.total_revenue_change_pct,
          },
          {
            label: "Total Orders",
            value: String(kpis.total_orders ?? 0),
            color: "text-zinc-900 dark:text-zinc-100",
            change: kpis.total_orders_change_pct,
          },
          {
            label: "Avg Order Value",
            value: formatMoneyTzs(kpis.avg_order_value_tzs),
            color: "text-blue-400",
            change: kpis.avg_order_value_change_pct,
          },
          {
            label: "Refunds (period)",
            value: formatMoneyTzs(kpis.refunds_tzs),
            color: "text-red-400",
            change: kpis.refunds_change_pct,
          },
        ]
      : [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Sales Report</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Revenue and order analytics overview</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="12m">Last 12 months</option>
          </select>
          <button
            type="button"
            onClick={() => toast("CSV export coming soon")}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-600 dark:text-zinc-300 text-sm hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          >
            <ArrowDownTrayIcon className="w-4 h-4" aria-hidden />
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">Loading report…</p>
      ) : null}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">{kpi.label}</p>
            <p className={`text-2xl font-bold mt-1 ${kpi.color}`}>{kpi.value}</p>
            <p className={`text-xs mt-1.5 ${Number(kpi.change) >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {fmtPct(kpi.change)}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Revenue Over Time</h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Paid orders · {period}</span>
        </div>
        <div className="flex items-end gap-1.5 h-48 pt-4 overflow-x-auto">
          {(chart.length ? chart : [{ label: "—", revenue_tzs: 0 }]).map((bar, i) => (
            <div key={`${bar.label}-${i}`} className="flex-1 flex flex-col items-center gap-1 group min-w-[18px]">
              <div className="w-full flex flex-col items-center gap-0.5">
                <div
                  title={formatMoneyTzs(bar.revenue_tzs)}
                  className="w-full bg-brand rounded-t-sm transition-all duration-300 group-hover:bg-brand-hover min-h-1"
                  style={{ height: `${(Number(bar.revenue_tzs) / maxRev) * 160}px` }}
                />
              </div>
              <p className="text-[10px] text-zinc-600 rotate-45 origin-left mt-2 whitespace-nowrap">{bar.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Revenue by Category</h2>
          <div className="space-y-3">
            {categorySales.length === 0 ? (
              <p className="text-sm text-zinc-500">No category revenue in this period.</p>
            ) : (
              categorySales.map((cat) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-600 dark:text-zinc-300">{cat.name}</span>
                    <span className="text-brand font-semibold">{formatMoneyTzs(cat.revenue_tzs)}</span>
                  </div>
                  <div className="w-full h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, cat.percent)}%` }} />
                  </div>
                  <p className="text-xs text-zinc-600">
                    {cat.percent}% of category mix · {cat.orders} orders
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Recent Paid Orders</h2>
          <div className="space-y-2">
            {recentOrders.length === 0 ? (
              <p className="text-sm text-zinc-500">No paid orders in this window.</p>
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-3 bg-zinc-100 dark:bg-zinc-800/50 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">#{order.order_number}</p>
                    <p className="text-xs text-zinc-500">
                      {order.customer_name} · {order.created_at ? new Date(order.created_at).toLocaleString() : "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-brand">{formatMoneyTzs(order.total_tzs)}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
                      {order.order_status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Payment Methods Breakdown</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {paymentMethods.length === 0 ? (
            <p className="text-sm text-zinc-500 col-span-full">No payment mix data.</p>
          ) : (
            paymentMethods.map((pm) => (
              <div
                key={pm.payment_method}
                className="bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-300 dark:border-zinc-700 rounded-xl p-4 text-center"
              >
                <p className="flex justify-center mb-1">
                  <PaymentMethodGlyph method={pm.ui_method} className="w-7 h-7 text-zinc-600 dark:text-zinc-300" />
                </p>
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{pm.label}</p>
                <p className="text-lg font-bold text-brand mt-1">{pm.percent}%</p>
                <p className="text-xs text-zinc-500">{pm.count} orders</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
