import React from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import { useBulkSelection } from "@/hooks/useBulkSelection.js";
import InfiniteScrollFooter, {
  ListImageCell,
  ListImageHeader,
  ListSerialCell,
  ListSerialHeader,
} from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";
import {
  downloadCategoryImportTemplate,
  parseCategoryImportFile,
  uploadCategoryImportRows,
} from "@/utils/categoryImport.js";

const SUBMENU = "cat-categories";

const CategoriesPage = () => {
  const [search, setSearch] = React.useState("");
  const [importOpen, setImportOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getCategories", {
        params: { search: search || undefined, page, per_page: 30 },
      });
      return paginatedPayload(data.categories);
    },
    [search]
  );

  const { items: categories, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search],
    debounceMs: search ? 350 : 0,
  });

  const { selected, loadedIds, allLoadedSelected, toggleAll, toggleOne, isMaxed, clear, removeId } =
    useBulkSelection(categories);

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this category?",
      message: "A category that still has products or sub-categories is kept.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCategory/${id}`);
      toast.success("Category deleted");
      removeId(id);
      refresh();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not delete the category"));
    }
  };

  const handleBulkDelete = async () => {
    const label = `${selected.length} ${selected.length === 1 ? "category" : "categories"}`;
    const confirmed = await confirm({
      title: `Delete ${label}?`,
      message: "Only empty categories are deleted. Any that still have products or sub-categories are kept.",
      confirmLabel: `Delete ${label}`,
    });
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data } = await api.post("/api/v1/admin/deleteCategoriesBatch", { category_ids: selected });
      const skipped = data.unavailable_count ? ` ${data.unavailable_count} kept, because they still have products or sub-categories.` : "";
      toast.success(`${data.deleted_count} deleted.${skipped}`);
      clear();
      refresh();
    } catch {
      toast.error("Could not delete the selected categories. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Categories</h1>
          <p className="admin-page-subtitle">Manage product categories</p>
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
          <AddSubmenuButton submenu={SUBMENU} to="/catalogue/categories/add" label="Add Category" />
        </div>
      </div>

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
        title="Import categories from Excel"
        description="Download the template, fill in your categories, then upload. Use image_url for cover photos (WebP supported). Import categories before products."
        entityLabel="category"
        downloadTemplate={downloadCategoryImportTemplate}
        parseFile={parseCategoryImportFile}
        uploadRows={(rows, opts) => uploadCategoryImportRows(rows, { api, ...opts })}
      />

      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search categories..."
          disabled={deleting}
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
                        aria-label={`Select ${loadedIds.length} loaded categories`}
                        checked={allLoadedSelected}
                        onChange={(event) => toggleAll(event.target.checked)}
                        disabled={deleting || loadedIds.length === 0}
                      />
                    </th>
                  )}
                  <ListSerialHeader />
                  <ListImageHeader />
                  <th>Name</th>
                  <th>Parent</th>
                  <th>Slug</th>
                  <th>Sort</th>
                  <th>Active</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c, i) => (
                  <tr
                    key={c.id}
                    className=""
                  >
                    {canDelete && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${c.name}`}
                          checked={selected.includes(c.id)}
                          disabled={deleting || isMaxed(c.id)}
                          onChange={(event) => toggleOne(c.id, event.target.checked)}
                        />
                      </td>
                    )}
                    <ListSerialCell index={i} />
                    <ListImageCell src={c.image_url ?? c.image} alt={c.name} />
                    <td className="font-medium text-zinc-900 dark:text-zinc-100">
                      {c.parent_id && <span className="text-zinc-400 mr-1">—</span>}
                      {c.name}
                    </td>
                    <td className="text-zinc-500">{c.parent_name ?? "—"}</td>
                    <td className="text-zinc-400 font-mono text-xs">{c.slug}</td>
                    <td className="text-zinc-500">{c.sort_order}</td>
                    <td>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          c.is_active ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-500/15 text-zinc-400"
                        }`}
                      >
                        {c.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/catalogue/categories/edit/${c.id}`}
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
              itemCount={categories.length}
              total={total}
              empty={categories.length === 0}
            />
          </>
        )}
        {!loading && categories.length === 0 && (
          <div className="text-center py-10 text-zinc-400">No categories found</div>
        )}
      </div>
    </div>
  );
};

export default CategoriesPage;
