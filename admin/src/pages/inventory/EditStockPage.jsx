import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const EditStockPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [product, setProduct] = React.useState(null);
  const [adjustType, setAdjustType] = React.useState("set");
  const [quantity, setQuantity] = React.useState("");

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get(`/api/v1/admin/getProduct/${id}`);
        if (cancel) return;
        const p = data.product;
        setProduct(p);
        setQuantity(String(p?.stock_quantity ?? 0));
      } catch (e) {
        toast.error(formatApiErrorMessage(e, "Could not load product"));
        navigate("/inventory/stock");
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, [id, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    const current = Number(product?.stock_quantity) || 0;
    const q = Number(quantity);
    if (!Number.isFinite(q) || q < 0) {
      toast.error("Enter a valid quantity");
      return;
    }
    let next = q;
    if (adjustType === "add") next = current + q;
    if (adjustType === "subtract") next = Math.max(0, current - q);

    setSaving(true);
    try {
      await api.put(`/api/v1/admin/updateProduct/${id}`, { stock_quantity: next });
      toast.success("Stock updated");
      navigate("/inventory/stock");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save stock"));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !product) {
    return (
      <div className="flex justify-center pt-24">
        <div className="admin-spinner" />
      </div>
    );
  }

  const current = Number(product.stock_quantity) || 0;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/inventory/stock"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">Adjust stock</h1>
          <p className="admin-page-subtitle">
            <span className="text-brand">{product.name}</span>
            {" · "}
            <span className="font-mono text-xs">{product.sku}</span>
          </p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div className="grid grid-cols-3 gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="text-center p-3 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
              <p className="text-xs text-zinc-500 mb-1">Current qty</p>
              <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{current}</p>
            </div>
            <div className="text-center p-3 bg-zinc-100 dark:bg-zinc-800 rounded-lg md:col-span-2 flex flex-col justify-center">
              <p className="text-xs text-zinc-500">Reserved quantities are not tracked yet.</p>
            </div>
          </div>

          <div>
            <label className="admin-label">Adjustment</label>
            <select
              value={adjustType}
              onChange={(ev) => setAdjustType(ev.target.value)}
              className="admin-input w-full"
            >
              <option value="set">Set exact quantity</option>
              <option value="add">Add to current stock</option>
              <option value="subtract">Subtract from current stock</option>
            </select>
          </div>

          <div>
            <label className="admin-label">
              {adjustType === "set" ? "Quantity" : "Units"}
            </label>
            <input
              type="number"
              min={0}
              value={quantity}
              onChange={(ev) => setQuantity(ev.target.value)}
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
};

export default EditStockPage;
