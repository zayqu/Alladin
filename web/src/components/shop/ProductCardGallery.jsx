import React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { HiOutlineCube } from "react-icons/hi2";
import { productImageUrl } from "@/components/shop/ProductImageGallery.jsx";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";

/** Compact swipeable gallery for product cards (home, lists, related). */
export default function ProductCardGallery({ images = [], primaryImage, alt = "Product", className = "" }) {
  const gallery = React.useMemo(() => {
    const urls = (images ?? []).map(productImageUrl).filter(Boolean);
    if (urls.length) return urls;
    if (primaryImage) return [resolveMediaUrl(primaryImage)].filter(Boolean);
    return [];
  }, [images, primaryImage]);

  const [index, setIndex] = React.useState(0);
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    setIndex(0);
    scrollRef.current?.scrollTo({ left: 0, behavior: "instant" });
  }, [gallery]);

  const goTo = (next, e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const clamped = Math.min(Math.max(0, next), gallery.length - 1);
    setIndex(clamped);
    const el = scrollRef.current;
    if (!el) return;
    const slide = el.querySelector("[data-card-slide]");
    const width = slide?.clientWidth ?? el.clientWidth;
    el.scrollTo({ left: clamped * width, behavior: "smooth" });
  };

  if (!gallery.length) {
    return (
      <div className={`w-full h-full flex items-center justify-center ${className}`}>
        <HiOutlineCube className="w-14 h-14" style={{ color: "var(--text-muted)" }} aria-hidden />
      </div>
    );
  }

  return (
    <div className={`relative group w-full h-full ${className}`}>
      <div
        ref={scrollRef}
        className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth w-full h-full"
        style={{ scrollbarWidth: "none" }}
        onScroll={(e) => {
          const el = e.currentTarget;
          const slide = el.querySelector("[data-card-slide]");
          const width = slide?.clientWidth ?? el.clientWidth;
          if (!width) return;
          setIndex(Math.min(Math.max(0, Math.round(el.scrollLeft / width)), gallery.length - 1));
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {gallery.map((src, i) => (
          <div key={`${src}-${i}`} data-card-slide className="w-full h-full shrink-0 snap-center snap-always" style={{ minWidth: "100%" }}>
            <img
              src={src}
              alt={alt}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              draggable={false}
            />
          </div>
        ))}
      </div>

      {gallery.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(e) => goTo(index - 1, e)}
            disabled={index === 0}
            className="absolute left-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full z-[2] opacity-0 group-hover:opacity-100 disabled:opacity-0 transition-opacity"
            style={{ background: "color-mix(in srgb, var(--bg-surface) 92%, transparent)", color: "var(--text-primary)" }}
            aria-label="Previous image"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => goTo(index + 1, e)}
            disabled={index >= gallery.length - 1}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full z-[2] opacity-0 group-hover:opacity-100 disabled:opacity-0 transition-opacity"
            style={{ background: "color-mix(in srgb, var(--bg-surface) 92%, transparent)", color: "var(--text-primary)" }}
            aria-label="Next image"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1 pointer-events-none z-[2]">
            {gallery.map((_, i) => (
              <span
                key={i}
                className="w-1.5 h-1.5 rounded-full transition-all"
                style={{
                  background: i === index ? "var(--brand-primary)" : "color-mix(in srgb, var(--text-muted) 55%, transparent)",
                  transform: i === index ? "scale(1.2)" : "scale(1)",
                }}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
