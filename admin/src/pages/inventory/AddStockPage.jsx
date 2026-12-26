import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";

export default function AddStockPage() {
  const navigate = useNavigate();
  const [warehouses, setWarehouses] = React.useState([]);
  const [products, setProducts] = React.useState([]);
  const [warehouseId, setWarehouseId] = React.useState("");
  const [productId, setProductId] = React.useState("");
  const [quantity, setQuantity] = React.useState("");
  const [reorderLevel, setReorderLevel] = React.useState("");
  const [currentLabel, setCurrentLabel] = React.useState("—");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const [wh, pr] = await Promise.all([
          api.get("/api/v1/admin/getWarehouses", { params: { per_page: 200 } }),
          api.get("/api/v1/admin/getProducts", { params: { per_page: 500 } }),
        ]);
        if (cancel) return;
        setWarehouses(asList(wh.data.warehouses));
        setProducts(asList(pr.data.products));
      } catch {
        toast.error("Could not load lookups");
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  React.useEffect(() => {
    const wid = Number(warehouseId);
    const pid = Number(productId);
    if (!wid || !pid) {
      setCurrentLabel("—");
      return;
    }
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get(`/api/v1/admin/getWarehouseStock/${wid}`);
        const rows = Array.isArray(data.stock) ? data.stock : [];
        const hit = rows.find((r) => Number(r.product_id) === pid);
        if (!cancel)
          setCurrentLabel(hit ? String(hit.quantity ?? 0) : "0 (no row yet — saving will create it)");
      } catch {
        if (!cancel) setCurrentLabel("—");
      }
    })();
    return () => {
      cancel = true;
    };
  }, [warehouseId, productId]);

  const submit = async (e) => {
    e.preventDefault();
    const wid = Number(warehouseId);
    const pid = Number(productId);
    const qty = Number(quantity);
    if (!wid || !pid || !Number.isFinite(qty) || qty < 0) {
      toast.error("Select warehouse and product, and enter a quantity (0 allowed).");
      return;
    }
    const rr = reorderLevel === "" ? null : Math.max(0, Number(reorderLevel));
    if (reorderLevel !== "" && (!Number.isFinite(rr) || rr < 0)) {
      toast.error("Reorder level must be a non-negative integer");
      return;
    }

    setSaving(true);
    try {
      await api.put("/api/v1/admin/putWarehouseStock", {
        warehouse_id: wid,
        product_id: pid,
        quantity: Math.floor(qty),
        reorder_level: reorderLevel === "" ? undefined : rr,
      });
      toast.success("Warehouse stock saved");
      navigate("/inventory/stock");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save warehouse stock"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/inventory/stock"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <div>
          <h1 className="admin-page-title">Warehouse stock</h1>
          <p className="admin-page-subtitle">
            Set how many of a product one warehouse holds
          </p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div>
            <label className="admin-label">
              <span className="text-red-400">*</span> Warehouse
            </label>
            <select
              required
              value={warehouseId}
              onChange={(ev) => setWarehouseId(ev.target.value)}
              className="admin-input w-full"
            >
              <option value="">Select warehouse</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">
              <span className="text-red-400">*</span> Product
            </label>
            <select
              required
              value={productId}
              onChange={(ev) => setProductId(ev.target.value)}
              className="admin-input w-full"
            >
              <option value="">Select product</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>
          <p className="text-sm text-zinc-500">
            In this warehouse now: <strong className="text-zinc-900 dark:text-zinc-100">{currentLabel}</strong>
          </p>
          <div>
            <label className="admin-label">
              <span className="text-red-400">*</span> Quantity
            </label>
            <input
              required
              type="number"
              min={0}
              value={quantity}
              onChange={(ev) => setQuantity(ev.target.value)}
              className="admin-input w-full"
              placeholder="e.g. 40"
            />
            <p className="text-xs text-zinc-500 mt-1">This replaces the stored quantity for that warehouse + product.</p>
          </div>
          <div>
            <label className="admin-label">
              Reorder level (optional)
            </label>
            <input
              type="number"
              min={0}
              value={reorderLevel}
              onChange={(ev) => setReorderLevel(ev.target.value)}
              className="admin-input w-full"
            />
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <Link
            to="/inventory/stock"
            className="admin-btn-outline"
          >
            Cancel
          </Link>
          <button
            disabled={saving}
            type="submit"
            className="admin-btn-primary"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
