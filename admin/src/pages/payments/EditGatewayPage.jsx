import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, EyeIcon, EyeSlashIcon, BoltIcon } from "@heroicons/react/24/outline";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import { gatewayIconByName } from "@/ui/iconHelpers.jsx";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useFormatMoney } from "@/hooks/formatMoney.js";

export default function EditGatewayPage() {
  const { formatMoneyTzs } = useFormatMoney();
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [showSecret, setShowSecret] = React.useState(false);
  const [stats, setStats] = React.useState({ txn_count: 0, volume_tzs: 0 });

  const [form, setForm] = React.useState({
    provider_code: "",
    display_name: "",
    description: "",
    fee_note: "",
    mode: "live",
    currency_code: "TZS",
    enabled: true,
    capture: true,
    sort_order: 0,
  });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/api/v1/admin/getGateway/${id}`);
        const g = data.gateway;
        if (!g || cancelled) return;
        setStats({ txn_count: g.txn_count ?? 0, volume_tzs: g.volume_tzs ?? 0 });
        setForm({
          provider_code: g.provider_code ?? "",
          display_name: g.display_name ?? "",
          description: g.description ?? "",
          fee_note: g.fee_note ?? "",
          mode: g.mode ?? "live",
          currency_code: g.currency_code ?? "TZS",
          enabled: !!g.is_active,
          capture: !!g.capture_immediately,
          sort_order: g.sort_order ?? 0,
        });
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load gateway"));
        navigate("/payments/gateways");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const GatewayIcon = gatewayIconByName(form.display_name);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/api/v1/admin/updateGateway/${id}`, {
        provider_code: form.provider_code.trim(),
        display_name: form.display_name.trim(),
        description: form.description || null,
        fee_note: form.fee_note || null,
        mode: form.mode,
        currency_code: form.currency_code,
        is_active: form.enabled,
        capture_immediately: form.capture,
        sort_order: Number(form.sort_order) || 0,
      });
      toast.success("Gateway updated");
      navigate("/payments/gateways");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not update gateway"));
    } finally {
      setSubmitting(false);
    }
  };

  const testConnection = () => {
    toast("Connection tests are not wired for stored credentials.");
  };

  if (loading) {
    return (
      <div className="p-6 max-w-2xl">
        <p className="text-sm text-zinc-500">Loading gateway…</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/payments/gateways"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden />
        </Link>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-300 dark:border-zinc-700">
            <GatewayIcon className="w-6 h-6 text-zinc-600 dark:text-zinc-300" aria-hidden />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Configure gateway</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 font-mono">{form.provider_code}</p>
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 ${
            form.mode === "live" ? "bg-emerald-500/15 text-emerald-400" : "bg-brand/15 text-brand"
          }`}
        >
          {form.mode === "live" ? (
            "Live"
          ) : (
            <>
              <HiOutlineExclamationTriangle className="w-3.5 h-3.5" aria-hidden />
              Test mode
            </>
          )}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 text-center">
          <p className="text-xs text-zinc-500">Completed payments</p>
          <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{stats.txn_count}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 text-center">
          <p className="text-xs text-zinc-500">Volume</p>
          <p className="text-xl font-bold text-brand mt-1">{formatMoneyTzs(stats.volume_tzs)}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 text-center">
          <p className="text-xs text-zinc-500">Health</p>
          <p className="text-xl font-bold text-emerald-400 mt-1">—</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Gateway Settings
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Provider code</label>
              <input
                value={form.provider_code}
                onChange={(e) => setForm((f) => ({ ...f, provider_code: e.target.value }))}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors font-mono"
                required
              />
              <p className="text-xs text-zinc-500 mt-1">Must match payments.provider for volume stats (e.g. selcom).</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Display name</label>
              <input
                value={form.display_name}
                onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Fee note</label>
              <input
                value={form.fee_note}
                onChange={(e) => setForm((f) => ({ ...f, fee_note: e.target.value }))}
                type="text"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Credentials (not stored)
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Publishable key</label>
              <input
                type="text"
                placeholder="Configure via .env / secrets manager"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors font-mono"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Secret key</label>
              <div className="relative">
                <input
                  type={showSecret ? "text" : "password"}
                  placeholder="Not persisted in this admin form"
                  className="w-full px-4 py-2.5 pr-12 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                  aria-label="Toggle visibility"
                >
                  {showSecret ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Options
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Mode</label>
              <select
                value={form.mode}
                onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value }))}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors"
              >
                <option value="test">Test Mode</option>
                <option value="live">Live Mode</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Currency</label>
              <select
                value={form.currency_code}
                onChange={(e) => setForm((f) => ({ ...f, currency_code: e.target.value }))}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="TZS">TZS</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Sort order</label>
            <input
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
              className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors"
            />
          </div>
          <div className="space-y-3 pt-1">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                checked={form.enabled}
                onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                type="checkbox"
                className="w-4 h-4 accent-brand"
              />
              <span className="text-sm text-zinc-600 dark:text-zinc-300">Gateway is enabled</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                checked={form.capture}
                onChange={(e) => setForm((f) => ({ ...f, capture: e.target.checked }))}
                type="checkbox"
                className="w-4 h-4 accent-brand"
              />
              <span className="text-sm text-zinc-600 dark:text-zinc-300">Auto-capture payments (informational)</span>
            </label>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-between">
          <button
            type="button"
            onClick={testConnection}
            className="px-5 py-2.5 rounded-lg bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-600 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-colors flex items-center gap-2"
          >
            <BoltIcon className="w-4 h-4" aria-hidden />
            Test connection
          </button>
          <div className="flex items-center gap-3">
            <Link
              to="/payments/gateways"
              className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="admin-btn-primary text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
