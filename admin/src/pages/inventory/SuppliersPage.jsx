import React from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";
import {
  downloadSupplierImportTemplate,
  parseSupplierImportFile,
  uploadSupplierImportRows,
} from "@/utils/supplierImport.js";

const SUBMENU = "inv-suppliers";

export default function SuppliersPage() {
  const [search, setSearch] = React.useState("");
  const [importOpen, setImportOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getSuppliers", {
        params: { search: search.trim() || undefined, page, per_page: 30 },
      });
      return paginatedPayload(data.suppliers);
    },
    [search]
  );

  const { items: suppliers, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search],
    debounceMs: search ? 300 : 0,
  });

  const { selected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId } =
    useBulkSelection(suppliers);

  const deleteSupplier = async (id) => {
    const ok = await confirm({
      title: "Delete this supplier?",
      message: "Purchase history may still reference this supplier.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteSupplier/${id}`);
      toast.success("Supplier removed");
      removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete supplier"));
    }
  };

  const handleBulkDelete = async () => {
    const label = `${selected.length} ${selected.length === 1 ? "supplier" : "suppliers"}`;
    const confirmed = await confirm({
      title: `Delete ${label}?`,
      message: "Purchase history may still reference these suppliers.",
      confirmLabel: `Delete ${label}`,
    });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/admin/deleteSuppliersBatch", { supplier_ids: selected });
      const unavailable = data.unavailable_count ? ` ${data.unavailable_count} already unavailable.` : "";
      toast.success(`${data.deleted_count} deleted.${unavailable}`);
      clear();
      refresh();
    } catch {
      toast.error("Could not delete the selected suppliers. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Suppliers</h1>
          <p className="admin-page-subtitle">Manage your product suppliers and vendors</p>
        </div>
        <div className="flex items-center gap-2">
          <PermissionActionButton
            submenu={SUBMENU}
            action="add"
            onClick={() => setImportOpen(true)}
            className="admin-btn-outline"
          >
            <ArrowUpTrayIcon className="w-4 h-4" />
            Import Excel
          </PermissionActionButton>
          <AddSubmenuButton submenu={SUBMENU} to="/inventory/suppliers/add" label="Add supplier" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import suppliers from Excel"
        description="Download the template, fill in your suppliers, then upload. Existing codes or company names will be updated."
        entityLabel="supplier"
        downloadTemplate={downloadSupplierImportTemplate}
        parseFile={parseSupplierImportFile}
        uploadRows={(rows, opts) => uploadSupplierImportRows(rows, { api, ...opts })}
      />

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(ev) => setSearch(ev.target.value)}
          type="text"
          disabled={deleting}
          placeholder="Search suppliers…"
          className="admin-input w-64"
        />
        {canDelete && selected.length > 0 && (
          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={deleting || loading}
            className="admin-btn-danger"
          >
            Delete selected ({selected.length})
          </button>
        )}
      </div>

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
                  {canDelete && (
                    <th scope="col" className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${loadedIds.length} loaded suppliers`}
                        checked={allLoadedSelected}
                        onChange={(event) => toggleAll(event.target.checked)}
                        disabled={deleting || loadedIds.length === 0}
                      />
                    </th>
                  )}
                  <ListSerialHeader />
                  <th>Supplier</th>
                  <th>Contact</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s, i) => (
                  <tr
                    key={s.id}
                    className=""
                  >
                    {canDelete && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${s.company_name}`}
                          checked={selected.includes(s.id)}
                          disabled={deleting || isMaxed(s.id)}
                          onChange={(event) => toggleOne(s.id, event.target.checked)}
                        />
                      </td>
                    )}
                    <ListSerialCell index={i} />
                    <td>
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{s.company_name}</p>
                      <p className="text-xs text-zinc-500">{s.contact_name ?? "—"}</p>
                    </td>
                    <td className="text-zinc-600 dark:text-zinc-300">
                      <span className="block text-xs">{s.email ?? "—"}</span>
                      <span className="block">{s.phone ?? "—"}</span>
                    </td>
                    <td className="text-zinc-500 font-mono text-xs">{s.code ?? "—"}</td>
                    <td>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          s.is_active
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400"
                        }`}
                      >
                        {s.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/inventory/suppliers/edit/${s.id}`}
                        onDelete={deleting ? undefined : () => void deleteSupplier(s.id)}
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
              itemCount={suppliers.length}
              total={total}
              empty={suppliers.length === 0}
            />
          </>
        )}
        {!loading && suppliers.length === 0 && (
          <p className="admin-empty">
            No suppliers yet.
          </p>
        )}
      </div>
    </div>
  );
}
