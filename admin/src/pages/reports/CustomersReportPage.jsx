import React from "react";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import {
  HiOutlineBuildingOffice2,
  HiOutlineStar,
  HiOutlineUser,
} from "react-icons/hi2";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const SEGMENT_ICONS = {
  vip: HiOutlineStar,
  wholesale: HiOutlineBuildingOffice2,
  regular: HiOutlineUser,
};

const fmtPct = (v) => `${Number(v) >= 0 ? "▲" : "▼"} ${Math.abs(Number(v))}% vs last period`;

export default function CustomersReportPage() {
  const { formatMoneyTzs } = useFormatMoney();
  const [period, setPeriod] = React.useState("30d");
  const [loading, setLoading] = React.useState(true);
  const [kpis, setKpis] = React.useState(null);
  const [segments, setSegments] = React.useState([]);
  const [topCustomers, setTopCustomers] = React.useState([]);
  const [checkoutAudience, setCheckoutAudience] = React.useState([]);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/getCustomersReport", { params: { period, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } });
      setKpis(data.kpis ?? null);
      setSegments(Array.isArray(data.segments) ? data.segments : []);
      setTopCustomers(Array.isArray(data.top_customers) ? data.top_customers : []);
      setCheckoutAudience(Array.isArray(data.checkout_audience) ? data.checkout_audience : []);
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not load customers report"));
      setKpis(null);
      setSegments([]);
      setTopCustomers([]);
      setCheckoutAudience([]);
    } finally {
      setLoading(false);
    }
  }, [period]);

  React.useEffect(() => {
    load();
  }, [load]);

  const kRows =
    kpis && !loading
      ? [
          {
            title: "Total Customers",
            value: String(kpis.total_customers ?? 0),
            sub: fmtPct(kpis.total_customers_change_pct),
            valCls: "text-zinc-900 dark:text-zinc-100",
            subCls: Number(kpis.total_customers_change_pct) >= 0 ? "text-emerald-400" : "text-red-400",
          },
          {
            title: "New Customers",
            value: String(kpis.new_customers ?? 0),
            sub: fmtPct(kpis.new_customers_change_pct),
            valCls: "text-zinc-900 dark:text-zinc-100",
            subCls: Number(kpis.new_customers_change_pct) >= 0 ? "text-emerald-400" : "text-red-400",
          },
          {
            title: "Avg. Lifetime Value",
            value: formatMoneyTzs(kpis.avg_ltv_tzs),
            sub: "Among buyers with paid orders",
            valCls: "text-zinc-900 dark:text-zinc-100",
            subCls: "text-zinc-500",
          },
          {
            title: "Repeat Buyers",
            value: `${kpis.repeat_buyers_pct ?? 0}%`,
            sub: fmtPct(kpis.repeat_buyers_change_pct),
            valCls: "text-zinc-900 dark:text-zinc-100",
            subCls: Number(kpis.repeat_buyers_change_pct) >= 0 ? "text-emerald-400" : "text-red-400",
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Customers Report</h1>
          <p className="admin-page-subtitle">Customer growth, retention, and lifetime value</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="admin-input"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="12m">Last 12 months</option>
          </select>
          <button
            type="button"
            onClick={() => toast("CSV export coming soon")}
            className="admin-btn-outline"
          >
            <ArrowDownTrayIcon className="w-4 h-4" aria-hidden />
          </button>
        </div>
      </div>

      {loading ? <p className="text-sm text-zinc-500">Loading…</p> : null}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kRows.map((k) => (
          <div key={k.title} className="admin-card p-4">
            <p className="admin-stat-label">{k.title}</p>
            <p className={`text-2xl font-bold mt-1 ${k.valCls}`}>{k.value}</p>
            <p className={`text-xs mt-1.5 ${k.subCls}`}>{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {segments.map((seg) => {
          const Icon = SEGMENT_ICONS[seg.key] ?? HiOutlineUser;
          return (
            <div
              key={seg.key}
              className="admin-card p-5 space-y-3"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-xl border"
                  style={{
                    backgroundColor: `${seg.color}22`,
                    borderColor: `${seg.color}44`,
                  }}
                >
                  <Icon className="w-5 h-5" style={{ color: seg.color }} aria-hidden />
                </div>
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">{seg.name}</p>
                  <p className="text-xs text-zinc-500">{seg.count} customers</p>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-500">
                  <span>Share</span>
                  <span className="text-zinc-600 dark:text-zinc-300">{seg.percent}%</span>
                </div>
                <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, seg.percent)}%`, backgroundColor: seg.color }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-lg p-2 text-center" style={{ background: "var(--surface-2)" }}>
                  <p className="text-xs text-zinc-500">Avg LTV</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{formatMoneyTzs(seg.avg_ltv_tzs)}</p>
                </div>
                <div className="rounded-lg p-2 text-center" style={{ background: "var(--surface-2)" }}>
                  <p className="text-xs text-zinc-500">Avg Orders</p>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{seg.avg_orders}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="admin-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Top Customers by Lifetime Value</h2>
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th>Customer</th>
                <th>Group</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Last Order</th>
              </tr>
            </thead>
            <tbody>
              {topCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-zinc-500">
                    No registered buyers with paid orders yet.
                  </td>
                </tr>
              ) : (
                topCustomers.map((customer, i) => (
                  <tr key={customer.id}>
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-zinc-600 w-4">{i + 1}</span>
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand to-brand-hover flex items-center justify-center text-zinc-900 font-bold text-xs">
                          {customer.name?.charAt(0) ?? "?"}
                        </div>
                        <div>
                          <p className="font-medium text-zinc-900 dark:text-zinc-100">{customer.name}</p>
                          <p className="text-xs text-zinc-500">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          customer.group === "VIP"
                            ? "bg-purple-500/15 text-purple-400"
                            : customer.group === "Wholesale"
                              ? "bg-blue-500/15 text-blue-400"
                              : "bg-zinc-200/60 dark:bg-zinc-700/50 text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {customer.group}
                      </span>
                    </td>
                    <td className="py-3 text-zinc-600 dark:text-zinc-300">{customer.orders}</td>
                    <td className="py-3 text-zinc-900 dark:text-zinc-100 font-semibold">{formatMoneyTzs(customer.spent_tzs)}</td>
                    <td className="py-3 text-zinc-500 text-xs">
                      {customer.last_order_at ? new Date(customer.last_order_at).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="admin-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Paid checkout audience</h2>
        <p className="text-xs text-zinc-500">
          Derived from paid orders in the selected period (not marketing attribution).
        </p>
        <div className="space-y-3">
          {checkoutAudience.length === 0 ? (
            <p className="text-sm text-zinc-500">No paid orders in this period.</p>
          ) : (
            checkoutAudience.map((ch) => (
              <div key={ch.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-300">{ch.name}</span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {ch.count} orders ({ch.percent}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, ch.percent)}%`, backgroundColor: ch.color }} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
