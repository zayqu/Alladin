import React from "react";
import { HiOutlineCube } from "react-icons/hi2";
import { photoSources } from "@shared/mediaUrl.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { productImageUrl } from "@/components/shop/ProductImageGallery.jsx";

const SIZES = "(min-width: 1280px) 290px, (min-width: 640px) 30vw, 45vw";

/** On a phone the photos slide under the finger, with dots, as in the app. On a larger screen the first one stands alone. */
export default function ProductCardPhotos({ product }) {
  const [index, setIndex] = React.useState(0);
  const all = (product.images ?? []).map(productImageUrl).filter(Boolean);
  const photos = all.length ? all : [resolveMediaUrl(product.primary_image)].filter(Boolean);
  if (!photos.length) return <span className="flex h-full items-center justify-center"><HiOutlineCube className="h-12 w-12" style={{ color: "var(--text-muted)" }} aria-hidden /></span>;

  return (
    <>
      <div className="product-card__photos" onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {photos.map((photo, i) => <img key={photo} {...photoSources(photo, SIZES)} alt="" loading="lazy" decoding="async" draggable={false} className={i ? "md:hidden" : ""} />)}
      </div>
      {photos.length > 1 ? (
        <span className="product-card__dots md:hidden" aria-hidden>
          {photos.map((photo, i) => <span key={photo} data-on={i === index || undefined} />)}
        </span>
      ) : null}
    </>
  );
}
