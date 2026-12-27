import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
import { Link, useParams } from "react-router-dom";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { ArrowUturnLeftIcon, ClockIcon, XCircleIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { useUserStore } from "@/stores/userStore.js";
import { useCartStore } from "@/stores/cartStore.js";
import { readOrderReceipt } from "@/utils/checkoutDraft.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import PendingPayment from "@/components/shop/PendingPayment.jsx";
import { proofWaiting } from "@shared/paymentProof.js";
import { orderOutcome } from "@shared/orderOutcome.js";
import { ORDER_LOAD } from "@shared/orderHelp.js";
import { ORDER_CONFIRM } from "@shared/storefrontLabels.js";
import { packingSteps, shippingText } from "@shared/shipping.js";

function displayName(order) {
  if (!order) return "";
  return order.customer_name ?? order.full_name ?? "";
}

function displayPhone(order) {
  if (!order) return "";
  return order.customer_phone ?? order.phone ?? "";
}

function addressLine(order) {
  if (!order) return "";
  return order.shipping_address_line1 ?? order.address ?? "";
}

function cityLine(order) {
  if (!order) return "";
  const city = order.shipping_city ?? order.city ?? "";
  const region = order.shipping_region ?? "";
  const country = order.shipping_country ?? "";
  return [city, region, country].filter(Boolean).join(", ");
}

function nextSteps({ order, paid, transfer }) {
  return [
    ...(paid ? [] : proofWaiting(order) ? ["We look for your money in our bank account, then email you."] : transfer
      ? ["Send the payment to our bank account, with your order number as the reference.", "We confirm your order when the money arrives, and email you."]
      : ["Finish the payment. We confirm your order as soon as it arrives."]),
    ...packingSteps(order),
    "Follow every step under Orders, until it is delivered.",
  ];
}

const OrderConfirmPage = () => {
  usePageHead("Your order", { noindex: true });
  // Draw the prices again when the currencies arrive or change.
  useCurrencyStore((s) => s.getSelectedCurrency());
  const { orderId } = useParams();
  const token = useUserStore((s) => s.token);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const receipt = React.useMemo(() => readOrderReceipt(orderId), [orderId]);
  const [lookup, setLookup] = React.useState(null);
  const [attempt, setAttempt] = React.useState(0);
  const result = token && lookup?.orderId === orderId && lookup?.token === token ? lookup : null;
  const apiOrder = result?.order ?? null;
  const order = apiOrder ?? receipt;
  const paymentConfirmed = apiOrder?.payment_status === "paid";
  const confirmedOrderId = paymentConfirmed ? apiOrder.id : null;
  const checkingPayment = Boolean(token && result?.attempt !== attempt);

  React.useEffect(() => {
    if (!token) return;
    let active = true;
    api
      .get(`/api/v1/customer/getMyOrder/${encodeURIComponent(orderId)}`, { timeout: 10_000 })
      .then(({ data }) => {
        if (active) setLookup({ orderId, token, attempt, order: data.order ?? null });
      })
      .catch(() => {
        if (active) setLookup({ orderId, token, attempt, order: null });
      });
    return () => { active = false; };
  }, [orderId, token, attempt]);

  React.useEffect(() => {
    if (confirmedOrderId != null) void fetchCart();
  }, [confirmedOrderId, fetchCart]);

  if (token && !result) return <PageSpinner />;

  if (!order) {
    return (
      <div className="max-w-md mx-auto text-center py-16 space-y-4">
        <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
          {token ? ORDER_LOAD.failedTitle : ORDER_CONFIRM.loadFailedTitle}
        </p>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          {token ? ORDER_LOAD.failedBody : ORDER_CONFIRM.loadFailedGuest}
        </p>
        <Link to="/products" className="btn-primary text-sm">
          {ORDER_CONFIRM.continueShopping}
        </Link>
        {token ? (
          <button type="button" className="btn-outline text-sm" onClick={() => setAttempt((n) => n + 1)} disabled={checkingPayment}>
            {checkingPayment ? "Checking…" : "Retry loading order"}
          </button>
        ) : null}
        {token ? (
          <Link to="/account/orders" className="block text-sm font-semibold hover:underline" style={{ color: "var(--brand-ink)" }}>
            {ORDER_CONFIRM.myOrders}
          </Link>
        ) : (
          <Link to="/auth/register" className="block text-sm font-semibold hover:underline" style={{ color: "var(--brand-ink)" }}>
            {ORDER_CONFIRM.createAccountCta}
          </Link>
        )}
      </div>
    );
  }

  const outcome = orderOutcome(order, Boolean(apiOrder) || !token);
  const pending = outcome.kind === "pending";
  const open = pending || outcome.kind === "unknown" || outcome.kind === "paid";
  const OutcomeIcon = { paid: CheckCircleIcon, cancelled: XCircleIcon, refunded: ArrowUturnLeftIcon }[outcome.kind] ?? ClockIcon;

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      <div className="space-y-3 text-center">
        <OutcomeIcon className={`mx-auto h-16 w-16 ${outcome.kind === "paid" ? "text-green-600 dark:text-green-400" : ""}`} aria-hidden />
        <h1 className="store-page-title">{outcome.title}</h1>
        <p style={{ color: "var(--text-secondary)" }}>{outcome.body}</p>
      </div>

      {pending && token && apiOrder ? (
        <StorePanel>
          <PendingPayment key={attempt} order={apiOrder} onChanged={() => setAttempt((n) => n + 1)} />
          <button type="button" className="btn-soft w-full" onClick={() => setAttempt((n) => n + 1)} disabled={checkingPayment}>
            {checkingPayment ? "Checking…" : "Check payment status"}
          </button>
        </StorePanel>
      ) : null}

      {outcome.kind === "unknown" ? (
        <button type="button" className="btn-outline w-full" onClick={() => setAttempt((n) => n + 1)} disabled={checkingPayment}>{checkingPayment ? "Checking…" : "Check payment again"}</button>
      ) : null}

      {open ? <StorePanel title="What happens next">
        <ol className="space-y-3">
          {nextSteps({ order, paid: paymentConfirmed, transfer: /transfer/.test(order.payment_method ?? "") }).map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold" style={{ background: "var(--brand-primary-soft)" }} aria-hidden>{i + 1}</span>
              <span style={{ color: "var(--text-secondary)" }}>{step}</span>
            </li>
          ))}
        </ol>
      </StorePanel> : null}

      <section>
        <h2 className="mb-3 text-lg font-semibold">Summary</h2>
        <dl className="store-group">
          {[
            ["Order number", order.order_number],
            ["Total", formatMoneyTzs(order.total_tzs)],
            ["Payment", outcome.step],
            ["Shipping", order.shipping_by ? shippingText(order, null, formatMoneyTzs) : null],
            [order.shipping_by === "own_agent" ? "Your agent" : "Deliver to", [order.shipping_by === "own_agent" ? order.agent_name : displayName(order), order.shipping_by === "own_agent" ? order.agent_phone : displayPhone(order), addressLine(order), cityLine(order)].filter(Boolean).join(", ")],
          ].filter(([, value]) => value).map(([label, value]) => (
            <div key={label} className="store-group__row">
              <dt className="shrink-0" style={{ color: "var(--text-secondary)" }}>{label}</dt>
              <dd className="break-words text-right font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to={token ? `/account/orders/${order.id}` : "/auth/register"} className="btn-primary w-full">
          {token ? "Track order" : ORDER_CONFIRM.createAccountCta}
        </Link>
        <Link to="/products" className="btn-soft w-full">{ORDER_CONFIRM.continueShopping}</Link>
      </div>
    </div>
  );
};

export default OrderConfirmPage;
