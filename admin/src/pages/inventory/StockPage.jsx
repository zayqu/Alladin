import React from "react";
import FilterChips from "@/components/FilterChips.jsx";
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

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "ok", label: "In stock (>5)" },
  { value: "low", label: "Low stock (1–5)" },
  { value: "out", label: "Out of stock" },
];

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
    { label: "In stock (>5)", value: stats?.in_stock_ok_products ?? "—", color: "text-zinc-900 dark:text-zinc-100" },
    { label: "Low stock (1–5)", value: stats?.low_stock_products ?? "—", color: "text-zinc-900 dark:text-zinc-100" },
    { label: "Out of stock", value: stats?.out_of_stock_products ?? "—", color: "text-zinc-900 dark:text-zinc-100" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
        <div>
          <h1 className="admin-page-title">Stock levels</h1>
          <p className="admin-page-subtitle">
            How many of each product the shop can sell
          </p>
        </div>
        <AddSubmenuButton submenu={SUBMENU} to="/inventory/stock/add" label="Warehouse stock" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="admin-card p-4">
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
          className="admin-input w-64"
        />
        <FilterChips label="Status" options={STATUS_FILTERS} value={stockBand} onChange={setStockBand} />
      </div>

      <div className="admin-card overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="admin-spinner" />
          </div>
        ) : (
          <>
            <table className="admin-table">
              <thead>
                <tr>
                  <ListSerialHeader />
                  <ListImageHeader />
                  <th>Product</th>
                  <th>Category</th>
                  <th>Warehouse</th>
                  <th>Qty</th>
                  <th>Reserved</th>
                  <th>Available</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, i) => {
                  const qty = Number(p.stock_quantity) || 0;
                  return (
                    <tr
                      key={p.id}
                      className=""
                    >
                      <ListSerialCell index={i} />
                      <ListImageCell src={p.primary_image} alt={p.name} />
                      <td className="font-medium text-zinc-900 dark:text-zinc-100">{p.name}</td>
                      <td className="text-zinc-600 dark:text-zinc-300">{p.category_name ?? "—"}</td>
                      <td className="text-zinc-600 dark:text-zinc-300">Default</td>
                      <td className="font-semibold text-zinc-900 dark:text-zinc-100">{qty}</td>
                      <td className="text-zinc-500">—</td>
                      <td className={`px-4 py-3 font-semibold ${qty === 0 ? "text-red-400" : qty <= 5 ? "text-brand" : "text-emerald-400"}`}>
                        {qty}
                      </td>
                      <td>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${stockBadgeClass(qty)}`}>
                          {stockLabel(qty)}
                        </span>
                      </td>
                      <td>
                        <RowSubmenuActions
                          submenu={SUBMENU}
                          editTo={`/inventory/stock/edit/${p.id}`}
                          editClassName="admin-icon-btn"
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
