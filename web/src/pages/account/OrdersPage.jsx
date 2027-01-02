import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
import { Link } from "react-router-dom";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { HiOutlineCube } from "react-icons/hi2";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import { OrderStatusBadge } from "@/components/shop/StatusBadge.jsx";
import api from "@/api/http.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";
import { ORDER_GROUPS } from "@shared/storefrontLabels.js";
import { photoSources } from "@shared/mediaUrl.js";
import { orderTurn } from "@shared/orderHelp.js";
import { serverDate } from "@shared/serverTime.js";
import { dateLocale } from "@shared/i18n/translate.js";

const OrdersPage = () => {
  usePageHead("Orders", { noindex: true });
  // Draw the prices again when the currencies arrive or change.
  useCurrencyStore((s) => s.getSelectedCurrency());
  const [group, setGroup] = React.useState("");
  const [orders, setOrders] = React.useState([]);
  const [meta, setMeta] = React.useState(null);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setFailed(false);
      try {
        const r = await api.get("/api/v1/customer/getMyOrders", { params: { page, per_page: 10, group: group || undefined }, timeout: 15_000 });
        if (cancelled) return;
        const paginator = r.data.orders;
        if (paginator?.data && Array.isArray(paginator.data)) {
          setOrders(paginator.data);
          setMeta({
            current_page: paginator.current_page,
            last_page: paginator.last_page,
            per_page: paginator.per_page,
            total: paginator.total,
          });
        } else if (Array.isArray(paginator)) {
          setOrders(paginator);
          setMeta(null);
        } else {
          setOrders([]);
          setMeta(null);
        }
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, group, attempt]);

  return (
    <AccountShell title="Orders">
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Show orders">
        {ORDER_GROUPS.map(([value, label]) => (
          <button key={value} type="button" className="store-chip shrink-0" aria-pressed={group === value} onClick={() => { setGroup(value); setPage(1); }}>{label}</button>
        ))}
      </div>
      {loading ? (
        <PageSpinner />
      ) : failed ? (
        <div className="text-center py-20 space-y-4" style={{ color: "var(--text-primary)" }}>
          <p className="font-semibold">Couldn’t load your orders. They are safe. Check your connection.</p>
          <button type="button" className="btn-primary text-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="flex justify-center">
            <HiOutlineCube className="w-14 h-14" style={{ color: "var(--text-muted)" }} aria-hidden />
          </div>
          <p className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            {group ? "No orders here" : "No orders yet"}
          </p>
          <Link to="/products" className="btn-primary inline-block text-sm">
            Start shopping
          </Link>
        </div>
      ) : (
        <div>
          <div className="store-group">
            {orders.map((order) => (
              <Link key={order.id} to={`/account/orders/${order.id}`} className="store-group__row !items-start !py-4">
                {order.photo ? <img {...photoSources(order.photo, "64px")} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-white object-contain" loading="lazy" /> : null}
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="break-words font-semibold">{order.first_item ?? order.order_number}{order.item_count > 1 ? ` and ${order.item_count - 1} more` : ""}</span>
                    <OrderStatusBadge status={order.order_status} />
                  </span>
                  {orderTurn(order) ? <span className="mt-1 block font-semibold" style={{ color: "var(--brand-ink)" }}>{orderTurn(order)}</span> : null}
                  <span className="mt-1 block text-sm" style={{ color: "var(--text-muted)" }}>
                    {order.order_number} · {serverDate(order.created_at).toLocaleDateString(dateLocale(), { year: "numeric", month: "short", day: "numeric" })}
                    {order.current_location_name ? ` · ${order.current_location_name}` : ""}
                  </span>
                  <span className="mt-1 block font-semibold sm:hidden">{formatMoneyTzs(order.total_tzs)}</span>
                </span>
                <span className="hidden shrink-0 font-semibold sm:block">{formatMoneyTzs(order.total_tzs)}</span>
                <ChevronRightIcon className="h-5 w-5 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden />
              </Link>
            ))}
          </div>

          {meta && meta.last_page > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="btn-outline text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                {page} / {meta.last_page}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= meta.last_page}
                className="btn-outline text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
      )}
    </AccountShell>
  );
};

export default OrdersPage;
