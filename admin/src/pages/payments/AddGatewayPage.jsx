import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, EyeIcon, EyeSlashIcon, GlobeAltIcon } from "@heroicons/react/24/outline";
import {
  HiOutlineBolt,
  HiOutlineGlobeAlt,
  HiOutlineDevicePhoneMobile,
  HiOutlineSquares2X2,
  HiOutlineBuildingLibrary,
  HiOutlineBanknotes,
  HiOutlineCog6Tooth,
  HiOutlineLockClosed,
} from "react-icons/hi2";
import { FaPaypal } from "react-icons/fa6";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const PROVIDER_MAP = {
  stripe: { code: "stripe", fee: "Refer to Stripe pricing" },
  paypal: { code: "paypal", fee: "Refer to PayPal pricing" },
  flutterwave: { code: "flutterwave", fee: "Typ. 1.4% + FX" },
  mpesa: { code: "mpesa", fee: "Typ. ~1%" },
  square: { code: "square", fee: "Refer to Square pricing" },
  bank: { code: "bank_transfer", fee: "Manual / reconciliation" },
  cod: { code: "cash_on_delivery", fee: "Free" },
  custom: { code: "custom", fee: "Variable" },
};

export default function AddGatewayPage() {
  const navigate = useNavigate();
  const [showSecret, setShowSecret] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const providers = [
    { value: "stripe", label: "Stripe", Icon: HiOutlineBolt },
    { value: "paypal", label: "PayPal", Icon: FaPaypal },
    { value: "flutterwave", label: "Flutterwave", Icon: HiOutlineGlobeAlt },
    { value: "mpesa", label: "M-Pesa", Icon: HiOutlineDevicePhoneMobile },
    { value: "square", label: "Square", Icon: HiOutlineSquares2X2 },
    { value: "bank", label: "Bank Transfer", Icon: HiOutlineBuildingLibrary },
    { value: "cod", label: "Cash/COD", Icon: HiOutlineBanknotes },
    { value: "custom", label: "Custom", Icon: HiOutlineCog6Tooth },
  ];

  const [form, setForm] = React.useState({
    provider: "",
    name: "",
    description: "",
    publicKey: "",
    secretKey: "",
    webhookSecret: "",
    mode: "test",
    currency: "TZS",
    enabled: true,
    capture: true,
  });

  const providerLabel = providers.find((p) => p.value === form.provider)?.label || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const map = PROVIDER_MAP[form.provider];
    if (!map) return;
    setSubmitting(true);
    try {
      await api.post("/api/v1/admin/addGateway", {
        provider_code: map.code,
        display_name: form.name.trim() || providerLabel,
        description: form.description || null,
        fee_note: map.fee,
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
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/payments/gateways"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Add Payment Gateway</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Register a processor entry for reporting & operations</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
          Select Provider
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {providers.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setForm((f) => ({ ...f, provider: p.value }))}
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
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
              Gateway Settings
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                  Display name <span className="text-red-400">*</span>
                </label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  type="text"
                  placeholder={`e.g. ${providerLabel}`}
                  className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  type="text"
                  placeholder="Shown internally in admin"
                  className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors"
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
              Credentials (reference only)
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Public / publishable key</label>
                <input
                  value={form.publicKey}
                  onChange={(e) => setForm((f) => ({ ...f, publicKey: e.target.value }))}
                  type="text"
                  placeholder="Not persisted — configure in server environment for live checkout"
                  className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Secret key</label>
                <div className="relative">
                  <input
                    value={form.secretKey}
                    onChange={(e) => setForm((f) => ({ ...f, secretKey: e.target.value }))}
                    type={showSecret ? "text" : "password"}
                    placeholder="Never stored in database"
                    className="w-full px-4 py-2.5 pr-12 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                    aria-label={showSecret ? "Hide secret" : "Show secret"}
                  >
                    {showSecret ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Webhook secret</label>
                <input
                  value={form.webhookSecret}
                  onChange={(e) => setForm((f) => ({ ...f, webhookSecret: e.target.value }))}
                  type="password"
                  placeholder="Not persisted"
                  className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors font-mono"
                />
              </div>
            </div>
            <div className="mt-2 p-3 bg-brand/10 border border-brand/20 rounded-lg flex gap-2 items-start">
              <HiOutlineLockClosed className="w-4 h-4 text-brand/80 shrink-0 mt-0.5" aria-hidden />
              <p className="text-xs text-brand/80">
                Secrets are intentionally not saved here; Selcom and COD still read from Laravel configuration today.
              </p>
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
                  value={form.currency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand transition-colors"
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
              className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="admin-btn-primary text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Save Gateway"}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-800/50 border-dashed rounded-xl p-12 text-center">
          <GlobeAltIcon className="w-10 h-10 text-zinc-600 mx-auto mb-3" aria-hidden />
          <p className="text-zinc-500">Select a payment provider above to continue</p>
        </div>
      )}
    </div>
  );
}
