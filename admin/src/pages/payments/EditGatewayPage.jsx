import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, BoltIcon } from "@heroicons/react/24/outline";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";
import { gatewayIconByName } from "@/ui/iconHelpers.jsx";
import api from "@/api/http";
import GatewayCredentialFields from "@/components/GatewayCredentialFields.jsx";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useFormatMoney } from "@/hooks/formatMoney.js";

export default function EditGatewayPage() {
  const { formatMoneyTzs } = useFormatMoney();
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [stats, setStats] = React.useState({ txn_count: 0, volume_tzs: 0 });

  const [form, setForm] = React.useState({
    provider_code: "",
    display_name: "",
    description: "",
    fee_note: "",
    instructions: "",
    needs_instructions: false,
    credential_fields: [],
    credentials: {},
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
          instructions: g.instructions ?? "",
          needs_instructions: !!g.needs_instructions,
          credential_fields: g.credential_fields ?? [],
          credentials: {},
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
        instructions: form.instructions.trim() || null,
        credentials: form.credentials,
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

  if (loading) {
    return (
      <div className="max-w-2xl">
        <p className="text-sm text-zinc-500">Loading gateway…</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/payments/gateways"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-300 dark:border-zinc-700">
            <GatewayIcon className="w-6 h-6 text-zinc-600 dark:text-zinc-300" aria-hidden />
          </div>
          <div>
            <h1 className="admin-page-title">Configure gateway</h1>
            <p className="admin-page-subtitle">{form.provider_code}</p>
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
        <div className="admin-card p-4">
          <p className="text-xs text-zinc-500">Completed payments</p>
          <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{stats.txn_count}</p>
        </div>
        <div className="admin-card p-4">
          <p className="text-xs text-zinc-500">Volume</p>
          <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{formatMoneyTzs(stats.volume_tzs)}</p>
        </div>
        <div className="admin-card p-4">
          <p className="text-xs text-zinc-500">Health</p>
          <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">—</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Gateway Settings
          </h2>
          <div className="space-y-4">
            <div>
              <label className="admin-label">Provider code</label>
              <input
                value={form.provider_code}
                onChange={(e) => setForm((f) => ({ ...f, provider_code: e.target.value }))}
                type="text"
                className="admin-input w-full font-mono"
                required
              />
              <p className="text-xs text-zinc-500 mt-1">Must match payments.provider for volume stats (e.g. paypal).</p>
            </div>
            <div>
              <label className="admin-label">Display name</label>
              <input
                value={form.display_name}
                onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))}
                type="text"
                className="admin-input w-full"
                required
              />
            </div>
            <div>
              <label className="admin-label">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                type="text"
                className="admin-input w-full"
              />
            </div>
              {form.needs_instructions ? (
                <div>
                  <label className="admin-label">
                    Bank details for customers
                  </label>
                  <textarea
                    value={form.instructions}
                    onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                    rows={5}
                    maxLength={2000}
                    placeholder={"Bank name\nAccount name\nAccount number\nUse your order number as the reference"}
                    className="admin-input w-full"
                  />
                  <p className="text-xs text-zinc-500 mt-1">
                    Shown only after a customer places an order. Check every digit before saving.
                  </p>
                </div>
              ) : null}
            <div>
              <label className="admin-label">Fee note</label>
              <input
                value={form.fee_note}
                onChange={(e) => setForm((f) => ({ ...f, fee_note: e.target.value }))}
                type="text"
                className="admin-input w-full"
              />
            </div>
          </div>
        </div>

        <GatewayCredentialFields fields={form.credential_fields} values={form.credentials} onChange={(credentials) => setForm((f) => ({ ...f, credentials }))} />

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Options
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="admin-label">Mode</label>
              <select
                value={form.mode}
                onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value }))}
                className="admin-input w-full"
              >
                <option value="test">Test Mode</option>
                <option value="live">Live Mode</option>
              </select>
            </div>
            <div>
              <label className="admin-label">Currency</label>
              <select
                value={form.currency_code}
                onChange={(e) => setForm((f) => ({ ...f, currency_code: e.target.value }))}
                className="admin-input w-full"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="TZS">TZS</option>
              </select>
            </div>
          </div>
          <div>
            <label className="admin-label">Sort order</label>
            <input
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
              className="admin-input w-full"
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

        <div className="flex items-center gap-3 justify-end">
          <div className="flex items-center gap-3">
            <Link
              to="/payments/gateways"
              className="admin-btn-outline"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="admin-btn-primary"
            >
              {submitting ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
