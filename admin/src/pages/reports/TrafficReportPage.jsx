import React from "react";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

export default function TrafficReportPage() {
  const [period, setPeriod] = React.useState("30d");
  const [loading, setLoading] = React.useState(true);
  const [disclaimer, setDisclaimer] = React.useState("");
  const [kpis, setKpis] = React.useState([]);
  const [sessionData, setSessionData] = React.useState([]);
  const [trafficSources, setTrafficSources] = React.useState([]);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/getTrafficReport", { params: { period } });
      setDisclaimer(data.disclaimer ?? "");
      setKpis(Array.isArray(data.kpis) ? data.kpis : []);
      setSessionData(Array.isArray(data.session_data) ? data.session_data : []);
      setTrafficSources(Array.isArray(data.traffic_sources) ? data.traffic_sources : []);
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not load traffic report"));
      setDisclaimer("");
      setKpis([]);
      setSessionData([]);
      setTrafficSources([]);
    } finally {
      setLoading(false);
    }
  }, [period]);

  React.useEffect(() => {
    load();
  }, [load]);

  const maxSessions = React.useMemo(() => Math.max(1, ...sessionData.map((d) => Number(d.sessions) || 0)), [sessionData]);

  const formatKpiValue = (k) => {
    if (k.suffix === "%") return `${Number(k.raw).toFixed(1)}%`;
    if (k.value_key === "orders") return String(k.raw ?? 0);
    if (k.value_key === "avg_day") return String(k.raw ?? 0);
    return String(k.raw ?? "—");
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Traffic Report</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Operational signals derived from orders</p>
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

      {disclaimer ? (
        <div className="rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-brand">{disclaimer}</div>
      ) : null}

      {loading ? <p className="text-sm text-zinc-500">Loading…</p> : null}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">{kpi.label}</p>
            <p className="text-2xl font-bold mt-1 text-zinc-900 dark:text-zinc-100">{formatKpiValue(kpi)}</p>
            <p className="text-xs mt-1.5 text-zinc-500">
              {kpi.change_pct != null ? (
                <span className={Number(kpi.change_pct) >= 0 ? "text-emerald-400" : "text-red-400"}>
                  {Number(kpi.change_pct) >= 0 ? "▲" : "▼"} {Math.abs(Number(kpi.change_pct))}% vs last period
                </span>
              ) : (
                <span className="text-zinc-500">Current window</span>
              )}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Orders per day</h2>
        <div className="flex items-end gap-1.5 h-40 pt-4 overflow-x-auto">
          {(sessionData.length ? sessionData : [{ label: "—", sessions: 0, today: false }]).map((day, i) => (
            <div key={`${day.label}-${i}`} className="flex-1 flex flex-col items-center gap-1 group cursor-pointer min-w-[14px]">
              <div
                title={`${day.sessions} orders`}
                className={`w-full rounded-t-sm transition-all duration-300 min-h-1 ${
                  day.today ? "bg-brand group-hover:bg-brand-hover" : "bg-zinc-200 dark:bg-zinc-700 group-hover:bg-zinc-600"
                }`}
                style={{ height: `${(Number(day.sessions) / maxSessions) * 120}px` }}
              />
              <p className="text-[9px] text-zinc-600 truncate w-full text-center">{day.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Mix by payment method</h2>
        <p className="text-xs text-zinc-500">Counts all orders placed in range (paid + unpaid).</p>
        <div className="space-y-3">
          {trafficSources.length === 0 ? (
            <p className="text-sm text-zinc-500">No orders to chart.</p>
          ) : (
            trafficSources.map((source) => (
              <div key={source.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-300">{source.name}</span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    {Number(source.sessions).toLocaleString()} ({source.percent}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, source.percent)}%`, backgroundColor: source.color }} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
