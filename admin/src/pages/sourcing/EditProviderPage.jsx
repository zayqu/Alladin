import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { sourcingIconByName } from "@/ui/iconHelpers.jsx";
import api from "@/api/http";
import SourcingCredentialFields from "@/components/SourcingCredentialFields.jsx";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

export default function EditProviderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);

  const [form, setForm] = React.useState({
    provider_code: "",
    display_name: "",
    description: "",
    instructions: "",
    credential_fields: [],
    credentials: {},
    enabled: false,
    sort_order: 0,
  });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/api/v1/admin/getSourcingProvider/${id}`);
        const p = data.provider;
        if (!p || cancelled) return;
        setForm({
          provider_code: p.provider_code ?? "",
          display_name: p.display_name ?? "",
          description: p.description ?? "",
          instructions: p.instructions ?? "",
          credential_fields: p.credential_fields ?? [],
          credentials: {},
          enabled: !!p.is_active,
          sort_order: p.sort_order ?? 0,
        });
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load provider"));
        navigate("/sourcing/providers");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const ProviderIcon = sourcingIconByName(form.display_name);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.put(`/api/v1/admin/updateSourcingProvider/${id}`, {
        provider_code: form.provider_code.trim(),
        display_name: form.display_name.trim(),
        description: form.description || null,
        instructions: form.instructions.trim() || null,
        credentials: form.credentials,
        is_active: form.enabled,
        sort_order: Number(form.sort_order) || 0,
      });
      toast.success("Sourcing provider updated");
      navigate("/sourcing/providers");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not update provider"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl">
        <p className="text-sm text-zinc-500">Loading provider…</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/sourcing/providers"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-300 dark:border-zinc-700">
            <ProviderIcon className="w-6 h-6 text-zinc-600 dark:text-zinc-300" aria-hidden />
          </div>
          <div>
            <h1 className="admin-page-title">Configure provider</h1>
            <p className="admin-page-subtitle">{form.provider_code}</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
          Reference only
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Provider Details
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
            <div>
              <label className="admin-label">Notes for staff</label>
              <textarea
                value={form.instructions}
                onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                rows={4}
                maxLength={2000}
                className="admin-input w-full"
              />
            </div>
          </div>
        </div>

        <SourcingCredentialFields fields={form.credential_fields} values={form.credentials} onChange={(credentials) => setForm((f) => ({ ...f, credentials }))} />

        <div className="admin-card p-5 space-y-4">
          <h2 className="admin-section-title">
            Options
          </h2>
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
            {submitting ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
