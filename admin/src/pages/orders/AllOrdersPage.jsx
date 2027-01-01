import React from "react";
import StatusBadge from "@/components/StatusBadge.jsx";
import FilterChips from "@/components/FilterChips.jsx";
import { Link, useSearchParams } from "react-router-dom";
import { EyeIcon, ArchiveBoxIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { statusText } from "@/utils/statusText.js";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { serverDate } from "@shared/serverTime.js";

const STATUS_FILTERS = [
  { value: "", label: "All" },
  ...["pending_payment", "awaiting_fulfillment", "processing", "shipped", "delivered", "cancelled", "refunded"].map((value) => ({ value, label: statusText(value) })),
];

/** Opened from the dashboard. */
const SHIPPING_FILTERS = { needs_price: "Need a shipping price", accepted: "Shipping payments to check", ready: "Ready to ship" };
const NEEDS_FILTERS = { proof: "Payment receipt to check", stock: "Not enough stock", email: "Email not delivered", money_back: "Money to send back" };

const AllOrdersPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const [search, setSearch] = React.useState("");
  const [params, setParams] = useSearchParams();
  const statusFilter = params.get("status") ?? "";
  const shipping = params.get("shipping") ?? "";
  const needs = params.get("needs") ?? "";
  const opened = SHIPPING_FILTERS[shipping] ?? NEEDS_FILTERS[needs];
  const setStatusFilter = (status) => setParams(status ? { status } : {}, { replace: true });

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getOrders", {
        params: { search: search || undefined, order_status: statusFilter || undefined, shipping: shipping || undefined, needs: needs || undefined, page },
      });
      return paginatedPayload(data.orders);
    },
    [search, statusFilter, shipping, needs]
  );

  const { items: orders, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search, statusFilter, shipping, needs],
    debounceMs: search ? 400 : 0,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Orders</h1>
          <p className="admin-page-subtitle">
            {total ?? 0} {total === 1 ? "order" : "orders"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order number or customer"
          className="admin-input w-72"
        />
        {opened ? <button type="button" onClick={() => setStatusFilter("")} className="admin-btn-outline">{opened} ✕</button> : null}
        <FilterChips label="Status" options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} />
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
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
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
                    <td className="font-medium text-zinc-900 dark:text-zinc-100">
                      {o.order_number}
                    </td>
                    <td>
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{o.customer_name}</p>
                      <p className="text-xs text-zinc-400">{o.customer_phone}</p>
                    </td>
                    <td className="text-zinc-900 dark:text-zinc-100 font-semibold">
                      {formatMoneyTzs(o.total_tzs)}
                    </td>
                    <td>
                      <StatusBadge status={o.payment_status} />
                    </td>
                    <td>
                      <StatusBadge status={o.order_status} />
                    </td>
                    <td className="text-zinc-400 text-xs">
                      {serverDate(o.created_at).toLocaleDateString()}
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
          <div className="text-center py-12">
            <ArchiveBoxIcon className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
            <p className="text-zinc-500">No orders found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllOrdersPage;
