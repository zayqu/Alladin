import React from "react";
import api from "@/api/http";
import { asList } from "@/utils/apiList.js";

const FIELD =
  "w-full px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 text-sm focus:outline-none focus:border-brand transition-colors";

const lbl = "block text-sm font-medium text-zinc-600 dark:text-zinc-300 mb-1.5";

/**
 * Scoped category/product pickers backed by searchable admin catalogue APIs.
 */
export default function DiscountCatalogueSelectors({
  appliesTo,
  categoryId,
  onCategoryIdChange,
  productId,
  onProductIdChange,
}) {
  const [categoryQuery, setCategoryQuery] = React.useState("");
  const [debouncedCategoryQuery, setDebouncedCategoryQuery] = React.useState("");
  const [categories, setCategories] = React.useState([]);
  const [loadingCategories, setLoadingCategories] = React.useState(false);

  const [productQuery, setProductQuery] = React.useState("");
  const [debouncedProductQuery, setDebouncedProductQuery] = React.useState("");
  const [products, setProducts] = React.useState([]);
  const [loadingProducts, setLoadingProducts] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState(null);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebouncedCategoryQuery(categoryQuery), 380);
    return () => window.clearTimeout(t);
  }, [categoryQuery]);

  React.useEffect(() => {
    const t = window.setTimeout(() => setDebouncedProductQuery(productQuery), 380);
    return () => window.clearTimeout(t);
  }, [productQuery]);

  React.useEffect(() => {
    if (appliesTo !== "category") {
      setCategories([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingCategories(true);
      try {
        const params = { per_page: 100 };
        const q = debouncedCategoryQuery.trim();
        if (q) params.search = q;
        const { data } = await api.get("/api/v1/admin/getCategories", { params });
        if (!cancelled) setCategories(asList(data.categories));
      } finally {
        if (!cancelled) setLoadingCategories(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appliesTo, debouncedCategoryQuery]);

  React.useEffect(() => {
    if (appliesTo !== "product") {
      setProducts([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingProducts(true);
      try {
        const params = { per_page: 80 };
        const q = debouncedProductQuery.trim();
        if (q) params.search = q;
        const { data } = await api.get("/api/v1/admin/getProducts", { params });
        if (!cancelled) setProducts(asList(data.products));
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appliesTo, debouncedProductQuery]);

  React.useEffect(() => {
    if (appliesTo !== "product" || !productId) {
      setSelectedProduct(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/api/v1/admin/getProduct/${productId}`);
        if (cancelled) return;
        const p = data.product;
        if (p) setSelectedProduct({ id: p.id, name: p.name });
        else setSelectedProduct(null);
      } catch {
        if (!cancelled) setSelectedProduct(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appliesTo, productId]);

  const productOptions = React.useMemo(() => {
    const pid = Number(productId);
    const list = [...products];
    if (selectedProduct && pid === Number(selectedProduct.id) && !list.some((row) => Number(row.id) === pid)) {
      list.unshift(selectedProduct);
    }
    return list;
  }, [products, productId, selectedProduct]);

  if (appliesTo === "category") {
    return (
      <div className="space-y-2 md:col-span-2">
        <label className={lbl}>Category</label>
        <input
          className={FIELD}
          value={categoryQuery}
          onChange={(e) => setCategoryQuery(e.target.value)}
          placeholder="Search by name or slug…"
        />
        <p className="text-[11px] text-zinc-500">
          {loadingCategories ? "Loading…" : `${categories.length} match${categories.length === 1 ? "" : "es"}`}
        </p>
        <select className={FIELD} value={categoryId} onChange={(e) => onCategoryIdChange(e.target.value)} required>
          <option value="">Select…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.parent_name ? ` — under ${c.parent_name}` : ""}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (appliesTo === "product") {
    return (
      <div className="space-y-2 md:col-span-2">
        <label className={lbl}>Product</label>
        <input
          className={FIELD}
          value={productQuery}
          onChange={(e) => setProductQuery(e.target.value)}
          placeholder="Search by name…"
        />
        <p className="text-[11px] text-zinc-500">
          {loadingProducts ? "Loading…" : `${productOptions.length} row${productOptions.length === 1 ? "" : "s"}`}
        </p>
        <select className={FIELD} value={productId} onChange={(e) => onProductIdChange(e.target.value)} required>
          <option value="">Select…</option>
          {productOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name ?? `Product ${p.id}`}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return null;
}
