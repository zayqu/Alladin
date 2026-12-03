import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";

export default function EditPurchaseOrderPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const oid = Number(id);

  const [loading, setLoading] = React.useState(true);
  const [draft, setDraft] = React.useState(true);
  const [reference, setReference] = React.useState("");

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

  React.useEffect(() => {
    let c = false;
    (async () => {
      if (!Number.isFinite(oid)) {
        navigate("/inventory/purchase-orders");
        return;
      }
      setLoading(true);
      try {
        const { data } = await api.get(`/api/v1/admin/getPurchaseOrder/${oid}`);
        const po = data.purchase_order;
        const ls = Array.isArray(data.items) ? data.items : [];
        if (c || !po) return;
        const isDraft = String(po.status) === "draft";
        setDraft(isDraft);
        setReference(po.reference ?? `#${po.id}`);
        setSupplierId(String(po.supplier_id ?? ""));
        setWarehouseId(po.warehouse_id ? String(po.warehouse_id) : "");
        setExpectedDate(po.expected_date ? String(po.expected_date).slice(0, 10) : "");
        setStatus(po.status ?? "draft");
        setNotes(po.notes ?? "");

        const mapped =
          ls.length > 0
            ? ls.map((it) => ({
                productId: String(it.product_id ?? ""),
                quantity: Number(it.quantity_ordered) || 1,
                unitCostTzs: String(it.unit_cost_tzs ?? ""),
              }))
            : [{ productId: "", quantity: 1, unitCostTzs: "" }];
        setItems(mapped);
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load purchase order"));
        navigate("/inventory/purchase-orders");
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => {
      c = true;
    };
  }, [oid, navigate]);

  const addRow = () => setItems((prev) => [...prev, { productId: "", quantity: 1, unitCostTzs: "" }]);
  const removeRow = (idx) => setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));

  const updateRow = (idx, patch) => {
    setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!draft) return;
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
      await api.put(`/api/v1/admin/updatePurchaseOrder/${oid}`, {
        supplier_id: sid,
        warehouse_id: wid && Number.isFinite(wid) ? wid : null,
        expected_date: expectedDate || null,
        status,
        notes: notes.trim() || null,
        items: payloadItems,
      });
      toast.success("Purchase order saved");
      navigate("/inventory/purchase-orders");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save PO"));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    const ok = await confirm({
      title: "Delete this purchase order?",
      message: "This removes the PO and its line items.",
      confirmLabel: "Delete",
      variant: "warning",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deletePurchaseOrder/${oid}`);
      toast.success("Purchase order deleted");
      navigate("/inventory/purchase-orders");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not delete"));
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-3xl">
        <p className="text-sm text-zinc-500">Loading…</p>
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Edit Purchase Order</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            <span className="text-brand">{reference}</span>
          </p>
        </div>
      </div>

      {!draft ? (
        <div className="rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-brand">
          This order is no longer a draft; line items cannot be edited from the admin UI. Supplier and totals are shown
          for reference only.
        </div>
      ) : null}

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 pb-2 border-b border-zinc-200 dark:border-zinc-800">
            Order details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Supplier</label>
              <select
                value={supplierId}
                onChange={(ev) => setSupplierId(ev.target.value)}
                disabled={!draft}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand disabled:opacity-60"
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
                disabled={!draft}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                Warehouse (optional)
              </label>
              <select
                value={warehouseId}
                onChange={(ev) => setWarehouseId(ev.target.value)}
                disabled={!draft}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand disabled:opacity-60"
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
              <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Status</label>
              <select
                value={status}
                onChange={(ev) => setStatus(ev.target.value)}
                disabled={!draft}
                className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand disabled:opacity-60"
              >
                <option value="draft">Draft</option>
                <option value="ordered">Ordered</option>
                <option value="partial">Partial</option>
                <option value="received">Received</option>
                <option value="cancelled">Cancelled</option>
              </select>
              {draft ? (
                <p className="text-xs text-zinc-500 mt-1">
                  Changing status away from draft locks line-item editing on subsequent saves.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">Items</h2>
            {draft ? (
              <button
                type="button"
                onClick={addRow}
                className="flex items-center gap-1.5 text-xs text-brand hover:text-brand/80 transition-colors"
              >
                <PlusIcon className="w-3.5 h-3.5" aria-hidden /> Add row
              </button>
            ) : null}
          </div>
          {!draft ? (
            <ul className="space-y-2 text-sm text-zinc-300">
              {/* items still in state */}
              {items.map((row, idx) => {
                const p = products.find((x) => String(x.id) === String(row.productId));
                const label = p ? `${p.name} (${p.sku})` : `Product ${row.productId}`;
                return (
                  <li key={idx} className="flex justify-between border-b border-zinc-800 pb-2">
                    <span>{label}</span>
                    <span>
                      ×{row.quantity} @ {row.unitCostTzs} TZS
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            items.map((row, idx) => (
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
            ))
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">Notes</label>
          <textarea
            value={notes}
            onChange={(ev) => setNotes(ev.target.value)}
            rows={3}
            disabled={!draft}
            className="w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand resize-none disabled:opacity-60"
          />
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => void confirmDelete()}
            className="px-5 py-2.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-sm font-medium transition-colors flex items-center gap-2"
          >
            <TrashIcon className="w-4 h-4" aria-hidden />
            Delete PO
          </button>
          <div className="flex gap-3">
            <Link
              to="/inventory/purchase-orders"
              className="px-5 py-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 text-sm font-medium transition-colors"
            >
              Back
            </Link>
            {draft ? (
              <button
                disabled={saving}
                type="submit"
                className="admin-btn-primary text-sm transition-colors disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            ) : null}
          </div>
        </div>
      </form>
    </div>
  );
}
