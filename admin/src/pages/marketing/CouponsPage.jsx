import React from "react";
import { ArrowUpTrayIcon, TicketIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import toast from "react-hot-toast";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";
import {
  downloadCouponImportTemplate,
  parseCouponImportFile,
  uploadCouponImportRows,
} from "@/utils/couponImport.js";

const SUBMENU = "mkt-coupons";

const CouponsPage = () => {
  const [importOpen, setImportOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getCoupons", { params: { page, per_page: 30 } });
    return paginatedPayload(data.coupons);
  }, []);

  const { items: coupons, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const { selected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId } =
    useBulkSelection(coupons);

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this coupon?",
      message: "Customers will no longer be able to apply this code.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCoupon/${id}`);
      toast.success("Coupon deleted");
      removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Failed to delete coupon"));
    }
  };

  const handleBulkDelete = async () => {
    const label = `${selected.length} ${selected.length === 1 ? "coupon" : "coupons"}`;
    const confirmed = await confirm({
      title: `Delete ${label}?`,
      message: "Customers will no longer be able to apply these codes.",
      confirmLabel: `Delete ${label}`,
    });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/admin/deleteCouponsBatch", { coupon_ids: selected });
      const unavailable = data.unavailable_count ? ` ${data.unavailable_count} already unavailable.` : "";
      toast.success(`${data.deleted_count} deleted.${unavailable}`);
      clear();
      refresh();
    } catch {
      toast.error("Could not delete the selected coupons. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Coupons</h1>
          <p className="text-sm text-zinc-500 mt-1">Discount codes for customers</p>
        </div>
        <div className="flex items-center gap-2">
          <PermissionActionButton
            submenu={SUBMENU}
            action="add"
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <ArrowUpTrayIcon className="w-4 h-4" />
            Import Excel
          </PermissionActionButton>
          <AddSubmenuButton submenu={SUBMENU} to="/marketing/coupons/add" label="Add Coupon" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import coupons from Excel"
        description="Download the template, fill in discount codes, then upload. Existing codes will be updated."
        entityLabel="coupon"
        downloadTemplate={downloadCouponImportTemplate}
        parseFile={parseCouponImportFile}
        uploadRows={(rows, opts) => uploadCouponImportRows(rows, { api, ...opts })}
      />

      {canDelete && selected.length > 0 && (
        <button
          type="button"
          onClick={handleBulkDelete}
          disabled={deleting || loading}
          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 disabled:opacity-50 dark:border-red-800 dark:text-red-400"
        >
          Delete selected ({selected.length})
        </button>
      )}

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
                  {canDelete && (
                    <th scope="col" className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${loadedIds.length} loaded coupons`}
                        checked={allLoadedSelected}
                        onChange={(event) => toggleAll(event.target.checked)}
                        disabled={deleting || loadedIds.length === 0}
                      />
                    </th>
                  )}
                  <ListSerialHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Code</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Type</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Value</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Usage</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Expires</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c, i) => (
                  <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                    {canDelete && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${c.code}`}
                          checked={selected.includes(c.id)}
                          disabled={deleting || isMaxed(c.id)}
                          onChange={(event) => toggleOne(c.id, event.target.checked)}
                        />
                      </td>
                    )}
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3 font-mono font-bold text-brand">{c.code}</td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300 capitalize">{c.type}</td>
                    <td className="px-4 py-3 text-zinc-900 dark:text-zinc-100 font-medium">
                      {c.type === "percentage" ? `${c.value}%` : `TZS ${Number(c.value).toLocaleString()}`}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {c.usage_count} / {c.usage_limit ?? "∞"}
                    </td>
                    <td className="px-4 py-3 text-zinc-400 text-xs">
                      {c.expires_at ? new Date(c.expires_at).toLocaleDateString() : "Never"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${c.is_active ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-500/15 text-zinc-400"}`}>
                        {c.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/marketing/coupons/edit/${c.id}`}
                        onDelete={deleting ? undefined : () => handleDelete(c.id)}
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
              itemCount={coupons.length}
              total={total}
              empty={coupons.length === 0}
            />
          </>
        )}
        {!loading && coupons.length === 0 && (
          <div className="text-center py-12">
            <TicketIcon className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
            <p className="text-zinc-500">No coupons yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CouponsPage;
