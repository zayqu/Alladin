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
  const [lineId, setLineId] = React.useState("");
  const [quantity, setQuantity] = React.useState("1");
  const [reason, setReason] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        // Only goods that left can come back.
        const lists = await Promise.all(["delivered", "shipped"].map((status) => api.get("/api/v1/admin/getOrders", { params: { per_page: 200, order_status: status } })));
        if (!cancel) setOrders(lists.flatMap(({ data }) => asList(data.orders)).sort((a, b) => b.id - a.id));
      } catch {
        toast.error("Could not load orders");
      }
    })();
    return () => { cancel = true; };
  }, []);

  React.useEffect(() => {
    if (!orderId) {
      setItems([]);
      return undefined;
    }
    setLineId("");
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

  const line = items.find((item) => String(item.id) === lineId);

  const submit = async (e) => {
    e.preventDefault();
    if (!line || !reason.trim()) {
      toast.error("Choose the order and the product, and describe the reason.");
      return;
    }
    setSaving(true);
    try {
      await api.post("/api/v1/admin/addReturn", {
        order_id: Number(orderId),
        order_item_id: line.id,
        quantity: Number(quantity),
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
          <p className="admin-page-subtitle">For goods that were shipped. Goods still with us: cancel the order instead.</p>
        </div>
      </div>

      <form onSubmit={(ev) => void submit(ev)} className="space-y-6">
        <div className="admin-card p-5 space-y-4">
          <div>
            <label htmlFor="return-order" className="admin-label">
              Order <span className="text-red-400">*</span>
            </label>
            <select
              id="return-order"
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
            <label htmlFor="return-line" className="admin-label">Product <span className="text-red-400">*</span></label>
            <select
              id="return-line"
              required
              value={lineId}
              onChange={(ev) => setLineId(ev.target.value)}
              disabled={!orderId}
              className="admin-input w-full"
            >
              <option value="">Select product</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.product_name} × {item.quantity}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="return-quantity" className="admin-label">How many pieces? <span className="text-red-400">*</span></label>
            <input id="return-quantity" type="number" min={1} max={line?.quantity} step={1} required disabled={!line} value={quantity} onChange={(ev) => setQuantity(ev.target.value)} className="admin-input w-full" />
            {line ? <p className="mt-1 text-sm text-zinc-500">The customer bought {line.quantity}.</p> : null}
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
