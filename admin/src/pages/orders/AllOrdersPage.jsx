import React from "react";
import FilterChips from "@/components/FilterChips.jsx";
import { Link } from "react-router-dom";
import { EyeIcon, ArchiveBoxIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";

const statusBadge = (s) => {
  const map = {
    pending_payment: "bg-zinc-500/15 text-zinc-400",
    awaiting_fulfillment: "bg-brand/15 text-brand",
    processing: "bg-blue-500/15 text-blue-400",
    shipped: "bg-indigo-500/15 text-indigo-400",
    delivered: "bg-emerald-500/15 text-emerald-400",
    cancelled: "bg-red-500/15 text-red-400",
    refunded: "bg-pink-500/15 text-pink-400",
  };
  return map[s] ?? "bg-zinc-500/15 text-zinc-400";
};

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "pending_payment", label: "Pending Payment" },
  { value: "awaiting_fulfillment", label: "Awaiting Fulfillment" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
];

const AllOrdersPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getOrders", {
        params: { search: search || undefined, order_status: statusFilter || undefined, page },
      });
      return paginatedPayload(data.orders);
    },
    [search, statusFilter]
  );

  const { items: orders, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search, statusFilter],
    debounceMs: search ? 400 : 0,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Orders</h1>
          <p className="admin-page-subtitle">
            {total ?? 0} total orders
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order # or customer..."
          className="admin-input w-72"
        />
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
                  <th>Order #</th>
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
                    <td className="font-mono text-xs text-zinc-600 dark:text-zinc-300">
                      {o.order_number}
                    </td>
                    <td>
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{o.customer_name}</p>
                      <p className="text-xs text-zinc-400">{o.customer_phone}</p>
                    </td>
                    <td className="text-brand font-semibold">
                      {formatMoneyTzs(o.total_tzs)}
                    </td>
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
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge(o.order_status)}`}>
                        {o.order_status?.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="text-zinc-400 text-xs">
                      {new Date(o.created_at).toLocaleDateString()}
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
