import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";

const AddReturnPage = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = React.useState([]);
  const [orderId, setOrderId] = React.useState("");
  const [items, setItems] = React.useState([]);
  const [productId, setProductId] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get("/api/v1/admin/getOrders", { params: { per_page: 80 } });
        if (!cancel) setOrders(asList(data.orders));
      } catch {
        toast.error("Could not load orders");
      }
    })();
    return () => { cancel = true; };
  }, []);

  React.useEffect(() => {
    if (!orderId) {
      setItems([]);
      setProductId("");
      return;
    }
    let cancel = false;
    (async () => {
      try {
        const { data } = await api.get(`/api/v1/admin/getOrder/${orderId}`);
        if (!cancel) setItems(Array.isArray(data.items) ? data.items : []);
      } catch {
        if (!cancel) setItems([]);
      }
    })();
    return () => { cancel = true; };
  }, [orderId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!orderId || !reason.trim()) {
      toast.error("Choose an order and describe the reason.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addReturn", {
        order_id: Number(orderId),
        product_id: productId ? Number(productId) : undefined,
        reason: reason.trim(),
        admin_notes: notes.trim() || undefined,
      });
      toast.success("Return logged");
      navigate("/orders/returns");
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not save return"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/orders/returns"
          className="admin-icon-btn shrink-0"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="admin-page-title">New return</h1>
          <p className="admin-page-subtitle">Attach it to an existing order.</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div>
            <label className="admin-label">
              Order <span className="text-red-400">*</span>
            </label>
            <select
              required
              value={orderId}
              onChange={(ev) => setOrderId(ev.target.value)}
              className="admin-input w-full"
            >
              <option value="">Select order</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.order_number} · {o.customer_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="admin-label">Line item (optional)</label>
            <select
              value={productId}
              onChange={(ev) => setProductId(ev.target.value)}
              disabled={!orderId}
              className="admin-input w-full"
            >
              <option value="">Whole order / unspecified SKU</option>
              {items.map((line) => (
                <option key={line.id} value={line.product_id}>
                  {line.product_name} × {line.quantity}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="admin-label">
              Reason <span className="text-red-400">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(ev) => setReason(ev.target.value)}
              className="admin-input w-full resize-none"
              placeholder="Describe why the customer is returning goods..."
            />
          </div>

          <div>
            <label className="admin-label">Admin notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(ev) => setNotes(ev.target.value)}
              className="admin-input w-full resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 justify-end">
          <Link
            to="/orders/returns"
            className="admin-btn-outline"
          >
            Cancel
          </Link>
          <button
            disabled={saving}
            type="submit"
            className="admin-btn-primary"
          >
            {saving ? "Saving…" : "Submit"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddReturnPage;
