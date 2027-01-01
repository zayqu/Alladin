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
import HandoverFiles from "@/components/HandoverFiles.jsx";
import MoneyArrived, { BankLines } from "@/components/MoneyArrived.jsx";
import OrderStep from "@/components/OrderStep.jsx";
import { OWN_AGENT, agentLines, isExpress } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { exactTzs } from "@shared/settlement.js";

const options = (values) => values.map((value) => ({ value, label: statusText(value) }));
const ORDER_STATUSES = options(["pending_payment", "awaiting_fulfillment", "processing", "shipped", "delivered", "cancelled"]);
/** Paid is not chosen here: it follows from the money that staff writes down. */
const PAYMENT_STATUSES = options(["pending", "unpaid"]);
const LEFT = ["shipped", "delivered"];

/** What came in and what went back, goods and shipping apart. */
function moneyOf(order, shippingPaid, proven, lines) {
  const counted = lines.filter((line) => line.purpose === "goods" && !line.voided_at);
  const sum = (sign) => counted.reduce((n, line) => n + Math.max(0, sign * line.amount_tzs), 0);
  // Older orders and online payments have no lines from the bank.
  const goods = counted.length ? sum(1) : ["paid", "refunded"].includes(order.payment_status) ? Number(order.total_tzs) : 0;
  const goodsBack = counted.length ? sum(-1) : order.payment_status === "refunded" && proven ? goods : 0;
  const shipping = shippingPaid ? Number(shippingPaid.received_tzs ?? shippingPaid.amount_tzs) : 0;
  const returned = goodsBack + (shippingPaid?.refund === "returned" ? shipping : 0);
  return { goods, shipping, returned, received: goods + shipping, shippingOpen: shippingPaid && !shippingPaid.refund ? shipping : 0, keptWhy: shippingPaid?.refund === "kept" ? shippingPaid.refund_note : null };
}
const PAYMENT_METHODS = { manual_transfer: "Bank transfer", paypal: "PayPal", azampay: "Mobile money or card" };

const dateTime = (value) => (value ? serverDate(value).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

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

  if (log.activity_type === "handover") return { when, who, summary: `${log.new_value === "removed" ? "Proof of handover taken away" : `Proof of handover added (${log.new_value})`}${log.note ? `: ${log.note}` : ""}` };
  if (log.activity_type === "goods_checked") return { when, who, summary: "All pieces are here and checked" };
  if (log.activity_type === "bank_in") return { when, who, summary: `Money found in the bank: ${log.note}` };
  if (log.activity_type === "bank_out") return { when, who, summary: `Money sent back: ${log.note}` };
  if (log.activity_type === "money_back") return { when, who, summary: `The customer reads that money went back: ${log.note}` };
  if (log.activity_type === "part_paid") return { when, who, summary: log.note };
  if (log.activity_type === "less_money") return { when, who, summary: `Less money was enough. Missing: ${log.note}` };
  if (log.activity_type === "return") return { when, who, summary: `Return of ${log.note}: ${statusText(log.new_value).toLowerCase()}` };
  if (log.activity_type === "payment_proof") return { when, who, summary: `Payment not received: ${log.note}` };
  if (log.activity_type === "shipping_money") return { when, who, summary: `Shipping money found in the bank: ${log.note}` };
  if (log.activity_type === "shipping_refund") return { when, who, summary: `Shipping money ${log.new_value === "returned" ? "given back" : "kept"}: ${log.note}` };
  if (log.activity_type === "refund_reference") return { when, who, summary: `Refund reference: ${log.note}` };

  if (log.activity_type === "own_agent") return { when, who, summary: `The customer now uses an own agent: ${log.note}` };
  if (log.activity_type === "delivery_address") return { when, who, summary: log.note };

  return { when, who, summary: "Order updated" };
}

/** A part that is not needed every day. */
function Fold({ title, hint, open = false, children }) {
  return (
    <details className="admin-card" open={open}>
      <summary className="cursor-pointer px-5 py-4"><span className="font-semibold">{title}</span><span className="ml-2 text-sm text-zinc-500">{hint}</span></summary>
      {children}
    </details>
  );
}

const OrderDetailPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = React.useState(null);
  const [items, setItems] = React.useState([]);
  const [payments, setPayments] = React.useState([]);
  const [proofs, setProofs] = React.useState([]);
  const [bank, setBank] = React.useState({ state: null, lines: [] });
  const [quote, setQuote] = React.useState(null);
  const [allQuotes, setAllQuotes] = React.useState([]);
  const [agentJobs, setAgentJobs] = React.useState([]);
  const [route, setRoute] = React.useState(null);
  const [handover, setHandover] = React.useState([]);
  /** Why the goods may not leave yet, or null. */
  const [dispatchProblem, setDispatchProblem] = React.useState(null);
  const [waitsForGoods, setWaitsForGoods] = React.useState(false);
  const [activityLogs, setActivityLogs] = React.useState([]);
  const [emails, setEmails] = React.useState([]);
  const [locations, setLocations] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  const [paymentStatus, setPaymentStatus] = React.useState("pending");
  const [orderStatus, setOrderStatus] = React.useState("pending_payment");

  const [savingPayment, setSavingPayment] = React.useState(false);
  const [savingOrder, setSavingOrder] = React.useState(false);
  const [found, setFound] = React.useState(false);

  const fetchOrder = React.useCallback(async () => {
    setLoading(true);
    try {
      const [{ data }, locRes] = await Promise.all([
        api.get(`/api/v1/admin/getOrder/${id}`),
        api.get("/api/v1/admin/getShippingLocations", { params: { per_page: 200, active_only: 1 } }),
      ]);
      setOrder(data.order);
      setItems(data.items ?? []);
      setPayments(data.payments ?? []);
      setProofs(data.payment_proofs ?? []);
      setBank({ state: data.money ?? null, lines: data.receipts ?? [] });
      setQuote(data.shipping_quote ?? null);
      setAllQuotes(data.shipping_quotes ?? []);
      setAgentJobs(data.agent_jobs ?? []);
      setRoute(data.route ?? null);
      setHandover(data.handover ?? []);
      setDispatchProblem(data.order.dispatched_at ? null : data.dispatch_problem ?? null);
      setWaitsForGoods(Boolean(data.waits_for_goods));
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

  const savePaymentStatus = async (status = paymentStatus) => {
    if (order.payment_status === "paid") {
      const ok = await confirm({ title: "Was it marked as paid by mistake?", message: "The transfers written down for the goods no longer count. To give money back, record a refund instead.", confirmLabel: "Yes, it is not paid", variant: "warning" });
      if (!ok) return;
    }
    setSavingPayment(true);
    try {
      const { data } = await api.put(`/api/v1/admin/updateOrderPaymentStatus/${order.id}`, {
        payment_status: status,
      });
      toast.success(data.message);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="admin-spinner" />
      </div>
    );
  }

  if (!order) return null;

  const method = PAYMENT_METHODS[order.payment_method] ?? statusText(order.payment_method);
  const waitingTransfer = order.order_status === "pending_payment" && ["pending", "unpaid"].includes(order.payment_status) && order.payment_method === "manual_transfer";
  const unproven = order.payment_status === "refunded" && !activityLogs.some((log) => log.activity_type === "refund_reference");
  const ended = order.order_status === "cancelled" || order.payment_status === "refunded";
  // Only a refund with its reference counts as given back.
  const money = moneyOf(order, allQuotes.find((q) => q.status === "paid"), !unproven, bank.lines);
  const missing = bank.state?.missing ?? Math.ceil(Number(order.total_tzs));
  /** Money we should not keep: too much, or a part for an order that was cancelled. */
  const goesBack = order.payment_status === "paid" ? bank.state?.extra ?? 0 : order.order_status === "cancelled" && order.payment_status !== "refunded" ? bank.state?.received ?? 0 : 0;
  const pieces = items.reduce((n, item) => n + Number(item.quantity), 0);

  const receipts = <PaymentProofs proofs={proofs} order={order} missing={missing} canEdit={canEdit && waitingTransfer} onChanged={() => void fetchOrder()} />;

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => navigate("/orders/all")} className="admin-icon-btn shrink-0" aria-label="Back to orders">
          <ArrowLeftIcon className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="admin-page-title">{order.order_number} · {order.customer_name}</h1>
          <p className="admin-page-subtitle">{pieces} {pieces === 1 ? "piece" : "pieces"} · placed {dateTime(order.created_at)}{isExpress(order) ? <strong> · Express</strong> : null}</p>
        </div>
        {order.user_id && canMessage ? <Link to={`/customers/messages/order-${order.id}`} className="admin-btn-outline">Message customer</Link> : null}
      </div>

      {unproven ? (
        <div className="admin-notice" role="status">
          <p className="min-w-0 flex-1 basis-72">
            This order says Refunded, but nothing shows that the money went back. Check {({ paypal: "PayPal", azampay: "AzamPay" })[order.payment_method] ?? "your bank"}. If the money was sent, write its reference below. If not, set the order back to paid.
          </p>
          {canEdit ? <button type="button" onClick={() => void savePaymentStatus("paid")} disabled={savingPayment} className="admin-btn-outline">Set back to paid</button> : null}
        </div>
      ) : order.order_status === "cancelled" && order.payment_status !== "refunded" ? (
        <div className="admin-notice" role="status">This order is cancelled.{order.payment_status === "paid" ? " It was paid: give the money back, then record the refund below." : ""}</div>
      ) : null}

      <OrderStep order={order} quote={quote} agentJobs={agentJobs} places={locations} hasProof={handover.length > 0} proofSent={proofs[0]?.status === "sent"} dispatchProblem={dispatchProblem} busy={savingPayment || savingOrder} canEdit={canEdit} canPrice={canAction("ord-shipping", "edit")} money={bank.state} waitsForGoods={waitsForGoods} onTakeStock={takeStock} onChanged={() => void fetchOrder()} />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {proofs[0]?.status === "sent" ? receipts : null}
          <HandoverFiles order={order} files={handover} canEdit={canAction("ord-shipping", "edit")} onChanged={() => void fetchOrder()} />
          {route ? (
            <section className="admin-card p-5">
              <h2 className="admin-section-title mb-3">What the customer sees</h2>
              <p><span className="text-zinc-500">{route.from} → {route.to}</span></p>
              <div className="my-3 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--line)" }}><div className="h-full rounded-full" style={{ width: `${Math.round(route.progress * 100)}%`, background: "var(--admin-accent)" }} /></div>
              <p>Now: <strong>{route.now}</strong></p>
            </section>
          ) : null}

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

          {proofs.length && proofs[0].status !== "sent" ? <Fold title="Payment receipt" hint="Sent by the customer">{receipts}</Fold> : null}

          <Fold title="Emails" hint="What was sent, and send again"><OrderEmails order={order} emails={emails} canEdit={canEdit} onChanged={() => void fetchOrder()} /></Fold>

          <Fold title="History" hint="Who changed what, and when">
            <div className="overflow-x-auto">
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
          </Fold>

          {canEdit && order.payment_status !== "refunded" ? (
            <Fold title="Correct, cancel or refund" hint="Only when something went wrong" open={ended}>
              <div className="max-w-md space-y-5 px-5 pb-5">
              {[
                ["Payment", "payment-status", paymentStatus, setPaymentStatus, PAYMENT_STATUSES.some((c) => c.value === order.payment_status) ? PAYMENT_STATUSES : [...options([order.payment_status]), ...PAYMENT_STATUSES], savePaymentStatus, savingPayment, order.payment_status],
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
                <RecordRefund paymentMethod={order.payment_method} url={`/api/v1/admin/updateOrderPaymentStatus/${order.id}`} method="put" body={{ payment_status: "refunded" }} amountTzs={bank.lines.length ? bank.state.received : order.total_tzs} shippingTzs={money.shippingOpen} onRecorded={() => void fetchOrder()} />
              ) : null}
              </div>
            </Fold>
          ) : null}
        </div>

        <div className="space-y-6">
          <section className="admin-card p-5">
            <h2 className="admin-section-title mb-3">Amounts</h2>
            <dl className="space-y-2">
              {[
                ["Items", order.subtotal_tzs],
                ["Discount", Number(order.discount_tzs) ? -Number(order.discount_tzs) : null],
                ["Shipping", Number(order.shipping_fee_tzs) || null],
              ].filter(([, amount]) => amount !== null && amount !== undefined).map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-4"><dt className="text-zinc-500">{label}</dt><dd>{formatMoneyTzs(amount)}</dd></div>
              ))}
              <div className="flex justify-between gap-4 pt-2 text-lg font-bold" style={{ borderTop: "1px solid var(--line)" }}><dt>Order total</dt><dd>{formatMoneyTzs(order.total_tzs)}</dd></div>
            </dl>
            <h3 className="mb-2 mt-5 font-semibold">Money, in shillings</h3>
            <dl className="space-y-2">
              {[
                ["Order", order.payment_status === "pending" && money.goods > money.returned ? `${exactTzs(missing)} still missing` : money.goods ? `${exactTzs(money.goods)}, received` : order.order_status === "cancelled" ? "Nothing received" : `${exactTzs(order.total_tzs)}, not received yet`],
                quote && order.shipping_by !== OWN_AGENT ? ["Shipping, apart", `${exactTzs(quote.status === "paid" ? money.shipping : quote.amount_tzs)}, ${{ paid: "received", accepted: "accepted, not received yet", offered: "waiting for an answer", expired: "price ran out", declined: "refused" }[quote.status]}`] : null,
                ["Received in total", exactTzs(money.received)],
                money.returned ? ["Given back", exactTzs(money.returned)] : null,
                money.returned ? ["Still with us", exactTzs(money.received - money.returned)] : null,
              ].filter(Boolean).map(([label, text]) => (
                <div key={label} className="flex justify-between gap-4"><dt className="text-zinc-500">{label}</dt><dd className={`text-right ${text.length < 18 ? "whitespace-nowrap" : ""}`}>{text}</dd></div>
              ))}
            </dl>
            {canEdit && !found && !waitingTransfer && order.payment_status !== "refunded" ? <button type="button" onClick={() => setFound(true)} className="admin-btn-outline mt-4 w-full">{order.payment_status === "paid" ? "Another transfer arrived" : "Money arrived for this order"}</button> : null}
            {found ? <div className="mt-4"><MoneyArrived order={order} missing={order.payment_status === "paid" ? 0 : missing} onSaved={() => { setFound(false); void fetchOrder(); }} onClose={() => setFound(false)} /></div> : null}
            <BankLines order={order} lines={bank.lines} backTzs={goesBack} canEdit={canEdit} onChanged={() => void fetchOrder()} />
            {money.keptWhy ? <p className="mt-2 text-sm text-zinc-500">Shipping money kept: {money.keptWhy}</p> : null}
            {allQuotes.length > 1 ? (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-zinc-500">All shipping prices and their references</summary>
                <ul className="mt-2 space-y-1">{allQuotes.map((q) => <li key={q.id}><strong>{q.reference}</strong>: {exactTzs(q.amount_tzs)}, {({ withdrawn: "no longer valid", offered: "sent", accepted: "accepted", declined: "refused", expired: "ran out", paid: "paid" })[q.status]}</li>)}</ul>
                <p className="mt-2 text-zinc-500">Money with the reference of an old price does not pay the new one. Message the customer first.</p>
              </details>
            ) : null}
            {payments.length > 0 ? (
              <ul className="mt-4 space-y-2 text-sm text-zinc-500">
                {payments.map((p) => (
                  <li key={p.id}>{PAYMENT_METHODS[p.provider] ?? statusText(p.provider)}, {statusText(p.status).toLowerCase()}, {dateTime(p.created_at)}</li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="admin-card p-5">
            <h2 className="admin-section-title mb-2">{order.shipping_by === OWN_AGENT ? "Customer and agent’s address" : "Deliver to"}</h2>
            {order.shipping_by === OWN_AGENT ? agentLines(order).map((line) => <p key={line} className="text-zinc-500">{line}</p>) : null}
            <p className="font-medium">{order.customer_name}</p>
            <p className="text-zinc-500">{order.customer_phone}</p>
            {order.customer_email ? <p className="break-all text-zinc-500">{order.customer_email}</p> : null}
            <p className="mt-2">{[order.shipping_address_line1, order.shipping_city, order.shipping_region, order.shipping_country].filter(Boolean).join(", ")}</p>
            {order.shipping_notes ? <p className="mt-2 text-zinc-500">Note: {order.shipping_notes}</p> : null}
          </section>

          {canEdit && unproven ? (
            <section className="admin-card p-5">
              <RecordRefund paymentMethod={order.payment_method} url={`/api/v1/admin/updateOrderPaymentStatus/${order.id}`} method="put" body={{ payment_status: "refunded" }} amountTzs={bank.lines.length ? bank.state.received : order.total_tzs} shippingTzs={money.shippingOpen} onRecorded={() => void fetchOrder()} />
            </section>
          ) : null}

        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
