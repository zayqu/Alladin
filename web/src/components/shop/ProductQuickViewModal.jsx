import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { XMarkIcon, ShoppingCartIcon } from "@heroicons/react/24/outline";
import ProductImageGallery from "@/components/shop/ProductImageGallery.jsx";
import { useCartStore } from "@/stores/cartStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { ProductPrice } from "@/components/shop/ProductPrice.jsx";
import { isOutOfStock } from "@shared/productStock.js";

export default function ProductQuickViewModal({ product, open, onClose }) {
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const ensureItem = useCartStore((s) => s.ensureItem);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const [adding, setAdding] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open || !product) return null;

  const outOfStock = isOutOfStock(product);
  const productPath = `/products/${product.slug ?? product.id}`;

  const handleAdd = async (buyNow) => {
    if (outOfStock) return;
    setAdding(true);
    const ready = await (buyNow ? ensureItem : addItem)(product.id, 1, selectedCurrencyId);
    setAdding(false);
    if (buyNow && ready) {
      onClose();
      navigate("/checkout");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Quick view">
      <button type="button" className="absolute inset-0 bg-black/50" aria-label="Close" onClick={onClose} />
      <div
        className="relative w-full sm:max-w-lg max-h-[90vh] overflow-y-auto border shadow-xl"
        style={{ background: "var(--bg-elevated)", borderColor: "var(--border)", borderRadius: "var(--radius-md)" }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 p-2 rounded-full z-10 hover:bg-black/5 dark:hover:bg-white/10"
          aria-label="Close quick view"
        >
          <XMarkIcon className="w-5 h-5" style={{ color: "var(--text-secondary)" }} />
        </button>

        <ProductImageGallery
          images={product.images?.length ? product.images : product.primary_image ? [{ url: product.primary_image }] : []}
          alt={product.name}
          className="[&>div:first-child]:rounded-none [&>div:first-child]:border-0"
        />

        <div className="p-5 space-y-3">
          {(product.category_name || product.brand_name) && (
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
              {product.category_name || product.brand_name}
            </p>
          )}
          <h2 className="text-lg font-bold leading-snug pr-8" style={{ color: "var(--text-primary)" }}>
            {product.name}
          </h2>
          <p className="text-2xl font-bold" style={{ color: "var(--brand-primary)" }}>
            <ProductPrice product={product} />
          </p>
          <p className="text-xs font-semibold" style={{ color: outOfStock ? "#dc2626" : "#16a34a" }}>
            {outOfStock ? "Out of stock" : "In stock"}
          </p>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleAdd(false)}
              disabled={adding || outOfStock}
              className="btn-primary flex-1 py-2.5 text-sm disabled:opacity-50"
            >
              <ShoppingCartIcon className="w-4 h-4" />
              {adding ? "Adding…" : "Add to cart"}
            </button>
            <button
              type="button"
              onClick={() => void handleAdd(true)}
              disabled={adding || outOfStock}
              className="btn-primary flex-1 py-2.5 text-sm disabled:opacity-50"
              style={{ background: "var(--brand-secondary)", color: "var(--text-on-brand)" }}
            >
              Buy now
            </button>
          </div>

          <Link
            to={productPath}
            onClick={onClose}
            className="block text-center text-sm font-semibold pt-1"
            style={{ color: "var(--accent)" }}
          >
            View full details →
          </Link>
        </div>
      </div>
    </div>
  );
}
