import React from "react";
import api from "@/api/http";
import { useInfiniteList } from "@/hooks/useInfiniteList.js";
import InfiniteScrollFooter, {
  ListImageCell,
  ListImageHeader,
  ListSerialCell,
  ListSerialHeader,
} from "@/components/InfiniteScrollFooter.jsx";
import { paginatedPayload } from "@/utils/infiniteApi.js";
import { AddSubmenuButton, RowSubmenuActions } from "@/components/SubmenuActions.jsx";

const SUBMENU = "inv-stock";

const StockPage = () => {
  const [stats, setStats] = React.useState(null);
  const [search, setSearch] = React.useState("");
  const [stockBand, setStockBand] = React.useState("");

  const fetchDashboard = React.useCallback(async () => {
    try {
      const { data } = await api.get("/api/v1/admin/getDashboardStats");
      setStats(data.stats ?? null);
    } catch {
      setStats(null);
    }
  }, []);

  const fetchPage = React.useCallback(
    async (page) => {
      const { data } = await api.get("/api/v1/admin/getProducts", {
        params: {
          page,
          per_page: 40,
          search: search.trim() || undefined,
          stock_band: stockBand || undefined,
        },
      });
      return paginatedPayload(data.products);
    },
    [search, stockBand]
  );

  const { items: products, loading, loadingMore, hasMore, sentinelRef, total } = useInfiniteList({
    fetchPage,
    deps: [search, stockBand],
    debounceMs: search ? 350 : 0,
  });

  React.useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const stockLabel = (qty) => {
    const q = Number(qty) || 0;
    if (q === 0) return "Out of Stock";
    if (q <= 5) return "Low Stock";
    return "In Stock";
  };

  const stockBadgeClass = (qty) => {
    const q = Number(qty) || 0;
    if (q === 0) return "bg-red-500/15 text-red-400";
    if (q <= 5) return "bg-brand/15 text-brand";
    return "bg-emerald-500/15 text-emerald-400";
  };

  const statCards = [
    { label: "Total products", value: stats?.total_products ?? "—", color: "text-zinc-900 dark:text-zinc-100" },
    { label: "In stock (>5)", value: stats?.in_stock_ok_products ?? "—", color: "text-emerald-400" },
    { label: "Low stock (1–5)", value: stats?.low_stock_products ?? "—", color: "text-brand" },
    { label: "Out of stock", value: stats?.out_of_stock_products ?? "—", color: "text-red-400" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Stock levels</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Shows store stock per product (`products.stock_quantity`). Split warehouse quantities from{" "}
            <span className="text-zinc-300">Inventory → Adjust stock</span>.
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/inventory/stock/add" label="Warehouse stock" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
            <p className="text-xs text-zinc-500 mb-1">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          type="text"
          placeholder="Search products..."
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand w-64"
        />
        <select
          value={stockBand}
          onChange={(e) => setStockBand(e.target.value)}
          className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 text-sm focus:outline-none focus:border-brand"
        >
          <option value="">All quantities</option>
          <option value="ok">In stock (&gt;5)</option>
          <option value="low">Low stock (1–5)</option>
          <option value="out">Out of stock</option>
        </select>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50">
                  <ListSerialHeader />
                  <ListImageHeader />
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Product</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Category</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Warehouse</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Qty</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Reserved</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Available</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Status</th>
                  <th className="text-left px-4 py-3 text-zinc-500 dark:text-zinc-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, i) => {
                  const qty = Number(p.stock_quantity) || 0;
                  return (
                    <tr
                      key={p.id}
                      className="border-b border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <ListSerialCell index={i} />
                      <ListImageCell src={p.primary_image} alt={p.name} />
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{p.name}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{p.category_name ?? "—"}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">Default</td>
                      <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100">{qty}</td>
                      <td className="px-4 py-3 text-zinc-500">—</td>
                      <td className={`px-4 py-3 font-semibold ${qty === 0 ? "text-red-400" : qty <= 5 ? "text-brand" : "text-emerald-400"}`}>
                        {qty}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${stockBadgeClass(qty)}`}>
                          {stockLabel(qty)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <RowSubmenuActions
                          submenu={SUBMENU}
                          editTo={`/inventory/stock/edit/${p.id}`}
                          editClassName="p-1.5 rounded-lg hover:bg-brand/15 text-zinc-500 dark:text-zinc-400 hover:text-brand transition-colors inline-block"
                        />
                      </td>
                    </tr>
                  );
                })}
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
      </div>
    </div>
  );
};

export default StockPage;
