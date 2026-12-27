import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
import { Link } from "react-router-dom";
import { HeartIcon } from "@heroicons/react/24/outline";
import AccountShell from "@/components/shop/AccountShell.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import ProductCard from "@/components/shop/ProductCard.jsx";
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
  usePageHead("Wishlist", { noindex: true });
  const items = useWishlistStore((s) => s.items);
  const loading = useWishlistStore((s) => s.loading);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);

  React.useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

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
            <ProductCard key={p.id} product={wishlistItemAsProduct(p)} />
          ))}
        </div>
      )}
    </AccountShell>
  );
};

export default WishlistPage;
