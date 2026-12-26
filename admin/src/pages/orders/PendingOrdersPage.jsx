import React from "react";
import { Link } from "react-router-dom";
import { EyeIcon, ClockIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";

async function fetchMergedOrdersPage(page, statuses) {
  const results = await Promise.all(
    statuses.map((order_status) =>
      api.get("/api/v1/admin/getOrders", { params: { order_status, page, per_page: 30 } })
    )
  );
  const payloads = results.map((r) => paginatedPayload(r.data.orders));
  const byId = new Map();
  for (const { items } of payloads) {
    for (const o of items) byId.set(o.id, o);
  }
  const merged = [...byId.values()].sort((a, b) => b.id - a.id);
  return {
    items: merged,
    meta: {
      current_page: page,
      last_page: Math.max(...payloads.map((p) => p.meta?.last_page ?? 1)),
      total: payloads.reduce((sum, p) => sum + (p.meta?.total ?? 0), 0),
    },
  };
}

const PendingOrdersPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const fetchPage = React.useCallback(
    (page) => fetchMergedOrdersPage(page, ["pending_payment", "awaiting_fulfillment"]),
    []
  );

  const { items: orders, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ClockIcon className="w-7 h-7 text-brand" />
        <div>
          <h1 className="admin-page-title">Pending Orders</h1>
          <p className="admin-page-subtitle">
            Waiting for payment or to be prepared ({orders.length} shown)
          </p>
        </div>
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="admin-spinner" />
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <ListSerialHeader />
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o, i) => (
                  <tr
                    key={o.id}
                    className=""
                  >
                    <ListSerialCell index={i} />
                    <td className="font-mono text-xs text-brand">{o.order_number}</td>
                    <td>
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{o.customer_name}</p>
                      <p className="text-xs text-zinc-400">{o.customer_phone}</p>
                    </td>
                    <td className="text-zinc-500 text-xs">
                      {new Date(o.created_at).toLocaleDateString()}
                    </td>
                    <td className="font-semibold text-brand">{formatMoneyTzs(o.total_tzs)}</td>
                    <td>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          o.payment_status === "paid"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-brand/15 text-brand"
                        }`}
                      >
                        {o.payment_status}
                      </span>
                    </td>
                    <td>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-zinc-500/15 text-zinc-400">
                        {o.order_status?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td>
                      <Link
                        to={`/orders/view/${o.id}`}
                        className="admin-icon-btn"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <InfiniteScrollFooter
              sentinelRef={sentinelRef}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={hasMore}
              itemCount={orders.length}
              total={total}
              empty={orders.length === 0}
            />
          </>
        )}
        {!loading && orders.length === 0 && (
          <div className="text-center py-12 text-zinc-500">No pending orders</div>
        )}
      </div>
    </div>
  );
};

export default PendingOrdersPage;
