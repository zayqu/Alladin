import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { HiOutlineCube } from "react-icons/hi2";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import api from "@/api/http.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/shop/StatusBadge.jsx";
import AccountNav from "@/pages/account/AccountNav.jsx";
import OrderProblems from "@/components/shop/OrderProblems.jsx";
import SupportContact from "@/components/shop/SupportContact.jsx";
import PendingPayment from "@/components/shop/PendingPayment.jsx";

const OrderDetailPage = () => {
  const { id } = useParams();
  const [order, setOrder] = React.useState(null);
  const [lineItems, setLineItems] = React.useState([]);
  const [activities, setActivities] = React.useState([]);
  const [problems, setProblems] = React.useState([]);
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

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-start gap-4 flex-wrap">
        <Link
          to="/account/orders"
          className="p-2 border transition-colors hover:border-[var(--brand-primary)]"
          style={{ borderColor: "var(--border)", borderRadius: "var(--radius-sm)", color: "var(--text-secondary)" }}
          aria-label="Back to orders"
        >
          <ArrowLeftIcon className="w-5 h-5" />
        </Link>
        <div className="flex-1 min-w-48">
          <h1 className="store-page-title">Order #{order.id}</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Placed{" "}
            {new Date(order.created_at).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <OrderStatusBadge status={order.order_status} />
          <PaymentStatusBadge status={order.payment_status} />
        </div>
      </div>

      <AccountNav />

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <StorePanel title="Items ordered">
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex gap-4">
                  {item.product_image ? (
                    <img
                      src={item.product_image}
                      alt={item.product_name}
                      className="w-16 h-16 object-cover shrink-0"
                      style={{ borderRadius: "var(--radius-sm)" }}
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
              {(Number(order.shipping_fee_tzs) > 0 || Number(order.shipping_cost_tzs) > 0) && (
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--text-muted)" }}>Shipping</span>
                  <span style={{ color: "var(--text-primary)" }}>
                    {formatMoneyTzs(order.shipping_fee_tzs ?? order.shipping_cost_tzs)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg pt-2 border-t" style={{ borderColor: "var(--border)" }}>
                <span style={{ color: "var(--text-primary)" }}>Total</span>
                <span style={{ color: "var(--brand-ink)" }}>{formatMoneyTzs(order.total_tzs)}</span>
              </div>
            </div>
          </StorePanel>

          {timeline.length > 0 ? (
            <StorePanel title="Order updates">
              <div className="relative">
                <div
                  className="absolute left-3.5 top-4 bottom-4 w-0.5"
                  style={{ background: "var(--border)" }}
                />
                <div className="space-y-6">
                  {timeline.map((event, idx) => (
                    <div key={event.id ?? idx} className="flex gap-4">
                      <div className="relative z-10">
                        <CheckCircleIcon
                          className="w-7 h-7"
                          style={{ color: idx === 0 ? "var(--brand-primary)" : "var(--text-muted)" }}
                        />
                      </div>
                      <div className="flex-1 pb-1">
                        <p className="font-semibold text-sm capitalize" style={{ color: "var(--text-primary)" }}>
                          {event.title}
                        </p>
                        {event.detail ? (
                          <p className="text-sm mt-0.5 capitalize" style={{ color: "var(--text-secondary)" }}>
                            {event.detail}
                          </p>
                        ) : null}
                        <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                          {new Date(event.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </StorePanel>
          ) : null}
        </div>

        <div className="space-y-4">
          <StorePanel title="Delivery address">
            <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
              {order.customer_name ?? order.full_name ?? "—"}
            </p>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {order.customer_phone ?? order.phone ?? ""}
            </p>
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
              {order.payment_method?.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
            </p>
            <div className="mt-2">
              <PaymentStatusBadge status={order.payment_status} />
            </div>
            {pending ? (
              <div className="mt-4">
                <PendingPayment key={version} order={order} onChanged={() => setVersion((n) => n + 1)} />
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
