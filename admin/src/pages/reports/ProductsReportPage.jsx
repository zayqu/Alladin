import React from "react";
import { Link } from "react-router-dom";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import {
  HiOutlineCube,
  HiOutlineShoppingBag,
  HiOutlineSparkles,
  HiOutlineSun,
} from "react-icons/hi2";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

function productReportGlyph(category) {
  const map = {
    Sunglasses: HiOutlineSun,
    Jewelry: HiOutlineSparkles,
    Bags: HiOutlineShoppingBag,
  };
  const n = String(category || "").toLowerCase();
  if (n.includes("watch")) return HiOutlineSun;
  const Icon = map[category] ?? HiOutlineCube;
  return <Icon className="w-5 h-5 text-zinc-500 dark:text-zinc-400" aria-hidden />;
}

const fmtPct = (v) => `${v >= 0 ? "▲" : "▼"} ${Math.abs(Number(v))}% vs last period`;

export default function ProductsReportPage() {
  const { formatMoneyTzs } = useFormatMoney();
  const [period, setPeriod] = React.useState("30d");
  const [loading, setLoading] = React.useState(true);
  const [kpis, setKpis] = React.useState(null);
  const [bestSellers, setBestSellers] = React.useState([]);
  const [slowMovers, setSlowMovers] = React.useState([]);
  const [categoryPerformance, setCategoryPerformance] = React.useState([]);
  const [stockAlerts, setStockAlerts] = React.useState([]);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/getProductsReport", { params: { period } });
      setKpis(data.kpis ?? null);
      setBestSellers(data.best_sellers ?? []);
      setSlowMovers(data.slow_movers ?? []);
      setCategoryPerformance(data.category_performance ?? []);
      setStockAlerts(data.stock_alerts ?? []);
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not load products report"));
      setKpis(null);
      setBestSellers([]);
      setSlowMovers([]);
      setCategoryPerformance([]);
      setStockAlerts([]);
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
            title: "Total Products",
            value: String(kpis.total_products ?? 0),
            sub: fmtPct(kpis.new_products_change_pct),
            subCls: Number(kpis.new_products_change_pct) >= 0 ? "text-emerald-400" : "text-red-400",
          },
          {
            title: "Units Sold",
            value: String(kpis.units_sold ?? 0),
            sub: fmtPct(kpis.units_sold_change_pct),
            subCls: Number(kpis.units_sold_change_pct) >= 0 ? "text-emerald-400" : "text-red-400",
          },
          {
            title: "Low Stock Items",
            value: String(kpis.low_stock_items ?? 0),
            sub: "Active · 1–5 units",
            subCls: "text-red-400",
          },
          {
            title: "Out of Stock",
            value: String(kpis.out_of_stock ?? 0),
            sub: "Needs restock",
            subCls: "text-orange-400",
          },
        ]
      : [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Products Report</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Best sellers, slow movers, and inventory insights</p>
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

      {loading ? <p className="text-sm text-zinc-500">Loading…</p> : null}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kRows.map((k) => (
          <div key={k.title} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">{k.title}</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{k.value}</p>
            <p className={`text-xs mt-1.5 ${k.subCls}`}>{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Best Sellers</h2>
            <span className="text-xs text-zinc-500">by units sold</span>
          </div>
          <div className="space-y-3">
            {bestSellers.length === 0 ? (
              <p className="text-sm text-zinc-500">No units sold in this period.</p>
            ) : (
              bestSellers.map((product, i) => (
                <div key={product.id} className="flex items-center gap-3">
                  <span
                    className={`text-lg font-bold w-6 text-center ${
                      ["text-brand", "text-zinc-500 dark:text-zinc-400", "text-zinc-500"][Math.min(i, 2)] ?? ""
                    }`}
                  >
                    {i + 1}
                  </span>
                  <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                    {productReportGlyph(product.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{product.name}</p>
                    <p className="text-xs text-zinc-500">{product.category}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-brand">{product.units} units</p>
                    <p className="text-xs text-zinc-500">{formatMoneyTzs(product.revenue_tzs)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Slow Movers</h2>
            <span className="text-xs text-red-400">no paid sales this period · in stock</span>
          </div>
          <div className="space-y-3">
            {slowMovers.length === 0 ? (
              <p className="text-sm text-zinc-500">Nothing flagged.</p>
            ) : (
              slowMovers.map((product) => (
                <div key={product.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                    {productReportGlyph(product.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">{product.name}</p>
                    <p className="text-xs text-zinc-500">{product.category}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">{product.stock} in stock</p>
                    <p className="text-xs text-red-400">{formatMoneyTzs(product.period_revenue_tzs)} rev.</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Category Performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="text-left pb-3 text-zinc-500 dark:text-zinc-400 font-medium">Category</th>
                <th className="text-left pb-3 text-zinc-500 dark:text-zinc-400 font-medium">Products</th>
                <th className="text-left pb-3 text-zinc-500 dark:text-zinc-400 font-medium">Units Sold</th>
                <th className="text-left pb-3 text-zinc-500 dark:text-zinc-400 font-medium">Revenue</th>
                <th className="text-left pb-3 text-zinc-500 dark:text-zinc-400 font-medium">Avg Price</th>
                <th className="text-left pb-3 text-zinc-500 dark:text-zinc-400 font-medium">Growth</th>
              </tr>
            </thead>
            <tbody>
              {categoryPerformance.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 text-zinc-500">
                    No category sales yet.
                  </td>
                </tr>
              ) : (
                categoryPerformance.map((cat) => (
                  <tr key={cat.name} className="border-b border-zinc-800/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 text-zinc-900 dark:text-zinc-100 font-medium">{cat.name}</td>
                    <td className="py-3 text-zinc-500 dark:text-zinc-400">{cat.products}</td>
                    <td className="py-3 text-zinc-600 dark:text-zinc-300">{cat.unitsSold}</td>
                    <td className="py-3 text-brand font-semibold">{formatMoneyTzs(cat.revenue_tzs)}</td>
                    <td className="py-3 text-zinc-600 dark:text-zinc-300">{formatMoneyTzs(cat.avg_price_tzs)}</td>
                    <td className="py-3">
                      <span className={Number(cat.growth_pct) >= 0 ? "text-emerald-400" : "text-red-400"}>
                        {Number(cat.growth_pct) >= 0 ? "▲" : "▼"} {Math.abs(Number(cat.growth_pct))}%{" "}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Stock Alerts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stockAlerts.length === 0 ? (
            <p className="text-sm text-zinc-500">No active stock alerts.</p>
          ) : (
            stockAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex items-center gap-3 p-3 rounded-lg border ${
                  alert.level === "out"
                    ? "bg-red-500/5 border-red-500/20"
                    : "bg-orange-500/5 border-orange-500/20"
                }`}
              >
                <div className="flex-1">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{alert.name}</p>
                  <p className={`text-xs ${alert.level === "out" ? "text-red-400" : "text-orange-400"}`}>
                    {alert.level === "out" ? "Out of stock" : `Only ${alert.stock} left`}
                  </p>
                </div>
                <Link
                  to={`/inventory/stock/edit/${alert.id}`}
                  className="text-xs px-2 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 transition-colors"
                >
                  Adjust stock
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
