import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, GlobeAltIcon } from "@heroicons/react/24/outline";
import { HiOutlineCog6Tooth } from "react-icons/hi2";
import { gatewayIconByName } from "@/ui/iconHelpers.jsx";
import api from "@/api/http";
import GatewayCredentialFields from "@/components/GatewayCredentialFields.jsx";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const CUSTOM = "custom";

export default function AddGatewayPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = React.useState(false);

  const [integrations, setIntegrations] = React.useState([]);

  React.useEffect(() => {
    api
      .get("/api/v1/admin/getGateways")
      .then(({ data }) => {
        const added = new Set((data.gateways ?? []).map((g) => g.provider_code));
        setIntegrations((data.integrations ?? []).filter((p) => !added.has(p.provider_code)));
      })
      .catch((e) => toast.error(formatApiErrorMessage(e, "Could not load providers")));
  }, []);

  const providers = [
    ...integrations.map((p) => ({ value: p.provider_code, label: p.name, Icon: gatewayIconByName(p.name) })),
    { value: CUSTOM, label: "Custom", Icon: HiOutlineCog6Tooth },
  ];

  const [form, setForm] = React.useState({
    provider: "",
    customCode: "",
    instructions: "",
    name: "",
    description: "",
    credentials: {},
    mode: "test",
    currency: "TZS",
    enabled: false,
    capture: true,
  });

  const selected = integrations.find((p) => p.provider_code === form.provider);
  const needsInstructions = !!selected?.needs_instructions;
  const credentialFields = selected?.credential_fields;
  const providerLabel = providers.find((p) => p.value === form.provider)?.label || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = form.provider === CUSTOM ? form.customCode.trim().toLowerCase() : form.provider;
    if (!code) return;
    setSubmitting(true);
    try {
      await api.post("/api/v1/admin/addGateway", {
        provider_code: code,
        display_name: form.name.trim() || providerLabel,
        description: form.description || null,
        instructions: form.instructions.trim() || null,
        credentials: form.credentials,
        mode: form.mode,
        currency_code: form.currency,
        is_active: form.enabled,
        capture_immediately: form.capture,
      });
      toast.success("Gateway saved");
      navigate("/payments/gateways");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save gateway"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/payments/gateways"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div>
          <h1 className="admin-page-title">Add Payment Gateway</h1>
          <p className="admin-page-subtitle">Only connected providers can be switched on at checkout</p>
        </div>
      </div>

      <div className="admin-card p-5 space-y-4">
        <h2 className="admin-section-title">
          Select Provider
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {providers.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setForm((f) => ({ ...f, provider: p.value, credentials: {}, enabled: !!integrations.find((i) => i.provider_code === p.value)?.needs_instructions }))}
              className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all duration-150 ${
                form.provider === p.value
                  ? "border-brand bg-brand/10 text-brand"
                  : "border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 hover:border-zinc-600"
              }`}
            >
              <span className="mb-1.5 inline-flex items-center justify-center">
                <p.Icon className="w-8 h-8" aria-hidden />
              </span>
              <span className="text-xs font-medium">{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {form.provider ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="admin-card p-5 space-y-4">
            <h2 className="admin-section-title">
              Gateway Settings
            </h2>
            <div className="space-y-4">
              {form.provider === CUSTOM ? (
                <div>
                  <label className="admin-label">
                    Provider code <span className="text-red-400">*</span>
                  </label>
                  <input
                    value={form.customCode}
                    onChange={(e) => setForm((f) => ({ ...f, customCode: e.target.value }))}
                    type="text"
                    placeholder="e.g. azampay"
                    className="admin-input w-full"
                    required
                  />
                  <p className="text-xs text-zinc-500 mt-1">Saved switched off until this provider is connected to checkout.</p>
                </div>
              ) : null}
              <div>
                <label className="admin-label">
                  Display name <span className="text-red-400">*</span>
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  type="text"
                  placeholder={`e.g. ${providerLabel}`}
                  className="admin-input w-full"
                  required
                />
              </div>
              {needsInstructions ? (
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
                <label className="admin-label">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  type="text"
                  placeholder="Shown to customers at checkout"
                  className="admin-input w-full"
                />
              </div>
            </div>
          </div>

          <GatewayCredentialFields fields={credentialFields} values={form.credentials} onChange={(credentials) => setForm((f) => ({ ...f, credentials }))} />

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
                  value={form.currency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                  className="admin-input w-full"
                >
                  <option value="USD">USD — US Dollar</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="GBP">GBP — British Pound</option>
                  <option value="TZS">TZS — Tanzanian Shilling</option>
                </select>
              </div>
            </div>
            <div className="space-y-3 pt-1">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  checked={form.enabled}
                  onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                  type="checkbox"
                  className="w-4 h-4 accent-brand"
                />
                <span className="text-sm text-zinc-600 dark:text-zinc-300">Enable gateway immediately after saving</span>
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
              {submitting ? "Saving…" : "Save Gateway"}
            </button>
          </div>
        </form>
      ) : (
        <div className="admin-card p-12">
          <GlobeAltIcon className="w-10 h-10 text-zinc-600 mx-auto mb-3" aria-hidden />
          <p className="text-zinc-500">Select a payment provider above to continue</p>
        </div>
      )}
    </div>
  );
}
