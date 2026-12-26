import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { EyeIcon, HeartIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolid } from "@heroicons/react/24/solid";
import api from "@/api/http.js";
import { useCartStore } from "@/stores/cartStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { useUserStore } from "@/stores/userStore.js";
import { useWishlistStore } from "@/stores/wishlistStore.js";
import { ProductPrice } from "@/components/shop/ProductPrice.jsx";
import { useToast } from "@/hooks/toast.js";
import { productColors } from "@shared/productColors.js";
import { canOrderMinimum, isOutOfStock, minimumOrderQuantity } from "@shared/productStock.js";
import ProductQuickViewModal from "@/components/shop/ProductQuickViewModal.jsx";
import ProductCardGallery from "@/components/shop/ProductCardGallery.jsx";

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const addItem = useCartStore((s) => s.addItem);
  const ensureItem = useCartStore((s) => s.ensureItem);
  const isAuthenticated = useUserStore((s) => !!s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const notifyWishlistToggle = useWishlistStore((s) => s.notifyToggle);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const [adding, setAdding] = React.useState(false);
  const [wishlistBusy, setWishlistBusy] = React.useState(false);
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);

  const outOfStock = !canOrderMinimum(product) || isOutOfStock(product);
  const minimum = minimumOrderQuantity(product);
  const colorCount = productColors(product.images).length;
  // The colour is chosen on the product page.
  const needsColor = colorCount > 0;
  const needsQuantity = minimum > 1;
  const productPath = `/products/${product.slug ?? product.id}`;
  const wishlisted = wishlistItems.some((i) => (i.product_id ?? i.id) === product.id);

  const handleAdd = async (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (outOfStock) return;
    if (needsColor) {
      navigate(productPath);
      return;
    }
    setAdding(true);
    await addItem(product.id, minimum, selectedCurrencyId);
    setAdding(false);
  };

  const handleBuy = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    if (needsColor) {
      navigate(productPath);
      return;
    }
    setAdding(true);
    const ready = await ensureItem(product.id, minimum, selectedCurrencyId);
    setAdding(false);
    if (ready) navigate("/checkout");
  };

  const openQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewOpen(true);
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate("/auth/login");
      return;
    }
    if (wishlistBusy) return;
    setWishlistBusy(true);
    try {
      if (wishlisted) {
        await api.delete(`/api/v1/customer/removeFromWishlist/${product.id}`);
        notifyWishlistToggle(product.id, false);
        showToast("Removed from wishlist");
      } else {
        await api.post("/api/v1/customer/addToWishlist", { product_id: product.id });
        notifyWishlistToggle(product.id, true);
        showToast("Saved to wishlist");
      }
    } catch {
      showToast("Could not update wishlist", "error");
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <>
      <article className="product-card group">
        <Link to={productPath} className="product-card__image-wrap block shrink-0">
          <ProductCardGallery
            images={product.images}
            primaryImage={product.primary_image}
            alt={product.name}
            className="absolute inset-0"
          />
          {outOfStock && (
            <span
              className="absolute top-2 left-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded"
              style={{ background: "var(--brand-secondary)", color: "var(--text-on-brand)" }}
            >
              Sold out
            </span>
          )}
          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishlistBusy}
            className="product-card__wishlist"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={wishlisted}
          >
            {wishlisted ? (
              <HeartSolid className="w-4 h-4 text-red-500" />
            ) : (
              <HeartIcon className="w-4 h-4" style={{ color: "var(--text-primary)" }} />
            )}
          </button>
          {!needsQuantity && !needsColor && <button
            type="button"
            onClick={openQuickView}
            className="product-card__quick-view inline-flex items-center gap-1.5"
            aria-label={`Quick view ${product.name}`}
          >
            <EyeIcon className="w-4 h-4" />
            <span className="product-card__quick-view-label">Quick view</span>
          </button>}
        </Link>
        <div className="product-card__body">
          <div className="product-card__info">
            <p className="product-card__category">
              {product.category_name || product.brand_name || "Product"}
            </p>
            <Link to={productPath} className="min-w-0 block">
              <h3 className="product-card__title">{product.name}</h3>
            </Link>
            <p className="product-card__price">
              <ProductPrice product={product} />
            </p>
            {colorCount > 1 && <p className="text-xs">{colorCount} colours</p>}
            {needsQuantity && <p className="text-xs">Minimum {minimum} units</p>}
          </div>
          <div className="product-card__footer">
            <button
              type="button"
              onClick={handleAdd}
              disabled={adding || outOfStock}
              className="product-card__footer-btn"
            >
              <span className="sm:hidden">{outOfStock ? "Sold out" : adding ? "…" : "Add"}</span>
              <span className="hidden sm:inline">{outOfStock ? "Sold out" : adding ? "Adding…" : needsColor ? "Choose colour" : "Add to cart"}</span>
            </button>
            <button
              type="button"
              onClick={handleBuy}
              disabled={adding || outOfStock}
              className="product-card__footer-btn product-card__footer-btn--primary"
            >
              <span className="sm:hidden">Buy</span>
              <span className="hidden sm:inline">Buy now</span>
            </button>
          </div>
        </div>
      </article>

      {!needsQuantity && !needsColor && <ProductQuickViewModal product={product} open={quickViewOpen} onClose={() => setQuickViewOpen(false)} />}
    </>
  );
}
