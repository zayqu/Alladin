import React from "react";
import api from "@/api/http";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkDelete } from "@/hooks/useBulkDelete.js";
import { BulkDeleteButton, BulkSelectAll, BulkSelectOne } from "@/components/BulkDelete.jsx";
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

  const { items: rows, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const bulk = useBulkDelete(rows, {
    submenu: SUBMENU,
    route: "deletePurchaseOrdersBatch",
    idsKey: "purchase_order_ids",
    one: "purchase order",
    many: "purchase orders",
    message: "The orders and their item lists are removed. Stock already received does not change.",
    refresh,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Purchase Orders</h1>
          <p className="admin-page-subtitle">What you ordered from suppliers</p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/inventory/purchase-orders/add" label="New purchase order" />
      </div>

      <BulkDeleteButton bulk={bulk} />

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="admin-spinner" />
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  {bulk.canDelete && <th scope="col"><BulkSelectAll bulk={bulk} /></th>}
                  <ListSerialHeader />
                  <th>Reference</th>
                  <th>Supplier</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((po, i) => (
                  <tr
                    key={po.id}
                    className=""
                  >
                    {bulk.canDelete && <td><BulkSelectOne bulk={bulk} id={po.id} name={po.reference ?? `PO #${po.id}`} /></td>}
                    <ListSerialCell index={i} />
                    <td className="font-mono text-sm text-brand">{po.reference ?? `PO #${po.id}`}</td>
                    <td className="text-zinc-900 dark:text-zinc-100">{po.supplier_name ?? "—"}</td>
                    <td className="text-zinc-500 dark:text-zinc-400 text-xs">
                      {po.created_at ? String(po.created_at).slice(0, 10) : "—"}
                    </td>
                    <td className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatMoneyTzs(po.total_tzs)}
                    </td>
                    <td>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${statusBadge(po.status)}`}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/inventory/purchase-orders/edit/${po.id}`}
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
          <p className="admin-empty">
            No purchase orders yet.
          </p>
        )}
      </div>
    </div>
  );
}
