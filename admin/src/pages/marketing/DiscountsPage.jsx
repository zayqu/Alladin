import React from "react";
import { ArrowUpTrayIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";
import {
  downloadMarketingDiscountImportTemplate,
  parseMarketingDiscountImportFile,
  uploadMarketingDiscountImportRows,
} from "@/utils/marketingDiscountImport.js";

const SUBMENU = "mkt-discounts";

export default function DiscountsPage() {
  const [importOpen, setImportOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getMarketingDiscounts", { params: { page, per_page: 30 } });
    return paginatedPayload(data.discounts);
  }, []);

  const { items: rows, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const { selected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId } =
    useBulkSelection(rows);

  const deleteDiscount = async (id) => {
    const ok = await confirm({
      title: "Delete this discount?",
      message: "This removes the catalogue rule.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteMarketingDiscount/${id}`);
      toast.success("Discount deleted");
      removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete discount"));
    }
  };

  const handleBulkDelete = async () => {
    const label = `${selected.length} ${selected.length === 1 ? "discount" : "discounts"}`;
    const confirmed = await confirm({
      title: `Delete ${label}?`,
      message: "This removes the selected catalogue rules.",
      confirmLabel: `Delete ${label}`,
    });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/admin/deleteMarketingDiscountsBatch", { discount_ids: selected });
      const unavailable = data.unavailable_count ? ` ${data.unavailable_count} already unavailable.` : "";
      toast.success(`${data.deleted_count} deleted.${unavailable}`);
      clear();
      refresh();
    } catch {
      toast.error("Could not delete the selected discounts. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  const valueLabel = (d) =>
    d.type === "percentage" ? `${d.value}%` : `${Number(d.value || 0).toLocaleString()} TZS`;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Discounts</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Manage marketing discount rules (stackable catalogue rules)
          </p>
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
          <AddSubmenuButton submenu={SUBMENU} to="/marketing/discounts/add" label="Add discount" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import marketing discounts from Excel"
        description="Download the template, define discount rules, then upload. Existing slugs will be updated."
        entityLabel="discount"
        downloadTemplate={downloadMarketingDiscountImportTemplate}
        parseFile={parseMarketingDiscountImportFile}
        uploadRows={(rows, opts) => uploadMarketingDiscountImportRows(rows, { api, ...opts })}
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
          <div className="flex items-center justify-center h-40">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {canDelete && rows.length > 0 && (
              <label className="flex items-center gap-2 px-5 pt-4 text-xs text-zinc-500">
                <input
                  type="checkbox"
                  aria-label={`Select ${loadedIds.length} loaded discounts`}
                  checked={allLoadedSelected}
                  onChange={(event) => toggleAll(event.target.checked)}
                  disabled={deleting || loadedIds.length === 0}
                />
                Select all loaded
              </label>
            )}
            <div className="space-y-3 p-4">
              {rows.map((d, i) => (
                <div
                  key={d.id}
                  className="relative bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-colors"
                >
                  <span className="absolute top-3 left-3 z-10 w-6 h-6 rounded-full bg-zinc-900/70 text-white text-xs flex items-center justify-center tabular-nums">
                    {i + 1}
                  </span>
                  <div className="flex items-start justify-between gap-4 pl-6">
                    <div className="flex items-start gap-4 flex-1">
                      {canDelete && (
                        <input
                          type="checkbox"
                          aria-label={`Select ${d.name}`}
                          checked={selected.includes(d.id)}
                          disabled={deleting || isMaxed(d.id)}
                          onChange={(event) => toggleOne(d.id, event.target.checked)}
                          className="mt-1.5 shrink-0"
                        />
                      )}
                      <div className="w-10 h-10 rounded-lg bg-brand/15 border border-brand/20 flex items-center justify-center shrink-0">
                        <ReceiptPercentIcon className="w-5 h-5 text-brand" aria-hidden />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{d.name}</h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                              d.is_active
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-zinc-100 dark:bg-zinc-600/40 text-zinc-500 dark:text-zinc-400"
                            }`}
                          >
                            {d.is_active ? "active" : "inactive"}
                          </span>
                          <span className="text-xs uppercase tracking-wide text-zinc-500">{d.applies_to}</span>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-xs text-zinc-500 flex-wrap">
                          <span>{d.type === "percentage" ? "Percentage" : "Fixed amount"}</span>
                          <span className="text-brand font-medium">{valueLabel(d)}</span>
                          {d.minimum_order_tzs ? (
                            <span>Min order {Number(d.minimum_order_tzs).toLocaleString()} TZS</span>
                          ) : null}
                          <span className="text-zinc-600 dark:text-zinc-400">
                            {d.starts_at || d.ends_at
                              ? `${d.starts_at ? String(d.starts_at).slice(0, 10) : "?"}${
                                  d.ends_at ? " → " + String(d.ends_at).slice(0, 10) : ""
                                }`
                              : "No schedule"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <RowSubmenuActions
                      submenu={SUBMENU}
                      editTo={`/marketing/discounts/edit/${d.id}`}
                      onDelete={deleting ? undefined : () => void deleteDiscount(d.id)}
                      editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors"
                    />
                  </div>
                </div>
              ))}
            </div>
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
          <div className="text-center py-16">
            <ReceiptPercentIcon className="w-12 h-12 text-zinc-600 mx-auto mb-3" aria-hidden />
            <p className="text-zinc-500">No discounts yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
