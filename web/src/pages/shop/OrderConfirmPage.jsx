import React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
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
  const [searchParams] = useSearchParams();
  const token = useUserStore((s) => s.token);
  const clearCart = useCartStore((s) => s.clearCart);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const receipt = React.useMemo(() => readOrderReceipt(orderId), [orderId]);
  const [apiOrder, setApiOrder] = React.useState(null);
  const [fetchDone, setFetchDone] = React.useState(!token);
  const paidFromCallback = searchParams.get("paid") === "1";

  React.useEffect(() => {
    if (!token) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setFetchDone(false);
    });
    api
      .get(`/api/v1/customer/getMyOrder/${orderId}`)
      .then((r) => {
        if (!cancelled) setApiOrder(r.data.order ?? null);
      })
      .catch(() => {
        if (!cancelled) setApiOrder(null);
      })
      .finally(() => {
        if (!cancelled) setFetchDone(true);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, token]);

  const baseOrder = apiOrder ?? receipt;
  const order =
    paidFromCallback && baseOrder && baseOrder.payment_status !== "paid"
      ? { ...baseOrder, payment_status: "paid", order_status: "awaiting_fulfillment" }
      : baseOrder;

  React.useEffect(() => {
    if (!order || order.payment_status !== "paid") return;
    clearCart();
    void fetchCart();
  }, [order?.payment_status, order?.id, clearCart, fetchCart]);

  const loading = !fetchDone;

  if (loading) return <PageSpinner />;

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
    order.payment_method === "manual_transfer" && order.payment_status !== "paid";
  const pendingPesapal =
    order.payment_method === "pesapal" && order.payment_status !== "paid";

  return (
    <div className="max-w-xl mx-auto space-y-8 py-10">
      <div className="text-center space-y-4">
        <CheckCircleIcon className="w-16 h-16 mx-auto text-green-400" aria-hidden />
        <h1 className="store-page-title text-2xl sm:text-3xl">
          {ORDER_CONFIRM.thankYou}
        </h1>
        <p style={{ color: "var(--text-muted)" }}>
          {pendingPesapal
            ? ORDER_CONFIRM.pendingPesapalBody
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
            {ORDER_CONFIRM.pendingPesapalNote}
          </p>
          <PesapalPayButton
            orderId={order.id}
            guestEmail={order.guest_email ?? order.customer_email}
            guestPhone={order.customer_phone ?? order.guest_phone}
          />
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
            {(order.order_status ?? "").replace(/_/g, " ").toUpperCase() || "—"}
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
