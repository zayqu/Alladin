import React from "react";
import { ArrowUpTrayIcon, BuildingStorefrontIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { classList } from "@/hooks/vueCompat";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkDelete } from "@/hooks/useBulkDelete.js";
import { BulkDeleteButton, BulkSelectAll, BulkSelectOne } from "@/components/BulkDelete.jsx";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import {
  downloadWarehouseImportTemplate,
  parseWarehouseImportFile,
  uploadWarehouseImportRows,
} from "@/utils/warehouseImport.js";

const SUBMENU = "inv-warehouses";

function formatAddress(w) {
  const parts = [w.address_line, w.city, w.region, w.country].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

export default function WarehousesPage() {
  const [importOpen, setImportOpen] = React.useState(false);

  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getWarehouses", { params: { page, per_page: 30 } });
    return paginatedPayload(data.warehouses);
  }, []);

  const { items: warehouses, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const bulk = useBulkDelete(warehouses, {
    submenu: SUBMENU,
    route: "deleteWarehousesBatch",
    idsKey: "warehouse_ids",
    one: "warehouse",
    many: "warehouses",
    message: "The stock lists of these warehouses are removed too.",
    refresh,
  });

  const deleteWarehouse = async (id) => {
    const ok = await confirm({
      title: "Delete this warehouse?",
      message: "Stock rows for this warehouse will be removed.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteWarehouse/${id}`);
      toast.success("Warehouse deleted");
      bulk.removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete warehouse"));
    }
  };

  return (
    <div className={classList("space-y-6")}>
      <div className={classList("flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap")}>
        <div>
          <h1 className={classList("admin-page-title")}>Warehouses</h1>
          <p className={classList("admin-page-subtitle")}>
            Manage storage locations and warehouses
          </p>
        </div>
        <div className={classList("flex items-center gap-2")}>
          <PermissionActionButton
            submenu={SUBMENU}
            action="add"
            onClick={() => setImportOpen(true)}
            className="admin-btn-outline"
          >
            <ArrowUpTrayIcon className="w-4 h-4" />
            Import Excel
          </PermissionActionButton>
          <AddSubmenuButton submenu={SUBMENU} to="/inventory/warehouses/add" label="Add warehouse" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import warehouses from Excel"
        description="Download the template, fill in your warehouses, then upload. Existing codes will be updated."
        entityLabel="warehouse"
        downloadTemplate={downloadWarehouseImportTemplate}
        parseFile={parseWarehouseImportFile}
        uploadRows={(rows, opts) => uploadWarehouseImportRows(rows, { api, ...opts })}
      />

      {bulk.canDelete && warehouses.length > 0 && (
        <div className="flex min-h-11 flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-zinc-500">
            <BulkSelectAll bulk={bulk} /> Select all
          </label>
          <BulkDeleteButton bulk={bulk} />
        </div>
      )}

      <div className={classList("admin-card overflow-x-auto")}>
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="admin-spinner" />
          </div>
        ) : (
          <>
            <div className={classList("grid grid-cols-1 lg:grid-cols-2 gap-4 p-4")}>
              {(warehouses || []).map((wh, i) => {
                const skus = wh.sku_count ?? 0;
                const qty = wh.total_quantity ?? 0;
                const active = Boolean(wh.is_active);
                return (
                  <div
                    key={wh.id}
                    className={classList(
                      "admin-tile relative p-5",
                    )}
                  >
                    <div className={classList("flex items-start justify-between mb-4")}>
                      <div className={classList("flex items-center gap-3")}>
                        {bulk.canDelete && <BulkSelectOne bulk={bulk} id={wh.id} name={wh.name} />}
                        <div
                          className={classList(
                            "w-11 h-11 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center",
                          )}
                        >
                          <BuildingStorefrontIcon className={classList("w-5 h-5 text-brand")} aria-hidden />
                        </div>
                        <div>
                          <h3 className={classList("font-semibold text-zinc-900 dark:text-zinc-100")}>{wh.name}</h3>
                          <p className={classList("text-xs text-zinc-500")}>{wh.code}</p>
                        </div>
                      </div>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/inventory/warehouses/edit/${wh.id}`}
                        onDelete={() => deleteWarehouse(wh.id)}
                        editClassName={classList(
                          "admin-icon-btn",
                        )}
                      />
                    </div>
                    <p className={classList("text-sm text-zinc-500 dark:text-zinc-400 mb-3")}>{formatAddress(wh)}</p>
                    <div
                      className={classList("grid grid-cols-3 gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800")}
                    >
                      <div className={classList("text-center")}>
                        <p className={classList("text-xs text-zinc-500")}>Products</p>
                        <p className={classList("font-semibold text-zinc-900 dark:text-zinc-100")}>{skus}</p>
                      </div>
                      <div className={classList("text-center")}>
                        <p className={classList("text-xs text-zinc-500")}>Total items</p>
                        <p className={classList("font-semibold text-zinc-900 dark:text-zinc-100")}>{qty}</p>
                      </div>
                      <div className={classList("text-center")}>
                        <p className={classList("text-xs text-zinc-500")}>Status</p>
                        <span
                          className={classList(
                            "text-xs font-medium",
                            active ? "text-emerald-400" : "text-zinc-500",
                          )}
                        >
                          {active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <InfiniteScrollFooter
              sentinelRef={sentinelRef}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={hasMore}
              itemCount={warehouses.length}
              total={total}
              empty={warehouses.length === 0}
            />
          </>
        )}
        {!loading && warehouses.length === 0 && (
          <p className="admin-empty">
            No warehouses yet. Add a storage location to track stock.
          </p>
        )}
      </div>
    </div>
  );
}
