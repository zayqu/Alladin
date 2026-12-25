import React from "react";
import { Link } from "react-router-dom";
import { HiOutlineCube, HiOutlineMapPin } from "react-icons/hi2";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import { OrderStatusBadge } from "@/components/shop/StatusBadge.jsx";
import api from "@/api/http.js";
import { formatMoneyTzs } from "@/hooks/formatMoney.js";

const OrdersPage = () => {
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
        const r = await api.get("/api/v1/customer/getMyOrders", { params: { page, per_page: 10 } });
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
  }, [page, attempt]);

  return (
    <AccountShell>
      {loading ? (
        <PageSpinner />
      ) : failed ? (
        <div className="text-center py-20 space-y-4" style={{ color: "var(--text-primary)" }}>
          <p className="font-semibold">Couldn’t load your orders. Check your connection.</p>
          <button type="button" className="btn-primary text-sm" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="flex justify-center">
            <HiOutlineCube className="w-14 h-14" style={{ color: "var(--text-muted)" }} aria-hidden />
          </div>
          <p className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            No orders yet
          </p>
          <Link to="/products" className="btn-primary inline-block text-sm">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/account/orders/${order.id}`}
              className="flex gap-4 items-center justify-between border p-4 transition-colors hover:border-[var(--brand-primary)] product-card"
              style={{ background: "var(--bg-elevated)", borderColor: "var(--border)", borderRadius: "var(--radius-md)" }}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                    Order #{order.id}
                  </span>
                  <OrderStatusBadge status={order.order_status} />
                </div>
                <p className="text-xs mt-1 flex items-center gap-1 flex-wrap" style={{ color: "var(--text-muted)" }}>
                  <span>
                    {new Date(order.created_at).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  {order.current_location_name ? (
                    <>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        <HiOutlineMapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
                        {order.current_location_name}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold" style={{ color: "var(--brand-primary)" }}>
                  {formatMoneyTzs(order.total_tzs)}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {order.item_count ?? "—"} item{order.item_count !== 1 ? "s" : ""}
                </p>
              </div>
            </Link>
          ))}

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
