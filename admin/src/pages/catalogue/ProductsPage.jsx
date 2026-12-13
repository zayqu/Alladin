import React from "react";
import { ArrowUpTrayIcon, ArchiveBoxIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import { confirm } from "@/hooks/confirm.js";
import { useFormatMoney } from "@/hooks/formatMoney.js";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, {
  ListImageCell,
  ListImageHeader,
  ListSerialCell,
  ListSerialHeader,
} from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import toast from "react-hot-toast";
import ProductImportModal from "@/components/ProductImportModal.jsx";
import { AddSubmenuButton, PermissionActionButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";
import { usePermissionStore } from "@/stores/permissionStore.js";

const SUBMENU = "cat-products";
const MAX_DELETE_SELECTION = 500;

const ProductsPage = () => {
  const { formatProductPrice } = useFormatMoney();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [importOpen, setImportOpen] = React.useState(false);
  const [selected, setSelected] = React.useState([]);
  const [deleting, setDeleting] = React.useState(false);
  const canDelete = usePermissionStore((state) => state.can(SUBMENU, "delete"));

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getProducts", {
        params: { search: search || undefined, status: status || undefined, page },
      });
      return paginatedPayload(data.products);
    },
    [search, status]
  );

  const { items: products, loading, loadingMore, hasMore, refresh, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search, status],
    debounceMs: search ? 400 : 0,
  });

  const loadedIds = products.slice(0, MAX_DELETE_SELECTION).map((product) => product.id);
  const allLoadedSelected = loadedIds.length > 0 && loadedIds.every((id) => selected.includes(id));

  const handleBulkDelete = async () => {
    setDeleting(true);
    try {
      const label = `${selected.length} ${selected.length === 1 ? "product" : "products"}`;
      const confirmed = await confirm({
        title: `Delete ${label}?`,
        message: "These products will be removed from the catalog. Existing orders are kept.",
        confirmLabel: `Delete ${label}`,
      });
      if (!confirmed) return;

      const { data } = await api.post("/api/v1/admin/deleteProductsBatch", { product_ids: selected });
      const unavailable = data.unavailable_count ? ` ${data.unavailable_count} already unavailable.` : "";
      toast.success(`${data.deleted_count} deleted.${unavailable}`);
      setSelected([]);
      refresh();
    } catch {
      toast.error("Could not delete the selected products. Refresh the list before trying again.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm({
      title: "Delete this product?",
      message: "This action cannot be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
    });
    if (!ok) return;
    try {
      await api.delete(`/api/v1/admin/deleteProduct/${id}`);
      toast.success("Product deleted");
      setSelected((ids) => ids.filter((selectedId) => selectedId !== id));
      refresh();
    } catch {
      toast.error("Failed to delete product");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Products</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Manage your store products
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
          <AddSubmenuButton submenu={SUBMENU} to="/catalogue/products/add" label="Add Product" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setSelected([]);
          }}
          disabled={deleting}
          type="text"
          placeholder="Search by name..."
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 text-sm focus:outline-none focus:border-brand w-64"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setSelected([]);
          }}
          disabled={deleting}
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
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
      </div>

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
                        aria-label={`Select ${loadedIds.length} loaded products`}
                        checked={allLoadedSelected}
                        onChange={(event) => setSelected(event.target.checked ? loadedIds : [])}
                        disabled={deleting || loadedIds.length === 0}
                      />
                    </th>
                  )}
                  <ListSerialHeader />
                  <ListImageHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Product</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Category</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Price</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Stock</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, i) => (
                  <tr
                    key={p.id}
                    className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    {canDelete && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={selected.includes(p.id)}
                          disabled={deleting || (selected.length >= MAX_DELETE_SELECTION && !selected.includes(p.id))}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setSelected((ids) => checked ? [...ids, p.id] : ids.filter((id) => id !== p.id));
                          }}
                        />
                      </td>
                    )}
                    <ListSerialCell index={i} />
                    <ListImageCell src={p.primary_image} alt={p.name} />
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-zinc-900 dark:text-zinc-100">{p.name}</p>
                        <p className="text-xs text-zinc-400">{p.brand_name ?? "—"}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{p.category_name}</td>
                    <td className="px-4 py-3 text-brand font-semibold">
                      {formatProductPrice(p.price, p.currency_code)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={p.stock_quantity <= 5 ? "text-red-400 font-semibold" : "text-zinc-600 dark:text-zinc-300"}>
                        {p.stock_quantity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          p.status === "active"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-brand/15 text-brand"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <RowSubmenuActions
                        submenu={SUBMENU}
                        editTo={`/catalogue/products/edit/${p.id}`}
                        onDelete={deleting ? undefined : () => handleDelete(p.id)}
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
              itemCount={products.length}
              total={total}
              empty={products.length === 0}
            />
          </>
        )}

        {!loading && products.length === 0 && (
          <div className="text-center py-12">
            <ArchiveBoxIcon className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
            <p className="text-zinc-500">No products found</p>
          </div>
        )}
      </div>

      <ProductImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onComplete={refresh}
      />
    </div>
  );
};

export default ProductsPage;
