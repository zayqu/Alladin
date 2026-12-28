import React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { asList } from "@/utils/apiList.js";
import { statusText } from "@/utils/statusText.js";
import { confirm } from "@/hooks/confirm.js";
import { usePermissions } from "@/hooks/permission.js";
import StatusBadge from "@/components/StatusBadge.jsx";
import RecordRefund from "@/components/RecordRefund.jsx";
import OrderEmails from "@/components/OrderEmails.jsx";
import PaymentProofs from "@/components/PaymentProofs.jsx";
import ShippingPrice from "@/components/ShippingPrice.jsx";
import { OWN_AGENT } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { exactTzs } from "@shared/settlement.js";

const options = (values) => values.map((value) => ({ value, label: statusText(value) }));
const ORDER_STATUSES = options(["pending_payment", "awaiting_fulfillment", "processing", "shipped", "delivered", "cancelled"]);
const PAYMENT_STATUSES = options(["pending", "unpaid", "paid"]);
const SHIPMENT_STATUS_OPTIONS = [{ value: "", label: "Keep as it is" }, ...options(["processing", "shipped", "delivered"])];
const LEFT = ["shipped", "delivered"];
const PAYMENT_METHODS = { manual_transfer: "Bank transfer", paypal: "PayPal", azampay: "Mobile money or card" };

const dateTime = (value) => (value ? serverDate(value).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

const isPast = (value) => serverDate(value) < new Date();

function formatActivityRow(log) {
  const when = dateTime(log.created_at);
  const who = log.changed_by_name ?? log.changed_by_email ?? "System";

  if (log.activity_type === "payment_status") {
    return {
      when,
      who,
      summary: `Payment: ${statusText(log.old_value)} → ${statusText(log.new_value)}`,
    };
  }
  if (log.activity_type === "order_status") {
    return {
      when,
      who,
      summary: `Order: ${statusText(log.old_value)} → ${statusText(log.new_value)}`,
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

  if (log.activity_type === "shipping_quote") {
    const what = { offered: "sent", accepted: "accepted by the customer", declined: "refused by the customer", paid: "paid", withdrawn: "taken back" }[log.new_value];
    return { when, who, summary: `Shipping price ${what}${log.note ? `: ${log.note}` : ""}` };
  }

  if (log.activity_type === "payment_proof") return { when, who, summary: `Payment not received: ${log.note}` };
  if (log.activity_type === "refund_reference") return { when, who, summary: `Refund reference: ${log.note}` };

  return { when, who, summary: "Order updated" };
}

const OrderDetailPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = React.useState(null);
  const [items, setItems] = React.useState([]);
  const [payments, setPayments] = React.useState([]);
  const [proofs, setProofs] = React.useState([]);
  const [quote, setQuote] = React.useState(null);
  /** Why the goods may not leave yet, or null. */
  const [dispatchProblem, setDispatchProblem] = React.useState(null);
  const [activityLogs, setActivityLogs] = React.useState([]);
  const [emails, setEmails] = React.useState([]);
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
      setProofs(data.payment_proofs ?? []);
      setQuote(data.shipping_quote ?? null);
      setDispatchProblem(data.order.dispatched_at ? null : data.dispatch_problem ?? null);
      setActivityLogs(data.activity_logs ?? []);
      setEmails(data.emails ?? []);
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

  const { canAction } = usePermissions();
  const canEdit = canAction("ord-all", "edit");
  const canMessage = canAction("cus-messages", "edit");

  const markPaid = async () => {
    const ok = await confirm({
      title: "Has the money arrived?",
      message: `Check your bank account for ${exactTzs(order.total_tzs)} with reference ${order.order_number}. The customer then gets a receipt and the stock goes down.`,
      confirmLabel: "Yes, mark as paid",
      variant: "warning",
    });
    if (ok) await savePaymentStatus("paid");
  };

  const savePaymentStatus = async (status = paymentStatus) => {
    setSavingPayment(true);
    try {
      const { data } = await api.put(`/api/v1/admin/updateOrderPaymentStatus/${order.id}`, {
        payment_status: status,
      });
      if (data.stock_short) toast.error("Paid, but there are not enough pieces. See the note on this page.");
      else toast.success("Payment status updated");
      await fetchOrder();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update payment status"));
    } finally {
      setSavingPayment(false);
    }
  };

  const takeStock = async () => {
    setSavingOrder(true);
    try {
      const { data } = await api.post(`/api/v1/admin/takeOrderStock/${order.id}`);
      toast.success(data.message);
      await fetchOrder();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not take the pieces"));
    } finally {
      setSavingOrder(false);
    }
  };

  const saveOrderStatus = async () => {
    if (order.order_status === "shipped" && ["awaiting_fulfillment", "processing"].includes(orderStatus)) {
      const ok = await confirm({ title: "Are the goods still with us?", message: "Go back only if this order was marked as shipped by mistake.", confirmLabel: "Yes, they never left", variant: "warning" });
      if (!ok) return;
    }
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
        <div className="admin-spinner" />
      </div>
    );
  }

  if (!order) return null;

  const method = PAYMENT_METHODS[order.payment_method] ?? statusText(order.payment_method);
  const unpaid = order.order_status === "pending_payment" && ["pending", "unpaid"].includes(order.payment_status);
  const waitingTransfer = unpaid && order.payment_method === "manual_transfer";
  const unproven = order.payment_status === "refunded" && !activityLogs.some((log) => log.activity_type === "refund_reference");
  const pieces = items.reduce((n, item) => n + Number(item.quantity), 0);

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => navigate("/orders/all")} className="admin-icon-btn shrink-0" aria-label="Back to orders">
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="admin-page-title">{order.order_number} · {order.customer_name}</h1>
          <p className="admin-page-subtitle">{pieces} {pieces === 1 ? "piece" : "pieces"} · placed {dateTime(order.created_at)}</p>
        </div>
        {order.user_id && canMessage ? <Link to={`/customers/messages/order-${order.id}`} className="admin-btn-outline">Message customer</Link> : null}
      </div>

      {order.stock_short ? (
        <div className="admin-notice" role="status">
          <p className="min-w-0 flex-1 basis-72">
            <strong>Not enough stock for this paid order.</strong> The pieces were sold to someone else before the money came. Get more and raise the stock of the product, then press the button. Or talk to the customer about a refund.
          </p>
          {canEdit ? <button type="button" onClick={() => void takeStock()} disabled={savingOrder} className="admin-btn-primary">Take the pieces now</button> : null}
        </div>
      ) : null}

      {waitingTransfer ? (
        <div className="admin-notice" role="status">
          <p className="min-w-0 flex-1 basis-72">
            {proofs[0]?.status === "sent" ? <><strong>Payment sent, please check.</strong> The customer sent a receipt, see below. </> : null}Waiting for a bank transfer of <strong>{exactTzs(order.total_tzs)}</strong> with reference <strong>{order.order_number}</strong>. Send nothing until the money is in your account.{order.reserved_until ? (isPast(order.reserved_until) ? " The pieces are no longer kept for this customer." : ` The pieces are kept until ${dateTime(order.reserved_until)}.`) : ""}
          </p>
          {canEdit && proofs[0]?.status !== "sent" ? (
            <button type="button" onClick={() => void markPaid()} disabled={savingPayment} className="admin-btn-primary">
              {savingPayment ? "Saving…" : "Mark as paid"}
            </button>
          ) : null}
        </div>
      ) : unproven ? (
        <div className="admin-notice" role="status">
          <p className="min-w-0 flex-1 basis-72">
            This order says Refunded, but nothing shows that the money went back. Check {({ paypal: "PayPal", azampay: "AzamPay" })[order.payment_method] ?? "your bank"}. If the money was sent, write its reference below. If not, set the order back to paid.
          </p>
          {canEdit ? <button type="button" onClick={() => void savePaymentStatus("paid")} disabled={savingPayment} className="admin-btn-outline">Set back to paid</button> : null}
        </div>
      ) : unpaid ? (
        <div className="admin-notice" role="status">Not paid yet. Send nothing until this order says Paid.</div>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <PaymentProofs proofs={proofs} amount={exactTzs(order.total_tzs)} reference={order.order_number} canEdit={canEdit && waitingTransfer} busy={savingPayment} onConfirm={() => void markPaid()} onChanged={() => void fetchOrder()} />
          <dl className="admin-card px-5 py-1">
            {[
              ["Payment", method, <StatusBadge key="p" status={order.payment_status} />],
              ["Order", null, <StatusBadge key="o" status={order.order_status} />],
              ["Shipment", null, <span key="s">{order.shipping_location_name ?? "Not started"}</span>],
            ].map(([label, hint, value], n) => (
              <div key={label} className="flex items-center justify-between gap-4 py-3.5" style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
                <dt>{label}{hint ? <span className="block text-sm text-zinc-500">{hint}</span> : null}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>

          <section className="admin-card p-5">
            <h2 className="admin-section-title">Items</h2>
            <ul>
              {items.map((item, n) => (
                <li key={item.id} className="flex items-center gap-4 py-3" style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
                  {item.photo ? <img src={item.photo} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-white object-contain" /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{item.product_name}</span>
                    <span className="block text-sm text-zinc-500">{item.quantity} × {formatMoneyTzs(item.unit_price_tzs)}</span>
                  </span>
                  <span className="shrink-0 font-semibold">{formatMoneyTzs(item.line_total_tzs)}</span>
                </li>
              ))}
            </ul>
          </section>

      <div className="admin-card p-5 space-y-4">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Tell the customer where the order is</h2>
        <p className="text-sm text-zinc-500">
          The customer sees this on the website and in the app. Now:{" "}
          <strong className="text-zinc-700 dark:text-zinc-300">{order.shipping_location_name ?? "no place yet"}</strong>
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="admin-label">Place</label>
            <select
              value={shipmentLocationId}
              onChange={(e) => setShipmentLocationId(e.target.value)}
              className="admin-input w-full"
            >
              <option value="">Choose a place</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">Also change the order to</label>
            <select
              value={shipmentOrderStatus}
              onChange={(e) => setShipmentOrderStatus(e.target.value)}
              className="admin-input w-full"
            >
              {SHIPMENT_STATUS_OPTIONS.map((s) => (
                <option key={s.value || "auto"} value={s.value} disabled={Boolean(dispatchProblem) && LEFT.includes(s.value)}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="admin-label">Note for customer (optional)</label>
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
          className="admin-btn-primary"
        >
          {savingShipment ? "Saving…" : "Send update"}
        </button>
      </div>

      <div className="admin-card overflow-x-auto">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Change history</h2>
          <p className="text-sm text-zinc-500 mt-1">Who changed what, and when.</p>
        </div>
        {activityLogs.length === 0 ? (
          <p className="px-5 py-8 text-sm text-zinc-500 text-center">No changes yet.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800">
                <th>When</th>
                <th>Changed by</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {activityLogs.map((log) => {
                const row = formatActivityRow(log);
                return (
                  <tr key={log.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="whitespace-nowrap">{row.when}</td>
                    <td className="text-zinc-700 dark:text-zinc-300">{row.who}</td>
                    <td>{row.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
        </div>

        <div className="space-y-6">
          <section className="admin-card p-5">
            <h2 className="admin-section-title mb-3">Amounts</h2>
            <dl className="space-y-2">
              {[
                ["Items", order.subtotal_tzs],
                ["Discount", Number(order.discount_tzs) ? -Number(order.discount_tzs) : null],
                ["Shipping", Number(order.shipping_fee_tzs) || null],
                ["Shipping, paid apart", quote?.status === "paid" ? quote.amount_tzs : null],
              ].filter(([, amount]) => amount !== null && amount !== undefined).map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-4"><dt className="text-zinc-500">{label}</dt><dd>{formatMoneyTzs(amount)}</dd></div>
              ))}
              <div className="flex justify-between gap-4 pt-2 text-lg font-bold" style={{ borderTop: "1px solid var(--line)" }}><dt>Total</dt><dd>{formatMoneyTzs(order.total_tzs)}</dd></div>
              <div className="flex justify-between gap-4 text-sm text-zinc-500"><dt>The customer owes or paid</dt><dd>{exactTzs(order.total_tzs)}</dd></div>
            </dl>
            {payments.length > 0 ? (
              <ul className="mt-4 space-y-2 text-sm text-zinc-500">
                {payments.map((p) => (
                  <li key={p.id}>{PAYMENT_METHODS[p.provider] ?? statusText(p.provider)}, {statusText(p.status).toLowerCase()}, {dateTime(p.created_at)}</li>
                ))}
              </ul>
            ) : null}
          </section>

          <ShippingPrice key={`${quote?.id}-${quote?.status}`} order={order} quote={quote} canEdit={canAction("ord-shipping", "edit")} onChanged={() => void fetchOrder()} />

          <OrderEmails order={order} emails={emails} canEdit={canEdit} onChanged={() => void fetchOrder()} />

          <section className="admin-card p-5">
            <h2 className="admin-section-title mb-2">{order.shipping_by === OWN_AGENT ? "Customer and agent’s address" : "Deliver to"}</h2>
            <p className="font-medium">{order.customer_name}</p>
            <p className="text-zinc-500">{order.customer_phone}</p>
            {order.customer_email ? <p className="break-all text-zinc-500">{order.customer_email}</p> : null}
            <p className="mt-2">{[order.shipping_address_line1, order.shipping_city, order.shipping_region, order.shipping_country].filter(Boolean).join(", ")}</p>
            {order.shipping_notes ? <p className="mt-2 text-zinc-500">Note: {order.shipping_notes}</p> : null}
          </section>

          {canEdit && unproven ? (
            <section className="admin-card p-5">
              <RecordRefund paymentMethod={order.payment_method} url={`/api/v1/admin/updateOrderPaymentStatus/${order.id}`} method="put" body={{ payment_status: "refunded" }} amountTzs={order.total_tzs} onRecorded={() => void fetchOrder()} />
            </section>
          ) : null}

          {canEdit && order.payment_status !== "refunded" ? (
            <section className="admin-card space-y-5 p-5">
              <h2 className="admin-section-title">Change status</h2>
              {[
                ["Payment", "payment-status", paymentStatus, setPaymentStatus, PAYMENT_STATUSES, savePaymentStatus, savingPayment, order.payment_status],
                ["Order", "order-status", orderStatus, setOrderStatus, ORDER_STATUSES, saveOrderStatus, savingOrder, order.order_status],
              ].map(([label, field, value, setValue, choices, save, saving, current]) => (
                <div key={field}>
                  <label htmlFor={field} className="admin-label">{label}</label>
                  <select id={field} value={value} onChange={(e) => setValue(e.target.value)} className="admin-input w-full">
                    {choices.map((c) => <option key={c.value} value={c.value} disabled={field === "order-status" && Boolean(dispatchProblem) && LEFT.includes(c.value)}>{c.label}</option>)}
                  </select>
                  {field === "order-status" && dispatchProblem && !["cancelled", "refunded"].includes(current) ? <p className="mt-2 text-sm text-zinc-500">Cannot be shipped yet. {dispatchProblem}</p> : null}
                  {value !== current ? (
                    <button type="button" onClick={() => void save()} disabled={saving} className="admin-btn-primary mt-2 w-full">{saving ? "Saving…" : `Save ${label.toLowerCase()}`}</button>
                  ) : null}
                </div>
              ))}
              {order.payment_status === "paid" ? (
                <RecordRefund paymentMethod={order.payment_method} url={`/api/v1/admin/updateOrderPaymentStatus/${order.id}`} method="put" body={{ payment_status: "refunded" }} amountTzs={order.total_tzs} onRecorded={() => void fetchOrder()} />
              ) : null}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
