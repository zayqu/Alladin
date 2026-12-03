import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";

export default function AddPurchaseOrderPage() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = React.useState([]);
  const [warehouses, setWarehouses] = React.useState([]);
  const [products, setProducts] = React.useState([]);

  const [supplierId, setSupplierId] = React.useState("");
  const [warehouseId, setWarehouseId] = React.useState("");
  const [expectedDate, setExpectedDate] = React.useState("");
  const [status, setStatus] = React.useState("draft");
  const [notes, setNotes] = React.useState("");
  const [items, setItems] = React.useState([{ productId: "", quantity: 1, unitCostTzs: "" }]);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const [supRes, whRes, prRes] = await Promise.all([
          api.get("/api/v1/admin/getSuppliers", { params: { per_page: 200 } }),
          api.get("/api/v1/admin/getWarehouses", { params: { per_page: 200 } }),
          api.get("/api/v1/admin/getProducts", { params: { per_page: 500 } }),
        ]);
        if (cancel) return;
        setSuppliers(asList(supRes.data.suppliers));
        setWarehouses(asList(whRes.data.warehouses));
        setProducts(asList(prRes.data.products));
      } catch {
        toast.error("Could not load lookups");
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  const addRow = () => setItems((prev) => [...prev, { productId: "", quantity: 1, unitCostTzs: "" }]);
  const removeRow = (idx) => setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));

  const updateRow = (idx, patch) => {
    setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const lineTotalEstimate = React.useMemo(
    () =>
      items.reduce((sum, row) => {
        const q = Number(row.quantity) || 0;
        const c = Number(row.unitCostTzs) || 0;
        return sum + q * c;
      }, 0),
    [items],
  );

  const submit = async (e) => {
    e.preventDefault();
    const sid = Number(supplierId);
    if (!sid) {
      toast.error("Select a supplier");
      return;
    }
    const payloadItems = [];
    for (const row of items) {
      const pid = Number(row.productId);
      const qty = Number(row.quantity);
      const cost = Number(row.unitCostTzs);
      if (!pid || qty < 1 || !Number.isFinite(cost) || cost < 0) {
        toast.error("Each row needs product, qty ≥ 1, and unit cost (TZS).");
        return;
      }
      payloadItems.push({
        product_id: pid,
        quantity_ordered: Math.floor(qty),
        unit_cost_tzs: cost,
      });
    }

    const wid = warehouseId ? Number(warehouseId) : null;
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addPurchaseOrder", {
        supplier_id: sid,
        warehouse_id: wid && Number.isFinite(wid) ? wid : null,
        expected_date: expectedDate || null,
        status,
        notes: notes.trim() || null,
        items: payloadItems,
      });
      toast.success("Purchase order created");
      navigate("/inventory/purchase-orders");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not create PO"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/inventory/purchase-orders"
          className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
        >
          <ArrowLeftIcon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" aria-hidden />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">New Purchase Order</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Amounts are stored in TZS</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Order details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                <span className="text-red-400">*</span> Supplier
              </label>
              <select
                required
                value={supplierId}
                onChange={(ev) => setSupplierId(ev.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              >
                <option value="">Select supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.company_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Expected delivery
              </label>
              <input
                value={expectedDate}
                onChange={(ev) => setExpectedDate(ev.target.value)}
                type="date"
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Warehouse (optional)
              </label>
              <select
                value={warehouseId}
                onChange={(ev) => setWarehouseId(ev.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              >
                <option value="">—</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(ev) => setStatus(ev.target.value)}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
              >
                <option value="draft">Draft</option>
                <option value="ordered">Ordered</option>
              </select>
              <p className="text-xs text-zinc-500 mt-1">Only drafts can be edited after creation.</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Items</h2>
            <button
              type="button"
              onClick={addRow}
              className="flex items-center gap-1.5 text-xs text-brand hover:text-brand/80 transition-colors"
            >
              <PlusIcon className="w-3.5 h-3.5" aria-hidden /> Add row
            </button>
          </div>
          {items.map((row, idx) => (
            <div key={idx} className="flex gap-3 items-end flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs text-zinc-500 mb-1">Product</label>
                <select
                  value={row.productId}
                  onChange={(ev) => updateRow(idx, { productId: ev.target.value })}
                  className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
                >
                  <option value="">Select</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-24">
                <label className="block text-xs text-zinc-500 mb-1">Qty</label>
                <input
                  type="number"
                  min={1}
                  value={row.quantity}
                  onChange={(ev) => updateRow(idx, { quantity: Number(ev.target.value) })}
                  className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
                />
              </div>
              <div className="w-32">
                <label className="block text-xs text-zinc-500 mb-1">Unit (TZS)</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={row.unitCostTzs}
                  onChange={(ev) => updateRow(idx, { unitCostTzs: ev.target.value })}
                  className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
                />
              </div>
              <button
                type="button"
                onClick={() => removeRow(idx)}
                className="p-2 rounded-lg hover:bg-red-500/15 text-zinc-500 hover:text-red-400 transition-colors mb-0.5"
                aria-label="Remove row"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end text-sm">
            <span className="text-zinc-500">Estimated subtotal (TZS)</span>
            <span className="text-brand font-bold text-lg ml-2">{Math.round(lineTotalEstimate).toLocaleString()}</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Notes</label>
          <textarea
            value={notes}
            onChange={(ev) => setNotes(ev.target.value)}
            rows={3}
            className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand resize-none"
          />
        </div>

        <div className="flex gap-3 justify-end">
          <Link
            to="/inventory/purchase-orders"
            className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
          >
            Cancel
          </Link>
          <button
            disabled={saving}
            type="submit"
            className="admin-btn-primary text-sm transition-colors disabled:opacity-60"
          >
            {saving ? "Creating…" : "Create PO"}
          </button>
        </div>
      </form>
    </div>
  );
}
