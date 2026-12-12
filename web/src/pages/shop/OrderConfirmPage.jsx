import React from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import api from "@/api/http.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { useUserStore } from "@/stores/userStore.js";
import { useCartStore } from "@/stores/cartStore.js";
import { readOrderReceipt } from "@/utils/checkoutDraft.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import PesapalPayButton from "@/components/shop/PesapalPayButton.jsx";
import { ORDER_CONFIRM } from "@shared/storefrontLabels.js";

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

const OrderConfirmPage = () => {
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
          {ORDER_CONFIRM.loadFailedTitle}
        </p>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          {ORDER_CONFIRM.loadFailedGuest}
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
          <Link to="/account/orders" className="block text-sm font-semibold hover:underline" style={{ color: "var(--brand-primary)" }}>
            {ORDER_CONFIRM.myOrders}
          </Link>
        ) : (
          <Link to="/auth/register" className="block text-sm font-semibold hover:underline" style={{ color: "var(--brand-primary)" }}>
            {ORDER_CONFIRM.createAccountCta}
          </Link>
        )}
      </div>
    );
  }

  const pendingManual =
    order.payment_method === "manual_transfer" && !paymentConfirmed;
  const pendingPesapal =
    order.payment_method === "pesapal" && !paymentConfirmed;

  return (
    <div className="max-w-xl mx-auto space-y-8 py-10">
      <div className="text-center space-y-4">
        <CheckCircleIcon className="w-16 h-16 mx-auto text-green-400" aria-hidden />
        <h1 className="store-page-title text-2xl sm:text-3xl">
          {ORDER_CONFIRM.thankYou}
        </h1>
        <p style={{ color: "var(--text-muted)" }}>
          {pendingPesapal
            ? "Your order was recorded. Check payment status after completing payment."
            : pendingManual
              ? ORDER_CONFIRM.pendingManualBody
              : ORDER_CONFIRM.receivedBody}
        </p>
      </div>

      {pendingManual ? (
        <p
          className="text-sm rounded-2xl border px-4 py-3"
          style={{ background: "var(--bg-surface)", borderColor: "var(--border)", color: "var(--text-secondary)" }}
        >
          {ORDER_CONFIRM.pendingPaymentNote}
        </p>
      ) : null}

      {pendingPesapal ? (
        <div className="space-y-4">
          <p
            className="text-sm rounded-2xl border px-4 py-3"
            style={{ background: "var(--bg-surface)", borderColor: "var(--border)", color: "var(--text-secondary)" }}
          >
            {apiOrder?.payment_status === "failed"
              ? "Payment didn’t go through. You can try again."
              : apiOrder
                ? "Pesapal hasn’t confirmed payment yet."
                : "Payment status is unavailable. Check your order again."}
          </p>
          {token ? (
            <button type="button" className="btn-outline text-sm" onClick={() => setAttempt((n) => n + 1)} disabled={checkingPayment}>
              {checkingPayment ? "Checking…" : "Check payment status"}
            </button>
          ) : null}
          {(apiOrder || (!token && order.payment_status === "pending")) ? <PesapalPayButton
            orderId={order.id}
            guestEmail={order.guest_email ?? order.customer_email}
            guestPhone={order.customer_phone ?? order.guest_phone}
          /> : null}
        </div>
      ) : null}

      <StorePanel className="!space-y-4 text-left">
        {order.order_number ? (
          <div className="flex justify-between items-center gap-4">
            <p className="text-sm shrink-0" style={{ color: "var(--text-muted)" }}>
              Order number
            </p>
            <p className="font-mono font-bold text-sm text-right break-all" style={{ color: "var(--text-primary)" }}>
              {order.order_number}
            </p>
          </div>
        ) : null}
        <div className="flex justify-between items-center">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Reference ID
          </p>
          <p className="font-bold" style={{ color: "var(--text-primary)" }}>
            #{order.id}
          </p>
        </div>
        <div className="flex justify-between items-center">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Status
          </p>
          <span
            className="text-xs font-bold px-3 py-1 rounded"
            style={{ background: "color-mix(in srgb, var(--brand-primary) 15%, transparent)", color: "var(--brand-primary)" }}
          >
            {(apiOrder?.order_status ?? "").replace(/_/g, " ").toUpperCase() || "Awaiting verification"}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Payment
          </p>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-zinc-500/10" style={{ color: "var(--text-secondary)" }}>
            {(order.payment_method ?? "").replace(/_/g, " ").toUpperCase()}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>Payment status</p>
          <p className="text-sm font-semibold capitalize" style={{ color: "var(--text-primary)" }}>
            {(apiOrder?.payment_status ?? "Unverified").replace(/_/g, " ")}
          </p>
        </div>
        <div className="flex justify-between items-center">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Total
          </p>
          <p className="font-bold text-lg" style={{ color: "var(--brand-primary)" }}>
            {formatMoneyTzs(order.total_tzs)}
          </p>
        </div>
        <div className="pt-3 border-t" style={{ borderColor: "var(--border)" }}>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Delivering to
          </p>
          <p className="font-medium text-sm mt-1" style={{ color: "var(--text-primary)" }}>
            {displayName(order)} · {displayPhone(order)}
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            {addressLine(order)}
            <br />
            {cityLine(order)}
          </p>
        </div>
      </StorePanel>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        {token ? (
          <Link to={`/account/orders/${order.id}`} className="btn-primary text-sm text-center">
            {ORDER_CONFIRM.viewOrderDetails}
          </Link>
        ) : (
          <Link to="/auth/register" className="btn-outline text-sm text-center">
            {ORDER_CONFIRM.createAccountCta}
          </Link>
        )}
        <Link to="/products" className="btn-outline text-sm text-center">
          {ORDER_CONFIRM.continueShopping}
        </Link>
      </div>
    </div>
  );
};

export default OrderConfirmPage;
