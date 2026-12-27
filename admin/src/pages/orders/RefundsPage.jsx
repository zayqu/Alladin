import React from "react";
import { Link } from "react-router-dom";
import { EyeIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { serverDate } from "@shared/serverTime.js";

const RefundsPage = () => {
  const { formatMoneyTzs } = useFormatMoney();
  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getOrders", {
      params: { order_status: "refunded", page, per_page: 25 },
    });
    return paginatedPayload(data.orders);
  }, []);

  const { items: orders, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Refunds</h1>
          <p className="admin-page-subtitle">
            Orders that were refunded. To refund one, open its payment in{" "}
            <Link className="text-brand hover:text-brand/80" to="/payments/transactions">
              Transactions
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16">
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
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o, i) => (
                  <tr key={o.id}>
                    <ListSerialCell index={i} />
                    <td className="font-medium text-zinc-900 dark:text-zinc-100">{o.order_number}</td>
                    <td className="font-medium text-zinc-900 dark:text-zinc-100">{o.customer_name}</td>
                    <td className="font-semibold text-red-400">{formatMoneyTzs(o.total_tzs)}</td>
                    <td className="text-zinc-600 dark:text-zinc-300 capitalize">{String(o.payment_method ?? "").replace(/_/g, " ")}</td>
                    <td className="text-zinc-500">{o.updated_at ? serverDate(o.updated_at).toLocaleDateString() : "—"}</td>
                    <td>
                      <Link
                        to={`/orders/view/${o.id}`}
                        className="admin-icon-btn"
                        title="View order"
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
          <div className="text-center py-14 text-zinc-500">No refunded orders yet.</div>
        )}
      </div>
    </div>
  );
};

export default RefundsPage;
