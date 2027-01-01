import React from "react";
import { CalculatorIcon, PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";
import { PermissionActionButton } from "@/components/SubmenuActions.jsx";
import PermissionGate from "@/components/PermissionGate.jsx";

const SUBMENU = "set-tax";

const TAX_CLASSES = [
  { value: "standard", label: "Standard" },
  { value: "reduced", label: "Reduced" },
  { value: "zero", label: "Zero" },
];

const BASED_ON = [
  { value: "shipping", label: "Shipping address" },
  { value: "billing", label: "Billing address" },
  { value: "store", label: "Store" },
];

function emptyModal() {
  return {
    name: "",
    region_label: "",
    country_code: "",
    rate_percent: "",
    priority: "1",
    tax_class: "standard",
    based_on: "shipping",
    is_active: true,
  };
}

export default function TaxSettingsPage() {
  const [rules, setRules] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [showModal, setShowModal] = React.useState(false);
  const [editId, setEditId] = React.useState(null);
  const [form, setForm] = React.useState(emptyModal());
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/getTaxRules", { params: { per_page: 200 } });
      setRules(asList(data.tax_rules));
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not load tax rules"));
      setRules([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const openAdd = () => {
    setEditId(null);
    setForm(emptyModal());
    setShowModal(true);
  };

  const openEdit = (r) => {
    setEditId(r.id);
    setForm({
      name: r.name ?? "",
      region_label: r.region_label ?? "",
      country_code: r.country_code ?? "",
      rate_percent: String(r.rate_percent ?? ""),
      priority: String(r.priority ?? 1),
      tax_class: r.tax_class ?? "standard",
      based_on: r.based_on ?? "shipping",
      is_active: Boolean(r.is_active),
    });
    setShowModal(true);
  };

  const saveRule = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Rule name required");
      return;
    }
    const rate = Number(form.rate_percent);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      toast.error("Enter a rate between 0 and 100");
      return;
    }
    const body = {
      name: form.name.trim(),
      region_label: form.region_label.trim() || null,
      country_code: form.country_code.trim() || null,
      rate_percent: rate,
      tax_class: form.tax_class,
      based_on: form.based_on,
      priority: Math.max(1, Math.floor(Number(form.priority || 1))),
      is_active: form.is_active,
    };

    setSaving(true);
    try {
      if (editId) {
        await api.put(`/api/v1/admin/updateTaxRule/${editId}`, body);
        toast.success("Rule updated");
      } else {
        await api.post("/api/v1/admin/addTaxRule", body);
        toast.success("Rule created");
      }
      setShowModal(false);
      await load();
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save rule"));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (r) => {
    try {
      await api.put(`/api/v1/admin/updateTaxRule/${r.id}`, { is_active: !r.is_active });
      toast.success(r.is_active ? "Rule disabled" : "Rule enabled");
      await load();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update"));
    }
  };

  const deleteRule = async (id) => {
    const ok = await confirm({
      title: "Delete this tax rule?",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteTaxRule/${id}`);
      toast.success("Rule deleted");
      await load();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete"));
    }
  };

  const taxClassLabel = (v) => TAX_CLASSES.find((x) => x.value === v)?.label ?? v;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Tax settings</h1>
          <p className="admin-page-subtitle">
            Your notes about tax in each region
          </p>
        </div>
        <PermissionActionButton
          submenu={SUBMENU}
          action="add"
          onClick={openAdd}
          className="admin-btn-primary"
        >
          Add rule
        </PermissionActionButton>
      </div>

      <div className="admin-notice" role="status"><p className="min-w-0 flex-1"><strong>Orders do not use these rules yet.</strong> The price a customer sees is the price they pay, with a rule switched on or off. Ask your accountant first how tax belongs in your prices.</p></div>

      {loading ? <p className="text-sm text-zinc-500">Loading…</p> : null}

      <div className="admin-card overflow-x-auto">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Tax rules</h2>
          <span className="text-xs text-zinc-500">{rules.length} rules</span>
        </div>
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Region</th>
              <th>Class</th>
              <th>Rate</th>
              <th>Priority</th>
              <th>On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <tr
                key={r.id}
                className=""
              >
                <td className="text-zinc-900 dark:text-zinc-100 font-medium">{r.name}</td>
                <td className="text-zinc-600 dark:text-zinc-300">
                  {[r.region_label, r.country_code].filter(Boolean).join(" · ") || "—"}
                </td>
                <td>
                  <span className="px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 rounded text-xs">
                    {taxClassLabel(r.tax_class)}
                  </span>
                </td>
                <td className="font-semibold text-brand">{r.rate_percent} %</td>
                <td className="text-zinc-500">{r.priority}</td>
                <td>
                  <PermissionGate submenu={SUBMENU} action="edit">
                    <button
                      type="button"
                      onClick={() => void toggleActive(r)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        r.is_active ? "bg-brand" : "bg-zinc-200 dark:bg-zinc-700"
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                          r.is_active ? "translate-x-5" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </PermissionGate>
                </td>
                <td>
                  <div className="flex items-center gap-2">
                    <PermissionGate submenu={SUBMENU} action="edit">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="admin-icon-btn"
                      >
                        <PencilSquareIcon className="w-4 h-4" aria-hidden />
                      </button>
                    </PermissionGate>
                    <PermissionGate submenu={SUBMENU} action="delete">
                      <button
                        type="button"
                        onClick={() => void deleteRule(r.id)}
                        className="admin-icon-btn is-danger"
                      >
                        <TrashIcon className="w-4 h-4" aria-hidden />
                      </button>
                    </PermissionGate>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rules.length === 0 && !loading ? (
          <div className="text-center py-12">
            <CalculatorIcon className="w-10 h-10 text-zinc-600 mx-auto mb-3" aria-hidden />
            <p className="text-zinc-500">No tax rules configured</p>
          </div>
        ) : null}
      </div>

      {showModal ? (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form
            onSubmit={(ev) => void saveRule(ev)}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              {editId ? "Edit tax rule" : "Add tax rule"}
            </h3>

            <div>
              <label className="admin-label">
                <span className="text-red-400">*</span> Name
              </label>
              <input
                value={form.name}
                onChange={(ev) => setForm((f) => ({ ...f, name: ev.target.value }))}
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">
                Region label
              </label>
              <input
                value={form.region_label}
                onChange={(ev) => setForm((f) => ({ ...f, region_label: ev.target.value }))}
                className="admin-input w-full"
              />
            </div>
            <div>
              <label className="admin-label">
                Country code
              </label>
              <input
                value={form.country_code}
                onChange={(ev) => setForm((f) => ({ ...f, country_code: ev.target.value }))}
                maxLength={8}
                className="admin-input w-full font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="admin-label">Rate (%)</label>
                <input
                  value={form.rate_percent}
                  onChange={(ev) => setForm((f) => ({ ...f, rate_percent: ev.target.value }))}
                  type="number"
                  step="0.01"
                  className="admin-input w-full"
                />
              </div>
              <div>
                <label className="admin-label">Priority</label>
                <input
                  value={form.priority}
                  onChange={(ev) => setForm((f) => ({ ...f, priority: ev.target.value }))}
                  type="number"
                  min={1}
                  className="admin-input w-full"
                />
              </div>
            </div>

            <div>
              <label className="admin-label">Tax class</label>
              <select
                value={form.tax_class}
                onChange={(ev) => setForm((f) => ({ ...f, tax_class: ev.target.value }))}
                className="admin-input w-full"
              >
                {TAX_CLASSES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Based on</label>
              <select
                value={form.based_on}
                onChange={(ev) => setForm((f) => ({ ...f, based_on: ev.target.value }))}
                className="admin-input w-full"
              >
                {BASED_ON.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(ev) => setForm((f) => ({ ...f, is_active: ev.target.checked }))}
                className="rounded border-zinc-600 text-brand focus:ring-brand"
              />
              <span className="text-sm text-zinc-600 dark:text-zinc-300">Active</span>
            </label>

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="admin-btn-outline"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                type="submit"
                className="admin-btn-primary"
              >
                {saving ? "Saving…" : editId ? "Save changes" : "Create"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
