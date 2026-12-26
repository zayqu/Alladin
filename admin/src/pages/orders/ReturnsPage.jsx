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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Returns</h1>
          <p className="admin-page-subtitle">
            Items customers asked to send back
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/orders/returns/add" label="New return" />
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
                  <th>ID</th>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id}>
                    <ListSerialCell index={i} />
                    <td className="font-mono text-xs text-brand">#{r.id}</td>
                    <td className="font-mono text-xs text-zinc-500">{r.order_number}</td>
                    <td className="font-medium text-zinc-900 dark:text-zinc-100">{r.customer_name}</td>
                    <td className="text-zinc-600 dark:text-zinc-300">{r.product_name ?? "—"}</td>
                    <td className="text-zinc-500 max-w-[220px] truncate">{r.reason ?? "—"}</td>
                    <td>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 capitalize">
                        {r.status}
                      </span>
                    </td>
                    <td>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/orders/returns/edit/${r.id}`}
                        onDelete={() => void remove(r.id, `Return #${r.id}`)}
                        editClassName="admin-icon-btn"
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
