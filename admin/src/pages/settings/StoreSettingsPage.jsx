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

  const defaultForm = { code: "", name: "", symbol: "", decimal_places: "2", rate_to_tzs: "1", is_active: true };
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
      is_active: !!c.is_active,
    });
  };

  const CurrencyForm = ({ onSave, onCancel, saving }) => (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 p-4 bg-brand/5 rounded-xl border border-brand/20">
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Code (e.g. EUR)</label>
        <input value={form.code} onChange={(e) => setField("code", e.target.value.toUpperCase())}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm font-mono focus:outline-none focus:border-brand text-zinc-900 dark:text-zinc-100"
          placeholder="USD" maxLength={10} />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Name</label>
        <input value={form.name} onChange={(e) => setField("name", e.target.value)}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-brand text-zinc-900 dark:text-zinc-100"
          placeholder="US Dollar" />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Symbol</label>
        <input value={form.symbol} onChange={(e) => setField("symbol", e.target.value)}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-brand text-zinc-900 dark:text-zinc-100"
          placeholder="$" maxLength={10} />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Rate to TZS (1 unit = X TZS)</label>
        <input type="number" value={form.rate_to_tzs} onChange={(e) => setField("rate_to_tzs", e.target.value)}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-brand text-zinc-900 dark:text-zinc-100"
          placeholder="2600" />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Decimal Places</label>
        <input type="number" value={form.decimal_places} onChange={(e) => setField("decimal_places", e.target.value)}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-brand text-zinc-900 dark:text-zinc-100"
          min={0} max={4} />
      </div>
      <div className="space-y-1">
        <label className="text-xs text-zinc-500">Status</label>
        <select value={form.is_active ? "1" : "0"} onChange={(e) => setField("is_active", e.target.value === "1")}
          className="w-full px-3 py-2 bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-brand text-zinc-900 dark:text-zinc-100">
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
      </div>
      <div className="col-span-2 md:col-span-3 flex gap-3 mt-1">
        <button onClick={onSave} disabled={saving}
          className="admin-btn-primary disabled:opacity-50 text-sm">
          {saving ? "Saving..." : "Save"}
        </button>
        <button onClick={onCancel} className="px-5 py-2 text-zinc-500 font-medium text-sm">Cancel</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Currencies</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Manage the store default currency and exchange rates for price display.
          </p>
        </div>
        <button onClick={() => { setAddMode(true); setEditId(null); setForm(defaultForm); }}
          className="flex items-center gap-2 px-4 py-2 admin-btn-primary inline-flex items-center gap-2 text-sm">
          <PlusIcon className="w-4 h-4" />Add Currency
        </button>
      </div>

      {addMode && (
        <CurrencyForm onSave={handleAdd} onCancel={() => setAddMode(false)} saving={saving} />
      )}

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                <th className="text-left px-4 py-3 text-zinc-500 font-medium">Code</th>
                <th className="text-left px-4 py-3 text-zinc-500 font-medium">Name</th>
                <th className="text-left px-4 py-3 text-zinc-500 font-medium">Symbol</th>
                <th className="text-left px-4 py-3 text-zinc-500 font-medium">Rate (to TZS)</th>
                <th className="text-left px-4 py-3 text-zinc-500 font-medium">Status</th>
                <th className="text-left px-4 py-3 text-zinc-500 font-medium">Default</th>
                <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {currencies.map((c) => (
                <React.Fragment key={c.id}>
                  <tr className={`border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${c.is_default ? "bg-brand/5" : ""}`}>
                    <td className="px-4 py-3 font-mono font-bold text-zinc-900 dark:text-zinc-100">{c.code}</td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">{c.name}</td>
                    <td className="px-4 py-3 text-zinc-500 font-mono">{c.symbol}</td>
                    <td className="px-4 py-3 text-zinc-500">{Number(c.rate_to_tzs).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${c.is_active ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-500/15 text-zinc-400"}`}>
                        {c.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {c.is_default ? (
                        <span className="px-2 py-1 bg-brand/15 text-brand rounded-full text-xs font-bold">Default</span>
                      ) : (
                        <button onClick={() => handleSetDefault(c.id)}
                          className="text-xs text-zinc-400 hover:text-brand underline transition-colors">
                          Set default
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => { startEdit(c); setAddMode(false); }}
                          className="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-400 hover:text-brand transition-colors">
                          <PencilSquareIcon className="w-4 h-4" />
                        </button>
                        {!c.is_default && (
                          <button onClick={() => handleDelete(c.id)}
                            className="p-1.5 rounded-lg hover:bg-red-500/15 text-zinc-400 hover:text-red-400 transition-colors">
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {editId === c.id && (
                    <tr>
                      <td colSpan={7} className="px-4 py-3">
                        <CurrencyForm
                          onSave={() => handleUpdate(c.id)}
                          onCancel={() => setEditId(null)}
                          saving={saving}
                        />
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
