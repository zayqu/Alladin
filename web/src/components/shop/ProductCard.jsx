import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useReturnHere } from "@/utils/signInReturn.js";
import { HeartIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolid } from "@heroicons/react/24/solid";
import { HiOutlineCube } from "react-icons/hi2";
import api from "@/api/http.js";
import { useUserStore } from "@/stores/userStore.js";
import { useWishlistStore } from "@/stores/wishlistStore.js";
import { ProductPrice } from "@/components/shop/ProductPrice.jsx";
import { useToast } from "@/hooks/toast.js";
import { productColors } from "@shared/productColors.js";
import { canOrderMinimum, isOutOfStock, minimumOrderQuantity } from "@shared/productStock.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { photoSources } from "@shared/mediaUrl.js";
import { productImageUrl } from "@/components/shop/ProductImageGallery.jsx";

/** Photo, name, price, minimum order. Colour, quantity and buying are on the product page, as in the app. */
export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const here = useReturnHere();
  const { showToast } = useToast();
  const isAuthenticated = useUserStore((s) => !!s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const notifyWishlistToggle = useWishlistStore((s) => s.notifyToggle);
  const [busy, setBusy] = React.useState(false);

  const soldOut = !canOrderMinimum(product) || isOutOfStock(product);
  const minimum = minimumOrderQuantity(product);
  const colorCount = productColors(product.images).length;
  const photo = resolveMediaUrl(product.primary_image) || productImageUrl(product.images?.[0]);
  const wishlisted = wishlistItems.some((i) => (i.product_id ?? i.id) === product.id);
  const note = [minimum > 1 && `Min. order ${minimum}`, colorCount > 1 && `${colorCount} colours`].filter(Boolean).join(" · ");

  const toggleWishlist = async () => {
    if (!isAuthenticated) return navigate("/auth/login", { state: here });
    setBusy(true);
    try {
      if (wishlisted) await api.delete(`/api/v1/customer/removeFromWishlist/${product.id}`);
      else await api.post("/api/v1/customer/addToWishlist", { product_id: product.id });
      notifyWishlistToggle(product.id, !wishlisted);
      showToast(wishlisted ? "Removed from wishlist" : "Saved to wishlist");
    } catch {
      showToast("Could not update wishlist", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="product-card relative">
      <Link to={`/products/${product.slug ?? product.id}`} className="block min-w-0">
        <div className="product-card__image-wrap">
          {photo ? (
            <img {...photoSources(photo, "(min-width: 1280px) 290px, (min-width: 640px) 30vw, 45vw")} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
          ) : (
            <span className="flex h-full items-center justify-center"><HiOutlineCube className="h-12 w-12" style={{ color: "var(--text-muted)" }} aria-hidden /></span>
          )}
          {soldOut && (
            <span className="absolute left-2 top-2 rounded px-2 py-1 text-xs font-semibold" style={{ background: "var(--text-primary)", color: "var(--bg-base)" }}>Sold out</span>
          )}
        </div>
        <h3 className="product-card__title">{product.name}</h3>
        <p className="product-card__price"><ProductPrice product={product} /></p>
        {note && <p className="product-card__note">{note}</p>}
      </Link>
      <button type="button" onClick={() => void toggleWishlist()} disabled={busy} aria-pressed={wishlisted}
        aria-label={`${wishlisted ? "Remove from" : "Add to"} wishlist: ${product.name}`} className="product-card__wishlist">
        <span>{wishlisted ? <HeartSolid className="h-5 w-5 text-red-500" /> : <HeartIcon className="h-5 w-5" />}</span>
      </button>
    </article>
  );
}
