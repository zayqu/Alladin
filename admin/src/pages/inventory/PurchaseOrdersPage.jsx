import React from "react";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { AddSubmenuButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";

const SUBMENU = "inv-purchase";

function statusBadge(status) {
  const s = String(status || "").toLowerCase();
  const map = {
    draft: "bg-zinc-500/15 text-zinc-400",
    ordered: "bg-blue-500/15 text-blue-400",
    partial: "bg-purple-500/15 text-purple-400",
    received: "bg-emerald-500/15 text-emerald-400",
    cancelled: "bg-red-500/15 text-red-400",
    pending: "bg-brand/15 text-brand",
  };
  return map[s] || "bg-zinc-500/15 text-zinc-400";
}

export default function PurchaseOrdersPage() {
  const { formatMoneyTzs } = useFormatMoney();
  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getPurchaseOrders", { params: { page, per_page: 30 } });
    return paginatedPayload(data.purchase_orders);
  }, []);

  const { items: rows, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Purchase Orders</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Track orders placed with suppliers</p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/inventory/purchase-orders/add" label="New purchase order" />
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Reference</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Supplier</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Date</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Total</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((po, i) => (
                  <tr
                    key={po.id}
                    className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3 font-mono text-sm text-brand">{po.reference ?? `PO #${po.id}`}</td>
                    <td className="px-4 py-3 text-zinc-900 dark:text-zinc-100">{po.supplier_name ?? "—"}</td>
                    <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400 text-xs">
                      {po.created_at ? String(po.created_at).slice(0, 10) : "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatMoneyTzs(po.total_tzs)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${statusBadge(po.status)}`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/inventory/purchase-orders/edit/${po.id}`}
                        editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors inline-block"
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
          <p className="text-sm text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8 text-center m-4">
            No purchase orders yet.
          </p>
        )}
      </div>
    </div>
  );
}
