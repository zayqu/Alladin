import React from "react";
import { Link, useParams } from "react-router-dom";
import { HiOutlineCube } from "react-icons/hi2";
import api from "@/api/http.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/shop/StatusBadge.jsx";
import OrderProblems from "@/components/shop/OrderProblems.jsx";
import SupportContact from "@/components/shop/SupportContact.jsx";
import CancelOrder from "@/components/shop/CancelOrder.jsx";
import PendingPayment from "@/components/shop/PendingPayment.jsx";
import ShippingQuote from "@/components/shop/ShippingQuote.jsx";
import { OWN_AGENT, agentLines, shippingText, showsShippingQuote } from "@shared/shipping.js";

const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = React.useState(null);
  const [lineItems, setLineItems] = React.useState([]);
  const [activities, setActivities] = React.useState([]);
  const [problems, setProblems] = React.useState([]);
  const [quote, setQuote] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    api
      .get(`/api/v1/customer/getMyOrder/${id}`)
      .then((r) => {
        setOrder(r.data.order ?? null);
        setLineItems(Array.isArray(r.data.items) ? r.data.items : []);
        setActivities(Array.isArray(r.data.activities) ? r.data.activities : []);
        setProblems(Array.isArray(r.data.problems) ? r.data.problems : []);
        setQuote(r.data.shipping_quote ?? null);
      })
      .catch(() => {
        setOrder(null);
        setLineItems([]);
        setActivities([]);
      })
      .finally(() => setLoading(false));
  }, [id, version]);

  if (loading) {
    return <PageSpinner />;
  }

  if (!order) {
    return (
      <div className="max-w-5xl mx-auto text-center py-20" style={{ color: "var(--text-muted)" }}>
        Order not found
        <div className="mt-4">
          <Link to="/account/orders" className="text-sm font-semibold" style={{ color: "var(--brand-ink)" }}>
            Back to orders
          </Link>
        </div>
      </div>
    );
  }

  const items = lineItems.length ? lineItems : order.items ?? [];
  const timeline = activities.length ? activities : [];
  const pending = order.payment_status !== "paid" && order.order_status === "pending_payment";
  const cancelledUnpaid = order.order_status === "cancelled" && !["paid", "refunded"].includes(order.payment_status);

  return (
    <div className="space-y-6">
      <nav className="store-breadcrumb !mb-0" aria-label="Breadcrumb">
        <Link to="/account/orders">‹ Orders</Link>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="store-page-title break-all">Order {order.order_number}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Placed {new Date(order.created_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <OrderStatusBadge status={order.order_status} />
          {cancelledUnpaid ? null : <PaymentStatusBadge status={order.payment_status} />}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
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
                <span style={{ color: "var(--text-muted)" }}>Shipping</span>
                <span style={{ color: "var(--text-primary)" }}>{shippingText(order, quote, formatMoneyTzs)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                <span style={{ color: "var(--text-primary)" }}>Total</span>
                <span style={{ color: "var(--text-primary)" }}>{formatMoneyTzs(order.total_tzs)}</span>
              </div>
            </div>
          </StorePanel>

          {timeline.length > 0 ? (
            <StorePanel title="Track your order">
              <ol>
                {timeline.map((event, idx) => (
                  <li key={event.id ?? idx} className="relative flex gap-4 pb-5 last:pb-0">
                    {idx < timeline.length - 1 && <span className="absolute bottom-0 left-[5px] top-4 w-0.5" style={{ background: "var(--border)" }} aria-hidden />}
                    <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full" style={{ background: idx === 0 ? "var(--brand-primary)" : "var(--border-strong)" }} aria-hidden />
                    <div className="min-w-0">
                      <p className="font-semibold">{event.title}</p>
                      {event.detail ? <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>{event.detail}</p> : null}
                      <p className="mt-0.5 text-sm" style={{ color: "var(--text-muted)" }}>{new Date(event.created_at).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </StorePanel>
          ) : null}
        </div>

        <div className="space-y-4">
          {showsShippingQuote(order, quote) ? (
            <StorePanel title="Shipping">
              <ShippingQuote order={order} quote={quote} onChanged={() => setVersion((n) => n + 1)} />
            </StorePanel>
          ) : null}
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
              {[order.shipping_city ?? order.city, order.shipping_region, order.shipping_country]
                .filter(Boolean)
                .join(", ")}
            </p>
            {(order.shipping_notes ?? order.notes) ? (
              <p className="text-xs mt-3 italic" style={{ color: "var(--text-muted)" }}>
                Note: {order.shipping_notes ?? order.notes}
              </p>
            ) : null}
          </StorePanel>

          <StorePanel title="Payment">
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {{ manual_transfer: "Bank transfer", paypal: "PayPal", azampay: "Mobile money or card" }[order.payment_method] ?? order.payment_method?.replace(/_/g, " ")}
            </p>
            <div className="mt-2">
              {cancelledUnpaid ? <p className="text-sm">Nothing to pay</p> : <PaymentStatusBadge status={order.payment_status} />}
            </div>
            {pending ? (
              <div className="mt-4">
                <PendingPayment key={version} order={order} onChanged={() => setVersion((n) => n + 1)} />
                <CancelOrder orderId={order.id} onCancelled={() => setVersion((n) => n + 1)} />
              </div>
            ) : null}
          </StorePanel>

          <OrderProblems key={order.id} order={order} items={items} problems={problems} onReported={setProblems} />
          <StorePanel title="Need help?">
            <SupportContact className="text-sm" message={`Hello, I need help with order ${order.order_number ?? order.id}.`} />
          </StorePanel>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
