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
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Refunds</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Orders whose lifecycle status is <strong className="text-zinc-300">refunded</strong>. Issue refunds from a payment record via{" "}
            <Link className="text-brand hover:text-brand/80" to="/payments/transactions">
              Transactions
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Order</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Amount</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Payment</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o, i) => (
                  <tr key={o.id} className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3 font-mono text-xs text-brand">{o.order_number}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{o.customer_name}</td>
                    <td className="px-4 py-3 font-semibold text-red-400">{formatMoneyTzs(o.total_tzs)}</td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300 capitalize">{String(o.payment_method ?? "").replace(/_/g, " ")}</td>
                    <td className="px-4 py-3 text-zinc-500">{o.updated_at ? new Date(o.updated_at).toLocaleDateString() : "—"}</td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/orders/view/${o.id}`}
                        className="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 hover:text-brand transition-colors inline-flex"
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
