import React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { HiOutlineCube } from "react-icons/hi2";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { photoSources } from "@shared/mediaUrl.js";

export function productImageUrl(img) {
  if (!img) return null;
  if (typeof img === "string") return resolveMediaUrl(img) || null;
  const raw = img.url ?? img.image_url ?? img.path ?? null;
  return raw ? resolveMediaUrl(raw) : null;
}

export default function ProductImageGallery({ images = [], alt = "Product", className = "" }) {
  const gallery = React.useMemo(() => {
    return images.map((image) => ({ src: productImageUrl(image), color: image?.color || "" })).filter((photo) => photo.src);
  }, [images]);

  const [index, setIndex] = React.useState(0);
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    setIndex(0);
    scrollRef.current?.scrollTo({ left: 0, behavior: "instant" });
  }, [gallery]);

  const goTo = (next) => {
    const clamped = Math.min(Math.max(0, next), gallery.length - 1);
    setIndex(clamped);
    const el = scrollRef.current;
    if (!el) return;
    const slide = el.querySelector("[data-gallery-slide]");
    const width = slide?.clientWidth ?? el.clientWidth;
    el.scrollTo({ left: clamped * width, behavior: "smooth" });
  };

  const photoName = (i) => `Photo ${i + 1} of ${gallery.length}${gallery[i]?.color ? `, ${gallery[i].color}` : ""}`;

  if (!gallery.length) {
    return (
      <div
        className={`aspect-square flex items-center justify-center border ${className}`}
        style={{ background: "var(--bg-muted)", borderColor: "var(--border)", borderRadius: "var(--radius-md)" }}
      >
        <HiOutlineCube className="w-24 h-24" style={{ color: "var(--text-muted)" }} aria-hidden />
      </div>
    );
  }

  return (
    <div role="group" aria-label="Product photos" className={`space-y-3 ${className}`}>
      {gallery.length > 1 ? <p role="status" className="sr-only">{photoName(Math.min(index, gallery.length - 1))}</p> : null}
      <div className="relative group">
        <div
          ref={scrollRef}
          tabIndex={gallery.length > 1 ? 0 : undefined}
          aria-label={gallery.length > 1 ? "Photos, use the arrow keys" : undefined}
          role={gallery.length > 1 ? "region" : undefined}
          className="product-photo flex snap-x snap-mandatory overflow-x-auto scroll-smooth border"
          style={{ background: "var(--photo-bg)", borderColor: "var(--border)", borderRadius: "var(--radius-md)", scrollbarWidth: "none" }}
          onScroll={(e) => {
            const el = e.currentTarget;
            const slide = el.querySelector("[data-gallery-slide]");
            const width = slide?.clientWidth ?? el.clientWidth;
            if (!width) return;
            setIndex(Math.min(Math.max(0, Math.round(el.scrollLeft / width)), gallery.length - 1));
          }}
        >
          {gallery.map(({ src }, i) => (
            <div
              key={`${src}-${i}`}
              data-gallery-slide
              className="w-full shrink-0 snap-center snap-always"
              style={{ minWidth: "100%" }}
            >
              <img {...photoSources(src, "(min-width: 1024px) 640px, 100vw")} alt={i === 0 ? alt : `${alt}, photo ${i + 1}`} loading={i === 0 ? "eager" : "lazy"} className="h-full w-full object-contain" draggable={false} />
            </div>
          ))}
        </div>

        {gallery.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-2.5 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-0 transition-opacity"
              style={{ background: "color-mix(in srgb, var(--bg-surface) 90%, transparent)", color: "var(--text-primary)" }}
              aria-label="Previous image"
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={index >= gallery.length - 1}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-full opacity-0 group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-0 transition-opacity"
              style={{ background: "color-mix(in srgb, var(--bg-surface) 90%, transparent)", color: "var(--text-primary)" }}
              aria-label="Next image"
            >
              <ChevronRightIcon className="w-5 h-5" />
            </button>
            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 pointer-events-none">
              {gallery.map((_, i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 rounded-full transition-all"
                  style={{
                    background: i === index ? "var(--brand-primary)" : "color-mix(in srgb, var(--text-muted) 60%, transparent)",
                    transform: i === index ? "scale(1.25)" : "scale(1)",
                  }}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      {gallery.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {gallery.map(({ src }, i) => (
            <button
              key={`thumb-${src}-${i}`}
              type="button"
              onClick={() => goTo(i)}
              aria-label={photoName(i)}
              aria-current={i === index ? "true" : undefined}
              className="h-16 w-16 shrink-0 overflow-hidden border-2 bg-white transition-colors"
              style={{
                borderRadius: "var(--radius-sm)",
                borderColor: i === index ? "var(--brand-ink)" : "var(--border)",
              }}
            >
              <img {...photoSources(src, "64px")} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
