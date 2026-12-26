import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, GlobeAltIcon } from "@heroicons/react/24/outline";
import { HiOutlineCog6Tooth } from "react-icons/hi2";
import { sourcingIconByName } from "@/ui/iconHelpers.jsx";
import api from "@/api/http";
import SourcingCredentialFields from "@/components/SourcingCredentialFields.jsx";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const CUSTOM = "custom";

export default function AddProviderPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = React.useState(false);

  const [candidates, setCandidates] = React.useState([]);

  React.useEffect(() => {
    api
      .get("/api/v1/admin/getSourcingProviders")
      .then(({ data }) => setCandidates(data.candidates ?? []))
      .catch((e) => toast.error(formatApiErrorMessage(e, "Could not load providers")));
  }, []);

  const options = [
    ...candidates.map((p) => ({ value: p.provider_code, label: p.name, Icon: sourcingIconByName(p.name) })),
    { value: CUSTOM, label: "Custom", Icon: HiOutlineCog6Tooth },
  ];

  const [form, setForm] = React.useState({
    provider: "",
    customCode: "",
    name: "",
    description: "",
    instructions: "",
    credentials: {},
    enabled: false,
  });

  const selected = candidates.find((p) => p.provider_code === form.provider);
  const credentialFields = selected?.credential_fields;
  const providerLabel = options.find((p) => p.value === form.provider)?.label || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const code = form.provider === CUSTOM ? form.customCode.trim().toLowerCase() : form.provider;
    if (!code) return;
    setSubmitting(true);
    try {
      await api.post("/api/v1/admin/addSourcingProvider", {
        provider_code: code,
        display_name: form.name.trim() || providerLabel,
        description: form.description || null,
        instructions: form.instructions.trim() || null,
        credentials: form.credentials,
        is_active: form.enabled,
      });
      toast.success("Sourcing provider saved");
      navigate("/sourcing/providers");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save provider"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/sourcing/providers"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div>
          <h1 className="admin-page-title">Add Sourcing Provider</h1>
          <p className="admin-page-subtitle">
            A reference entry only — nothing here connects to a live API until that is built separately and approved.
          </p>
        </div>
      </div>

      <div className="admin-card p-5 space-y-4">
        <h2 className="admin-section-title">
          Select Provider
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {options.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setForm((f) => ({ ...f, provider: p.value, credentials: {} }))}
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
              Provider Details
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
                    placeholder="e.g. my_supplier"
                    className="admin-input w-full"
                    required
                  />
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
              <div>
                <label className="admin-label">Description</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  type="text"
                  placeholder="A short note on what this provider is for"
                  className="admin-input w-full"
                />
              </div>
              <div>
                <label className="admin-label">Notes for staff</label>
                <textarea
                  value={form.instructions}
                  onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                  rows={4}
                  maxLength={2000}
                  placeholder={"Account email, portal link, MOQ rules, anything worth remembering about this provider"}
                  className="admin-input w-full"
                />
              </div>
            </div>
          </div>

          <SourcingCredentialFields fields={credentialFields} values={form.credentials} onChange={(credentials) => setForm((f) => ({ ...f, credentials }))} />

          <div className="admin-card p-5">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                checked={form.enabled}
                onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
                type="checkbox"
                className="w-4 h-4 accent-brand"
              />
              <span className="text-sm text-zinc-600 dark:text-zinc-300">
                Mark as the provider currently in use (a note for staff — this does not connect to anything)
              </span>
            </label>
          </div>

          <div className="flex items-center gap-3 justify-end">
            <Link
              to="/sourcing/providers"
              className="admin-btn-outline"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="admin-btn-primary"
            >
              {submitting ? "Saving…" : "Save Provider"}
            </button>
          </div>
        </form>
      ) : (
        <div className="admin-card p-12">
          <GlobeAltIcon className="w-10 h-10 text-zinc-600 mx-auto mb-3" aria-hidden />
          <p className="text-zinc-500">Select a provider above to continue</p>
        </div>
      )}
    </div>
  );
}
