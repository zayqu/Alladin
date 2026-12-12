import React from "react";
import { Link } from "react-router-dom";
import { EyeIcon, TruckIcon } from "@heroicons/react/24/outline";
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

const ShippingPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const fetchPage = React.useCallback(
    (page) => fetchMergedOrdersPage(page, ["shipped", "processing"]),
    []
  );

  const { items: orders, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <TruckIcon className="w-7 h-7 text-brand" />
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Shipping Tracker</h1>
          <p className="text-sm text-zinc-500 mt-1">Active shipments — processing and shipped orders</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Order #</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Destination</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Current Location</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Total</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o, i) => (
                  <tr key={o.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">{o.order_number}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{o.customer_name}</p>
                      <p className="text-xs text-zinc-400">{o.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 text-xs">
                      {o.shipping_city}{o.shipping_region ? `, ${o.shipping_region}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      {o.shipping_location_name ? (
                        <span className="px-2 py-1 bg-blue-500/15 text-blue-400 rounded-full text-xs font-medium">
                          {o.shipping_location_name}
                        </span>
                      ) : (
                        <span className="text-zinc-400 text-xs">Not set</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        o.order_status === "shipped"
                          ? "bg-indigo-500/15 text-indigo-400"
                          : "bg-blue-500/15 text-blue-400"
                      }`}>
                        {o.order_status?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-brand font-semibold">{formatMoneyTzs(o.total_tzs)}</td>
                    <td className="px-4 py-3">
                      <Link to={`/orders/view/${o.id}`}
                        className="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-400 hover:text-brand transition-colors inline-flex">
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
          <div className="text-center py-12">
            <TruckIcon className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
            <p className="text-zinc-500">No active shipments</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShippingPage;
