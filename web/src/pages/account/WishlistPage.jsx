import React from "react";
import { Link } from "react-router-dom";
import { HeartIcon } from "@heroicons/react/24/outline";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import ProductCard from "@/components/shop/ProductCard.jsx";
import api from "@/api/http.js";
import { useWishlistStore } from "@/stores/wishlistStore.js";
import { WISHLIST } from "@shared/storefrontLabels.js";

function wishlistItemAsProduct(item) {
  return {
    ...item,
    primary_image: item.primary_image || item.cover_image_url || item.image_url || null,
    stock_quantity: item.stock_quantity,
  };
}

const WishlistPage = () => {
  const items = useWishlistStore((s) => s.items);
  const loading = useWishlistStore((s) => s.loading);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const notifyToggle = useWishlistStore((s) => s.notifyToggle);

  React.useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  const remove = async (productId) => {
    try {
      await api.delete(`/api/v1/customer/removeFromWishlist/${productId}`);
      notifyToggle(productId, false);
    } catch {
      /* ignore */
    }
  };

  return (
    <AccountShell>
      {loading ? (
        <PageSpinner />
      ) : items.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <div className="flex justify-center">
            <HeartIcon className="w-14 h-14" style={{ color: "var(--text-muted)" }} aria-hidden />
          </div>
          <p className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            {WISHLIST.emptyTitle}
          </p>
          <Link to="/products" className="btn-primary inline-block text-sm">
            {WISHLIST.browseProducts}
          </Link>
        </div>
      ) : (
        <div className="product-listing-grid">
          {items.map((p) => (
            <div key={p.id} className="relative">
              <ProductCard product={wishlistItemAsProduct(p)} />
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="absolute top-2 right-2 z-10 text-[10px] font-semibold px-2 py-1 rounded border"
                style={{
                  background: "var(--bg-elevated)",
                  borderColor: "var(--border)",
                  color: "var(--text-muted)",
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </AccountShell>
  );
};

export default WishlistPage;
