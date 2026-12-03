import React from "react";
import { ArrowUpTrayIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import toast from "react-hot-toast";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, {
  ListImageCell,
  ListImageHeader,
  ListSerialCell,
  ListSerialHeader,
} from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import BulkImportModal from "@/components/BulkImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import {
  downloadCategoryImportTemplate,
  parseCategoryImportFile,
  uploadCategoryImportRows,
} from "@/utils/categoryImport.js";

const SUBMENU = "cat-categories";

const CategoriesPage = () => {
  const [search, setSearch] = React.useState("");
  const [importOpen, setImportOpen] = React.useState(false);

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

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this category?",
      message: "Products using this category may need to be reassigned first.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteCategory/${id}`);
      toast.success("Category deleted");
      refresh();
    } catch {
      toast.error("Failed to delete category");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Categories</h1>
          <p className="text-sm text-zinc-500 mt-1">Manage product categories</p>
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

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search categories..."
        className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 text-sm focus:outline-none focus:border-brand w-64"
      />

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <ListImageHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Name</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Slug</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Sort</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Active</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c, i) => (
                  <tr
                    key={c.id}
                    className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                  >
                    <ListSerialCell index={i} />
                    <ListImageCell src={c.image_url ?? c.image} alt={c.name} />
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{c.name}</td>
                    <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{c.slug}</td>
                    <td className="px-4 py-3 text-zinc-500">{c.sort_order}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          c.is_active ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-500/15 text-zinc-400"
                        }`}
                      >
                        {c.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/catalogue/categories/edit/${c.id}`}
                        onDelete={() => handleDelete(c.id)}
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
