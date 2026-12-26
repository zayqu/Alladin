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
      <div className="p-6 max-w-2xl">
        <p className="text-sm text-zinc-500">Loading provider…</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/sourcing/providers"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden />
        </Link>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center border border-zinc-300 dark:border-zinc-700">
            <ProviderIcon className="w-6 h-6 text-zinc-600 dark:text-zinc-300" aria-hidden />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Configure provider</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 font-mono">{form.provider_code}</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
          Reference only
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Provider Details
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
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Notes for staff</label>
              <textarea
                value={form.instructions}
                onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                rows={4}
                maxLength={2000}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        <SourcingCredentialFields fields={form.credential_fields} values={form.credentials} onChange={(credentials) => setForm((f) => ({ ...f, credentials }))} />

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Options
          </h2>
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
      </form>
    </div>
  );
}
