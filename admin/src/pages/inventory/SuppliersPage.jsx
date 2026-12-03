import React from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, { ListSerialCell, ListSerialHeader } from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import {
  downloadSupplierImportTemplate,
  parseSupplierImportFile,
  uploadSupplierImportRows,
} from "@/utils/supplierImport.js";

const SUBMENU = "inv-suppliers";

export default function SuppliersPage() {
  const [search, setSearch] = React.useState("");
  const [importOpen, setImportOpen] = React.useState(false);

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
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete supplier"));
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Suppliers</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage your product suppliers and vendors</p>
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

      <div className="flex gap-3">
        <input
          value={search}
          onChange={(ev) => setSearch(ev.target.value)}
          type="text"
          placeholder="Search suppliers…"
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:border-brand w-64"
        />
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
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Supplier</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Contact</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Code</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s, i) => (
                  <tr
                    key={s.id}
                    className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <ListSerialCell index={i} />
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{s.company_name}</p>
                      <p className="text-xs text-zinc-500">{s.contact_name ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                      <span className="block text-xs">{s.email ?? "—"}</span>
                      <span className="block">{s.phone ?? "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 font-mono text-xs">{s.code ?? "—"}</td>
                    <td className="px-4 py-3">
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
                    <td className="px-4 py-3">
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/inventory/suppliers/edit/${s.id}`}
                        onDelete={() => void deleteSupplier(s.id)}
                        editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors"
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
          <p className="text-sm text-zinc-500 border border-dashed border-zinc-700 rounded-xl p-8 text-center m-4">
            No suppliers yet.
          </p>
        )}
      </div>
    </div>
  );
}
