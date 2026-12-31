import React from "react";
import { PlusIcon, PencilSquareIcon, TrashIcon, StarIcon, CheckIcon, XMarkIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";
import toast from "react-hot-toast";

const StoreSettingsPage = () => {
  const fetchCurrencies = useCurrencyStore((s) => s.fetchCurrencies);
  const setSelectedCurrencyId = useCurrencyStore((s) => s.setSelectedCurrencyId);

  const [currencies, setCurrencies] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [addMode, setAddMode] = React.useState(false);
  const [editId, setEditId] = React.useState(null);
  const [saving, setSaving] = React.useState(false);

  const [rules, setRules] = React.useState(null);
  const [rulesBusy, setRulesBusy] = React.useState(false);

  React.useEffect(() => {
    api
      .get("/api/v1/admin/getStoreSettings")
      .then(({ data }) => setRules({ shilling_buffer_percent: String(data.settings.shilling_buffer_percent ?? 1), rate_jump_percent: String(data.settings.rate_jump_percent ?? 3) }))
      .catch(() => {});
  }, []);

  const runRates = async (action, done) => {
    setRulesBusy(true);
    try {
      await action();
      toast.success(done);
      fetchAll();
      fetchCurrencies();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update the rates"));
    } finally {
      setRulesBusy(false);
    }
  };

  const saveRules = (event) => {
    event.preventDefault();
    void runRates(() => api.put("/api/v1/admin/updateStoreSettings", { shilling_buffer_percent: Number(rules.shilling_buffer_percent), rate_jump_percent: Number(rules.rate_jump_percent) }), "Saved");
  };

  const held = currencies.filter((c) => c.held_rate != null);

  const defaultForm = { code: "", name: "", symbol: "", decimal_places: "2", rate_to_tzs: "1", auto_rate: true, is_active: true };
  const [form, setForm] = React.useState(defaultForm);

  const fetchAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/getCurrencies", { params: { per_page: 200 } });
      setCurrencies(asList(data.currencies));
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to load currencies"));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { fetchAll(); }, [fetchAll]);

  const setField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleAdd = async () => {
    if (!form.code || !form.name || !form.symbol) { toast.error("Code, name, and symbol are required"); return; }
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addCurrency", {
        ...form,
        decimal_places: Number(form.decimal_places),
        rate_to_tzs: Number(form.rate_to_tzs),
      });
      toast.success("Currency added");
      setAddMode(false);
      setForm(defaultForm);
      fetchAll();
      fetchCurrencies();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to add currency"));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (id) => {
    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateCurrency/${id}`, {
        ...form,
        decimal_places: Number(form.decimal_places),
        rate_to_tzs: Number(form.rate_to_tzs),
      });
      toast.success("Currency updated");
      setEditId(null);
      fetchAll();
      fetchCurrencies();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to update currency"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this currency?",
      message: "Orders and prices that reference this currency may be affected.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCurrency/${id}`);
      toast.success("Currency deleted");
      fetchAll();
      fetchCurrencies();
    } catch {
      toast.error("Failed to delete currency");
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await api.post("/api/v1/admin/setDefaultCurrency", { currency_id: id });
      setSelectedCurrencyId(null);
      toast.success("Default currency updated");
      fetchAll();
      fetchCurrencies();
    } catch {
      toast.error("Failed to set default currency");
    }
  };

  const startEdit = (c) => {
    setEditId(c.id);
    setForm({
      code: c.code,
      name: c.name,
      symbol: c.symbol,
      decimal_places: String(c.decimal_places),
      rate_to_tzs: String(c.rate_to_tzs),
      auto_rate: !!c.auto_rate,
      is_active: !!c.is_active,
    });
  };

  // Called as a function, not a component: a component made here would lose focus on every key press.
  const currencyForm = ({ onSave, onCancel, saving }) => (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-brand/5 rounded-xl border border-brand/20">
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Code (e.g. EUR)</label>
        <input value={form.code} onChange={(e) => setField("code", e.target.value.toUpperCase())}
          className="admin-input w-full font-mono"
          placeholder="USD" maxLength={10} />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Name</label>
        <input value={form.name} onChange={(e) => setField("name", e.target.value)}
          className="admin-input w-full"
          placeholder="US Dollar" />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Symbol</label>
        <input value={form.symbol} onChange={(e) => setField("symbol", e.target.value)}
          className="admin-input w-full"
          placeholder="$" maxLength={10} />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Rate to TZS (1 unit = X TZS)</label>
        <input type="number" value={form.rate_to_tzs} onChange={(e) => setField("rate_to_tzs", e.target.value)}
          className="admin-input w-full"
          placeholder="2600" disabled={editId !== null && form.auto_rate && form.code !== "TZS"} />
      </div>
      {form.code !== "TZS" && (
        <div className="space-y-1">
          <label className="text-xs text-zinc-500" htmlFor="currency-auto-rate">Daily rate</label>
          <select id="currency-auto-rate" value={form.auto_rate ? "1" : "0"} onChange={(e) => setField("auto_rate", e.target.value === "1")}
            className="admin-input w-full">
            <option value="1">International rate, every day</option>
            <option value="0">Set by me</option>
          </select>
        </div>
      )}
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Decimal Places</label>
        <input type="number" value={form.decimal_places} onChange={(e) => setField("decimal_places", e.target.value)}
          className="admin-input w-full"
          min={0} max={4} />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Status</label>
        <select value={form.is_active ? "1" : "0"} onChange={(e) => setField("is_active", e.target.value === "1")}
          className="admin-input w-full">
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
      </div>
      <div className="col-span-2 md:col-span-3 flex gap-3 mt-1">
        <button onClick={onSave} disabled={saving}
          className="admin-btn-primary">
          {saving ? "Saving..." : "Save"}
        </button>
        <button onClick={onCancel} className="admin-btn-outline">Cancel</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Currencies</h1>
          <p className="admin-page-subtitle">
            International rates are renewed every day from one source. Customers see the currency of their country, or dollars when it is not in this list.
          </p>
        </div>
        <button onClick={() => { setAddMode(true); setEditId(null); setForm(defaultForm); }}
          className="admin-btn-primary">
          <PlusIcon className="w-4 h-4" />Add Currency
        </button>
      </div>

      {rules && (
        <form onSubmit={saveRules} className="admin-card flex flex-wrap items-end gap-4 p-4">
          {[
            ["shilling_buffer_percent", "Shilling safety margin (%)", 0, 20, "0.1"],
            ["rate_jump_percent", "Hold a rate that moves more than (%)", 0.5, 50, "0.5"],
          ].map(([key, label, min, max, step]) => (
            <div key={key} className="space-y-1">
              <label htmlFor={key} className="block text-xs text-zinc-500">{label}</label>
              <input id={key} type="number" min={min} max={max} step={step} required value={rules[key]} onChange={(e) => setRules((r) => ({ ...r, [key]: e.target.value }))}
                className="admin-input w-40" />
            </div>
          ))}
          <button type="submit" disabled={rulesBusy} className="admin-btn-primary">Save</button>
          <button type="button" disabled={rulesBusy} onClick={() => void runRates(() => api.post("/api/v1/admin/refreshRates"), "Rates updated")} className="admin-btn-outline">
            Update rates now
          </button>
          {held.length > 0 && (
            <p role="status" className="basis-full text-sm text-amber-600 dark:text-amber-400">
              Moved more than usual, so the previous rate is kept: {held.map((c) => c.code).join(", ")}. If it is still so tomorrow, the new rate is used by itself. “Update rates now” accepts it today.
            </p>
          )}
        </form>
      )}

      {addMode && (
        currencyForm({ onSave: handleAdd, onCancel: () => setAddMode(false), saving })
      )}

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="admin-spinner" />
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Symbol</th>
                <th>Rate (to TZS)</th>
                <th>Status</th>
                <th>Default</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currencies.map((c) => (
                <React.Fragment key={c.id}>
                  <tr className={`border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${c.is_default ? "bg-brand/5" : ""}`}>
                    <td className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{c.code}</td>
                    <td className="text-zinc-700 dark:text-zinc-300">{c.name}</td>
                    <td className="text-zinc-500 font-mono">{c.symbol}</td>
                    <td className="text-zinc-500">
                      {Number(c.rate_to_tzs).toLocaleString()}
                      {c.code !== "TZS" && (
                        <span className="block text-xs text-zinc-400">
                          {!c.auto_rate ? "Set by you" : c.rate_date ? `International, ${String(c.rate_date).slice(0, 10)}` : "International"}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${c.is_active ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-500/15 text-zinc-400"}`}>
                        {c.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {c.is_default ? (
                        <span className="px-2 py-1 bg-brand/15 text-brand rounded-full text-xs font-bold">Default</span>
                      ) : (
                        <button onClick={() => handleSetDefault(c.id)}
                          className="text-xs text-zinc-400 hover:text-brand underline transition-colors">
                          Set default
                        </button>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={() => { startEdit(c); setAddMode(false); }}
                          className="admin-icon-btn">
                          <PencilSquareIcon className="w-4 h-4" />
                        </button>
                        {!c.is_default && (
                          <button onClick={() => handleDelete(c.id)}
                            className="admin-icon-btn is-danger">
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {editId === c.id && (
                    <tr>
                      <td colSpan={7} className="px-4 py-3">
                        {currencyForm({ onSave: () => handleUpdate(c.id), onCancel: () => setEditId(null), saving })}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default StoreSettingsPage;
