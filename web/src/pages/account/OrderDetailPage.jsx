import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
import { Link, useParams } from "react-router-dom";
import { HiOutlineCube } from "react-icons/hi2";
import api from "@/api/http.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/shop/StatusBadge.jsx";
import OrderProblems from "@/components/shop/OrderProblems.jsx";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { CHAT } from "@shared/messages.js";
import CancelOrder from "@/components/shop/CancelOrder.jsx";
import HandoverFiles from "@/components/shop/HandoverFiles.jsx";
import RouteLine from "@/components/shop/RouteLine.jsx";
import PendingPayment from "@/components/shop/PendingPayment.jsx";
import ShippingQuote from "@/components/shop/ShippingQuote.jsx";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import { proofWaiting } from "@shared/paymentProof.js";
import { ORDER_LOAD, STOCK_REVIEW, orderNext, paymentKey } from "@shared/orderHelp.js";
import ReviewAsk from "@/components/shop/ReviewAsk.jsx";
import OwnAgentInstead from "@/components/shop/OwnAgentInstead.jsx";
import { OWN_AGENT, agentLines, canUseOwnAgent, paidInTotal, shippingLabel, shippingText, showsShippingQuote } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { countryName, dateLocale } from "@shared/i18n/translate.js";

const OrderDetailPage = () => {
  usePageHead("Order", { noindex: true });
  // Draw the prices again when the currencies arrive or change.
  useCurrencyStore((s) => s.getSelectedCurrency());
  const { id } = useParams();
  /** The last answer of the server. It stays on screen when a later check fails. */
  const [seen, setSeen] = React.useState(null);
  /** null, "missing" (not this customer's order) or "failed" (nobody knows right now). */
  const [problem, setProblem] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [version, setVersion] = React.useState(0);
  const refresh = React.useCallback(() => setVersion((n) => n + 1), []);

  React.useEffect(() => {
    let active = true;
    api
      .get(`/api/v1/customer/getMyOrder/${encodeURIComponent(id)}`, { timeout: 15_000 })
      .then(({ data }) => {
        if (!active) return;
        setSeen({ id, at: new Date(), data });
        setProblem(null);
      })
      .catch((error) => active && setProblem(error.response?.status === 404 ? "missing" : "failed"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id, version]);

  // The connection is back: check at once.
  React.useEffect(() => {
    window.addEventListener("online", refresh);
    return () => window.removeEventListener("online", refresh);
  }, [refresh]);

  const known = seen?.id === id && problem !== "missing" ? seen : null;
  const retry = () => {
    if (!known) setLoading(true);
    refresh();
  };

  if (loading) return <PageSpinner />;

  if (!known?.data.order) {
    const failed = problem === "failed";
    return (
      <div className="mx-auto max-w-md space-y-4 py-16 text-center">
        <h1 className="store-section-title">{failed ? ORDER_LOAD.failedTitle : ORDER_LOAD.missingTitle}</h1>
        <p style={{ color: "var(--text-secondary)" }}>{failed ? ORDER_LOAD.failedBody : ORDER_LOAD.missingBody}</p>
        {failed ? <button type="button" onClick={retry} className="btn-primary w-full">{ORDER_LOAD.retry}</button> : null}
        <Link to="/account/orders" className={`${failed ? "btn-outline" : "btn-primary"} w-full`}>{ORDER_LOAD.orders}</Link>
        <WriteToUs className="block py-2 text-sm font-semibold underline underline-offset-4" />
      </div>
    );
  }

  const { order, shipping_quote: quote = null } = known.data;
  const lineItems = known.data.items ?? [];
  const activities = known.data.activities ?? [];
  const problems = known.data.problems ?? [];
  const route = known.data.route ?? null;
  const setProblems = (list) => setSeen((last) => ({ ...last, data: { ...last.data, problems: list } }));
  const next = orderNext(order, quote);
  const items = lineItems.length ? lineItems : order.items ?? [];
  const timeline = activities.length ? activities : [];
  const pending = order.payment_status !== "paid" && order.order_status === "pending_payment";
  const cancelledUnpaid = order.order_status === "cancelled" && !["paid", "refunded"].includes(order.payment_status);
  /** What the customer has to do now stands first, also on a phone. */
  const shippingTurn = showsShippingQuote(order) && ["offered", "accepted"].includes(quote?.status);
  const turn = pending || shippingTurn;

  const shippingPanel = showsShippingQuote(order) ? (
    <StorePanel title="Shipping">
      <ShippingQuote order={order} quote={quote} onChanged={refresh} />
      {canUseOwnAgent(order, quote) ? <OwnAgentInstead order={order} onChanged={refresh} /> : null}
    </StorePanel>
  ) : null;

  const paymentPanel = (
    <StorePanel title="Payment">
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        {{ manual_transfer: "Bank transfer", paypal: "PayPal", azampay: "Mobile money or card" }[order.payment_method] ?? order.payment_method?.replace(/_/g, " ")}
      </p>
      <div className="mt-2">
        {cancelledUnpaid ? <p className="text-sm">Nothing to pay</p> : <PaymentStatusBadge status={order.payment_status} />}
      </div>
      {pending ? (
        <div className="mt-4">
          <PendingPayment key={paymentKey(order)} order={order} onChanged={refresh} />
          {proofWaiting(order) || order.part_paid ? null : <CancelOrder orderId={order.id} onCancelled={refresh} />}
        </div>
      ) : null}
    </StorePanel>
  );

  return (
    <div className="space-y-6">
      <nav className="store-breadcrumb !mb-0" aria-label="Breadcrumb">
        <Link to="/account/orders">‹ Orders</Link>
      </nav>
      {problem === "failed" ? (
        <StoreNotice action={<button type="button" onClick={retry} className="btn-outline">{ORDER_LOAD.retry}</button>}>
          {ORDER_LOAD.stale} {known.at.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}.
        </StoreNotice>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="store-page-title break-all">Order {order.order_number}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Placed {serverDate(order.created_at).toLocaleDateString(dateLocale(), { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <OrderStatusBadge status={order.order_status} />
          {cancelledUnpaid ? null : <PaymentStatusBadge status={order.payment_status} />}
        </div>
      </div>

      {order.stock_review ? (
        <StoreNotice action={<WriteToUs order={order.id} className="btn-outline" />}><strong>{STOCK_REVIEW.title}.</strong> {STOCK_REVIEW.body} {STOCK_REVIEW.refund}</StoreNotice>
      ) : null}

      <div className={`grid gap-6 lg:grid-cols-3 ${turn ? "lg:grid-rows-[auto_1fr]" : ""}`}>
        {turn ? <div className="min-w-0 lg:col-start-3 lg:row-start-1">{pending ? paymentPanel : shippingPanel}</div> : null}
        <div className={`min-w-0 space-y-6 lg:col-span-2 ${turn ? "lg:col-start-1 lg:row-span-2 lg:row-start-1" : ""}`}>
          <ReviewAsk order={order} items={items} />
          <StorePanel title="Items">
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex gap-4">
                  {item.product_image ? (
                    <img
                      src={item.product_image}
                      alt={item.product_name}
                      className="h-16 w-16 shrink-0 border bg-white object-contain"
                      style={{ borderRadius: "var(--radius-sm)", borderColor: "var(--border)" }}
                    />
                  ) : (
                    <div
                      className="w-16 h-16 shrink-0 flex items-center justify-center"
                      style={{ background: "var(--bg-muted)", borderRadius: "var(--radius-sm)" }}
                    >
                      <HiOutlineCube className="w-8 h-8" style={{ color: "var(--text-muted)" }} aria-hidden />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                      {item.product_name}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {formatMoneyTzs(item.unit_price_tzs)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold text-sm shrink-0" style={{ color: "var(--text-primary)" }}>
                    {formatMoneyTzs(item.line_total_tzs ?? item.total_price_tzs)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t space-y-2" style={{ borderColor: "var(--border)" }}>
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--text-muted)" }}>Subtotal</span>
                <span style={{ color: "var(--text-primary)" }}>{formatMoneyTzs(order.subtotal_tzs)}</span>
              </div>
              {order.discount_tzs > 0 ? (
                <div className="flex justify-between text-sm">
                  <span className="text-green-600 dark:text-green-400">Discount ({order.coupon_code})</span>
                  <span className="text-green-600 dark:text-green-400">− {formatMoneyTzs(order.discount_tzs)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--text-muted)" }}>{shippingLabel(order)}</span>
                <span style={{ color: "var(--text-primary)" }}>{shippingText(order, quote, formatMoneyTzs)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                <span style={{ color: "var(--text-primary)" }}>Total</span>
                <span style={{ color: "var(--text-primary)" }}>{formatMoneyTzs(order.total_tzs)}</span>
              </div>
              {paidInTotal(order, quote) ? <p className="flex justify-between gap-4 text-sm"><span>You paid, with shipping</span><span>{formatMoneyTzs(paidInTotal(order, quote))}</span></p> : null}
            </div>
          </StorePanel>

          {timeline.length > 0 || next || route ? (
            <StorePanel title="Track your order">
              <RouteLine route={route} />
              {next ? <p className={`${timeline.length ? "mb-5" : ""} ${route ? "border-t pt-4" : ""}`} style={{ borderColor: "var(--border)" }}><span className="font-semibold">Next:</span> {next}</p> : null}
              <ol>
                {timeline.map((event, idx) => (
                  <li key={event.id ?? idx} className="relative flex gap-4 pb-5 last:pb-0">
                    {idx < timeline.length - 1 && <span className="absolute bottom-0 left-[5px] top-4 w-0.5" style={{ background: "var(--border)" }} aria-hidden />}
                    <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: idx === 0 ? "var(--brand-primary)" : "var(--border-strong)" }} aria-hidden />
                    <div className="min-w-0">
                      <p className="font-semibold">{event.title}</p>
                      {event.detail ? <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>{event.detail}</p> : null}
                      <p className="mt-0.5 text-sm" style={{ color: "var(--text-muted)" }}>{serverDate(event.created_at).toLocaleString(dateLocale(), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </StorePanel>
          ) : null}
          <HandoverFiles order={order} files={known.data.handover} />
        </div>

        <div className={`min-w-0 space-y-4 ${turn ? "lg:col-start-3 lg:row-start-2" : ""}`}>
          {shippingTurn ? null : shippingPanel}
          <StorePanel title={order.shipping_by === OWN_AGENT ? "Your agent in China" : "Delivery address"}>
            {order.shipping_by === OWN_AGENT ? agentLines(order).map((line, i) => <p key={line} className={`text-sm ${i ? "" : "font-semibold"}`}>{line}</p>) : <>
            <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
              {order.customer_name ?? order.full_name ?? "—"}
            </p>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {order.customer_phone ?? order.phone ?? ""}
            </p>
            </>}
            <p className="text-sm mt-2" style={{ color: "var(--text-secondary)" }}>
              {order.shipping_address_line1 ?? order.address ?? ""}
              <br />
              {[order.shipping_city ?? order.city, order.shipping_region, countryName(order.shipping_country)]
                .filter(Boolean)
                .join(", ")}
            </p>
            {(order.shipping_notes ?? order.notes) ? (
              <p className="text-xs mt-3 italic" style={{ color: "var(--text-muted)" }}>
                Note: {order.shipping_notes ?? order.notes}
              </p>
            ) : null}
          </StorePanel>

          {pending ? null : paymentPanel}

          <OrderProblems key={order.id} order={order} items={items} problems={problems} onReported={setProblems} />
          <StorePanel title="Need help?">
            <WriteToUs order={order.id} label={CHAT.aboutOrder} className="btn-soft w-full" />
          </StorePanel>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
