import React from "react";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { confirm } from "@/hooks/confirm.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { AddSubmenuButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";

const SUBMENU = "ord-returns";

const ReturnsPage = () => {
  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getReturns", {
      params: { page, per_page: 25 },
    });
    return paginatedPayload(data.returns);
  }, []);

  const { items: rows, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const remove = async (id, label) => {
    const ok = await confirm({
      title: "Delete this return record?",
      message: `${label} will be removed from the queue.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteReturn/${id}`);
      toast.success("Return deleted");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete"));
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Returns</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Customer return requests stored in <span className="font-mono text-xs">order_returns</span>.
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/orders/returns/add" label="New return" />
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
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">ID</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Order</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Product</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Reason</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id} className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3 font-mono text-xs text-brand">#{r.id}</td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-500">{r.order_number}</td>
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{r.customer_name}</td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{r.product_name ?? "—"}</td>
                    <td className="px-4 py-3 text-zinc-500 max-w-[220px] truncate">{r.reason ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-zinc-500/15 text-zinc-300 capitalize">
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/orders/returns/edit/${r.id}`}
                        onDelete={() => void remove(r.id, `Return #${r.id}`)}
                        editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 hover:text-brand transition-colors inline-flex"
                      />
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
              itemCount={rows.length}
              total={total}
              empty={rows.length === 0}
            />
          </>
        )}
        {!loading && rows.length === 0 && (
          <div className="text-center py-14 text-zinc-500">No return requests logged.</div>
        )}
      </div>
    </div>
  );
};

export default ReturnsPage;
