import React from "react";
import {
  ArrowUpTrayIcon,
  PhotoIcon,
  PauseCircleIcon,
  PlayCircleIcon,
} from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import InfiniteScrollFooter from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import PermissionGate from "@/components/PermissionGate.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";
import {
  downloadBannerImportTemplate,
  parseBannerImportFile,
  uploadBannerImportRows,
} from "@/utils/bannerImport.js";

const SUBMENU = "mkt-banners";

export default function BannersPage() {
  const [importOpen, setImportOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(async (page) => {
    const { data } = await api.get("/api/v1/admin/getBanners", { params: { page, per_page: 30 } });
    return paginatedPayload(data.banners);
  }, []);

  const { items: rows, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [],
  });

  const { selected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId } =
    useBulkSelection(rows);

  const toggle = async (b) => {
    try {
      await api.put(`/api/v1/admin/updateBanner/${b.id}`, { is_active: !b.is_active });
      toast.success(b.is_active ? "Banner disabled" : "Banner enabled");
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not update banner"));
    }
  };

  const deleteBanner = async (id) => {
    const ok = await confirm({
      title: "Delete this banner?",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteBanner/${id}`);
      toast.success("Banner deleted");
      removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete banner"));
    }
  };

  const handleBulkDelete = async () => {
    const label = `${selected.length} ${selected.length === 1 ? "banner" : "banners"}`;
    const confirmed = await confirm({ title: `Delete ${label}?`, confirmLabel: `Delete ${label}` });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/admin/deleteBannersBatch", { banner_ids: selected });
      const unavailable = data.unavailable_count ? ` ${data.unavailable_count} already unavailable.` : "";
      toast.success(`${data.deleted_count} deleted.${unavailable}`);
      clear();
      refresh();
    } catch {
      toast.error("Could not delete the selected banners. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Banners</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Hero and placement banners ({`image_url`} strings)</p>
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
          <AddSubmenuButton submenu={SUBMENU} to="/marketing/banners/add" label="Add banner" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import banners from Excel"
        description="Download the template, add banner rows with image_url and placement, then upload. Remote images are downloaded automatically."
        entityLabel="banner"
        downloadTemplate={downloadBannerImportTemplate}
        parseFile={parseBannerImportFile}
        uploadRows={(rows, opts) => uploadBannerImportRows(rows, { api, ...opts })}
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
                  aria-label={`Select ${loadedIds.length} loaded banners`}
                  checked={allLoadedSelected}
                  onChange={(event) => toggleAll(event.target.checked)}
                  disabled={deleting || loadedIds.length === 0}
                />
                Select all loaded
              </label>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 p-5">
              {rows.map((b, i) => (
                <div
                  key={b.id}
                  className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700 transition-colors"
                >
                  <div className="h-36 relative bg-zinc-800 overflow-hidden flex items-center justify-center">
                    {b.image_url ? (
                      <img
                        src={resolveMediaUrl(b.image_url)}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover opacity-70"
                        onError={(ev) => {
                          ev.target.style.display = "none";
                        }}
                      />
                    ) : null}
                    <div className="relative z-[1] text-center px-4">
                      <p className="text-white font-bold text-lg drop-shadow">{b.title}</p>
                      {b.subtitle ? <p className="text-white/80 text-sm mt-1 drop-shadow">{b.subtitle}</p> : null}
                    </div>
                    {canDelete ? (
                      <input
                        type="checkbox"
                        aria-label={`Select ${b.title}`}
                        checked={selected.includes(b.id)}
                        disabled={deleting || isMaxed(b.id)}
                        onChange={(event) => toggleOne(b.id, event.target.checked)}
                        className="absolute top-3 left-3 z-10"
                      />
                    ) : (
                      <span className="absolute top-3 left-3 z-10 w-6 h-6 rounded-full bg-zinc-900/70 text-white text-xs flex items-center justify-center tabular-nums">
                        {i + 1}
                      </span>
                    )}
                    <div className="absolute top-3 right-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium backdrop-blur-sm ${
                          b.is_active ? "bg-emerald-500/30 text-white" : "bg-zinc-900/70 text-zinc-300"
                        }`}
                      >
                        {b.is_active ? "active" : "inactive"}
                      </span>
                    </div>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm truncate">{b.title}</h3>
                        <p className="text-xs text-zinc-500 mt-0.5">{b.placement ?? "home_hero"}</p>
                        <p className="text-xs text-zinc-600 mt-2 line-clamp-2 break-all font-mono">{b.image_url}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <PermissionGate submenu={SUBMENU} action="edit">
                          <button
                            type="button"
                            title={b.is_active ? "Deactivate" : "Activate"}
                            onClick={() => void toggle(b)}
                            className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-zinc-200 transition-colors"
                          >
                            {b.is_active ? (
                              <PauseCircleIcon className="w-4 h-4" aria-hidden />
                            ) : (
                              <PlayCircleIcon className="w-4 h-4" aria-hidden />
                            )}
                          </button>
                        </PermissionGate>
                        <RowSubmenuActions
                          submenu={SUBMENU}
                          editTo={`/marketing/banners/edit/${b.id}`}
                          onDelete={deleting ? undefined : () => void deleteBanner(b.id)}
                          editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-zinc-500">
                      <span>
                        {b.starts_at || b.ends_at
                          ? `${b.starts_at ? String(b.starts_at).slice(0, 10) : "?"}${
                              b.ends_at ? " – " + String(b.ends_at).slice(0, 10) : ""
                            }`
                          : "No schedule"}
                      </span>
                      <span className="ml-auto">Order {b.sort_order ?? 0}</span>
                    </div>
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
            <PhotoIcon className="w-12 h-12 text-zinc-600 mx-auto mb-3" aria-hidden />
            <p className="text-zinc-500">No banners yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
