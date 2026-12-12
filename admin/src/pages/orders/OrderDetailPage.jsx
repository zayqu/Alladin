import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";

const ORDER_STATUSES = [
  { value: "pending_payment", label: "Pending payment" },
  { value: "awaiting_fulfillment", label: "Awaiting fulfillment" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const PAYMENT_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "refunded", label: "Refunded" },
];

const SHIPMENT_STATUS_OPTIONS = [
  { value: "", label: "Keep current / auto" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
];

const statusBadge = (s) => {
  const map = {
    pending_payment: "bg-zinc-500/15 text-zinc-400",
    awaiting_fulfillment: "bg-brand/15 text-brand",
    processing: "bg-blue-500/15 text-blue-400",
    shipped: "bg-indigo-500/15 text-indigo-400",
    delivered: "bg-emerald-500/15 text-emerald-400",
    cancelled: "bg-red-500/15 text-red-400",
    refunded: "bg-pink-500/15 text-pink-400",
  };
  return map[s] ?? "bg-zinc-500/15 text-zinc-400";
};

function formatActivityRow(log) {
  const when = log.created_at ? new Date(log.created_at).toLocaleString() : "—";
  const who = log.changed_by_name ?? log.changed_by_email ?? "System";

  if (log.activity_type === "payment_status") {
    return {
      when,
      who,
      summary: `Payment: ${log.old_value ?? "—"} → ${log.new_value ?? "—"}`,
    };
  }
  if (log.activity_type === "order_status") {
    return {
      when,
      who,
      summary: `Order status: ${(log.old_value ?? "—").replace(/_/g, " ")} → ${(log.new_value ?? "—").replace(/_/g, " ")}`,
    };
  }
  if (log.activity_type === "shipment") {
    return {
      when,
      who,
      summary: log.location_name
        ? `Shipment: ${log.location_name}${log.note ? ` — ${log.note}` : ""}`
        : `Shipment update${log.note ? `: ${log.note}` : ""}`,
    };
  }

  return { when, who, summary: "Order updated" };
}

const OrderDetailPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = React.useState(null);
  const [items, setItems] = React.useState([]);
  const [payments, setPayments] = React.useState([]);
  const [activityLogs, setActivityLogs] = React.useState([]);
  const [locations, setLocations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  const [paymentStatus, setPaymentStatus] = React.useState("pending");
  const [orderStatus, setOrderStatus] = React.useState("pending_payment");
  const [shipmentLocationId, setShipmentLocationId] = React.useState("");
  const [shipmentOrderStatus, setShipmentOrderStatus] = React.useState("");
  const [shipmentNote, setShipmentNote] = React.useState("");

  const [savingPayment, setSavingPayment] = React.useState(false);
  const [savingOrder, setSavingOrder] = React.useState(false);
  const [savingShipment, setSavingShipment] = React.useState(false);

  const fetchOrder = React.useCallback(async () => {
    setLoading(true);
    try {
      const [{ data }, locRes] = await Promise.all([
        api.get(`/api/v1/admin/getOrder/${id}`),
        api.get("/api/v1/admin/getShippingLocations", { params: { per_page: 200 } }),
      ]);
      setOrder(data.order);
      setItems(data.items ?? []);
      setPayments(data.payments ?? []);
      setActivityLogs(data.activity_logs ?? []);
      setLocations(asList(locRes.data.shipping_locations));
      setPaymentStatus(data.order.payment_status ?? "pending");
      setOrderStatus(data.order.order_status ?? "pending_payment");
    } catch {
      toast.error("Failed to load order");
      navigate("/orders/all");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  React.useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const savePaymentStatus = async () => {
    setSavingPayment(true);
    try {
      await api.put(`/api/v1/admin/updateOrderPaymentStatus/${order.id}`, {
        payment_status: paymentStatus,
      });
      toast.success("Payment status updated");
      await fetchOrder();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update payment status"));
    } finally {
      setSavingPayment(false);
    }
  };

  const saveOrderStatus = async () => {
    setSavingOrder(true);
    try {
      await api.put(`/api/v1/admin/updateOrderStatus/${order.id}`, {
        order_status: orderStatus,
      });
      toast.success("Order status updated");
      await fetchOrder();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update order status"));
    } finally {
      setSavingOrder(false);
    }
  };

  const saveShipment = async () => {
    if (!shipmentLocationId && !shipmentNote.trim()) {
      toast.error("Pick a location or add a note");
      return;
    }
    setSavingShipment(true);
    try {
      await api.post(`/api/v1/admin/updateOrderShipment/${order.id}`, {
        shipping_location_id: shipmentLocationId ? Number(shipmentLocationId) : null,
        order_status: shipmentOrderStatus || undefined,
        note: shipmentNote.trim() || undefined,
      });
      toast.success("Shipment update saved — customer will see this on web and mobile");
      setShipmentNote("");
      setShipmentOrderStatus("");
      await fetchOrder();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save shipment update"));
    } finally {
      setSavingShipment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <button
          type="button"
          onClick={() => navigate("/orders/all")}
          className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 w-fit"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Order {order.order_number}</h1>
          <p className="text-sm text-zinc-500 mt-1">Placed {new Date(order.created_at).toLocaleString()}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium w-fit ${statusBadge(order.order_status)}`}>
          {order.order_status?.replace(/_/g, " ")}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Payment status</h2>
          <p className="text-xs text-zinc-500">Updates the order payment flag and linked transaction records.</p>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="admin-input w-full"
          >
            {PAYMENT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void savePaymentStatus()}
            disabled={savingPayment || paymentStatus === order.payment_status}
            className="admin-btn-primary disabled:opacity-50"
          >
            {savingPayment ? "Saving…" : "Save payment status"}
          </button>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Order / fulfillment status</h2>
          <p className="text-xs text-zinc-500">Where the order is in packing, shipping, or delivery.</p>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="admin-input w-full"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void saveOrderStatus()}
            disabled={savingOrder || orderStatus === order.order_status}
            className="admin-btn-primary disabled:opacity-50"
          >
            {savingOrder ? "Saving…" : "Save order status"}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-4">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Shipment location update</h2>
        <p className="text-sm text-zinc-500">
          Customers see this on web and mobile order tracking. Current location:{" "}
          <strong className="text-zinc-300">{order.shipping_location_name ?? "Not set"}</strong>
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-zinc-500 block mb-1">Checkpoint location</label>
            <select
              value={shipmentLocationId}
              onChange={(e) => setShipmentLocationId(e.target.value)}
              className="admin-input w-full"
            >
              <option value="">— Select location —</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-500 block mb-1">Also set order status (optional)</label>
            <select
              value={shipmentOrderStatus}
              onChange={(e) => setShipmentOrderStatus(e.target.value)}
              className="admin-input w-full"
            >
              {SHIPMENT_STATUS_OPTIONS.map((s) => (
                <option key={s.value || "auto"} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs text-zinc-500 block mb-1">Note for customer (optional)</label>
          <textarea
            value={shipmentNote}
            onChange={(e) => setShipmentNote(e.target.value)}
            rows={2}
            className="admin-input w-full"
            placeholder="e.g. Cleared customs, on truck to Dar"
          />
        </div>
        <button
          type="button"
          onClick={() => void saveShipment()}
          disabled={savingShipment}
          className="admin-btn-primary disabled:opacity-50"
        >
          {savingShipment ? "Saving…" : "Post shipment update"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Customer</h2>
          <div className="space-y-1 text-sm">
            <p className="text-zinc-900 dark:text-zinc-100 font-medium">{order.customer_name}</p>
            <p className="text-zinc-500">{order.customer_phone}</p>
            {order.customer_email && <p className="text-zinc-500">{order.customer_email}</p>}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 space-y-3">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Shipping Address</h2>
          <div className="space-y-1 text-sm text-zinc-500">
            <p>{order.shipping_address_line1}</p>
            <p>
              {order.shipping_city}
              {order.shipping_region ? `, ${order.shipping_region}` : ""}
            </p>
            <p>{order.shipping_country ?? "Tanzania"}</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Items</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
              <th className="text-left px-5 py-3 text-zinc-500 font-medium">Product</th>
              <th className="text-right px-5 py-3 text-zinc-500 font-medium">Qty</th>
              <th className="text-right px-5 py-3 text-zinc-500 font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-zinc-100 dark:border-zinc-800">
                <td className="px-5 py-3 text-zinc-900 dark:text-zinc-100">{item.product_name}</td>
                <td className="px-5 py-3 text-zinc-600 text-right">{item.quantity}</td>
                <td className="px-5 py-3 text-brand font-semibold text-right">
                  {formatMoneyTzs(item.line_total_tzs)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="px-5 py-3 text-right font-bold text-zinc-900 dark:text-zinc-100">
                Total
              </td>
              <td className="px-5 py-3 text-right font-bold text-brand text-lg">
                {formatMoneyTzs(order.total_tzs)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {payments.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Transactions</h2>
          <ul className="text-xs text-zinc-500 space-y-2">
            {payments.map((p) => (
              <li key={p.id}>
                {p.provider} · {p.status} · {formatMoneyTzs(p.amount_tzs)} ·{" "}
                {p.created_at ? new Date(p.created_at).toLocaleString() : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Change history</h2>
          <p className="text-xs text-zinc-500 mt-1">Who changed status, what changed, and when (database timestamp).</p>
        </div>
        {activityLogs.length === 0 ? (
          <p className="px-5 py-8 text-sm text-zinc-500 text-center">No status changes logged yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                <th className="text-left px-5 py-3 text-zinc-500 font-medium">When</th>
                <th className="text-left px-5 py-3 text-zinc-500 font-medium">Changed by</th>
                <th className="text-left px-5 py-3 text-zinc-500 font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {activityLogs.map((log) => {
                const row = formatActivityRow(log);
                return (
                  <tr key={log.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-5 py-3 text-zinc-500 text-xs whitespace-nowrap">{row.when}</td>
                    <td className="px-5 py-3 text-zinc-300">{row.who}</td>
                    <td className="px-5 py-3 text-zinc-400">{row.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default OrderDetailPage;
