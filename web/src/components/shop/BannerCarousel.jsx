import React from "react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { isExternalBannerUrl, normalizeBannerHref } from "@/utils/bannerLink.js";

const GAP_PX = 12;
const AUTO_MS = 5000;
const TRANSITION_MS = 500;

function getVisibleSlideCount() {
  if (typeof window === "undefined") return 1;
  if (window.matchMedia("(min-width: 1024px)").matches) return 3;
  if (window.matchMedia("(min-width: 768px)").matches) return 2;
  return 1;
}

function useVisibleSlideCount(forceSingle = false) {
  const [count, setCount] = React.useState(forceSingle ? 1 : getVisibleSlideCount());

  React.useEffect(() => {
    if (forceSingle) {
      setCount(1);
      return undefined;
    }
    const mqMd = window.matchMedia("(min-width: 768px)");
    const mqLg = window.matchMedia("(min-width: 1024px)");
    const update = () => {
      if (mqLg.matches) setCount(3);
      else if (mqMd.matches) setCount(2);
      else setCount(1);
    };
    update();
    mqMd.addEventListener("change", update);
    mqLg.addEventListener("change", update);
    return () => {
      mqMd.removeEventListener("change", update);
      mqLg.removeEventListener("change", update);
    };
  }, [forceSingle]);

  return count;
}

function BannerSlideContent({ banner, compact = false }) {
  const href = normalizeBannerHref(banner.link_url);

  return (
    <div
      className={
        compact
          ? "relative w-full overflow-hidden h-28 sm:h-32"
          : "relative h-[21rem] w-full overflow-hidden sm:h-[24rem] lg:h-[29rem]"
      }
      style={{ background: "var(--bg-muted)" }}
    >
      {banner.image_url ? (
        <img
          src={resolveMediaUrl(banner.image_url)}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
      <div
        className={`relative z-[1] h-full flex flex-col justify-center ${compact ? "px-4 sm:px-6 max-w-md" : "max-w-2xl px-6 sm:px-12"}`}
      >
        <p
          className={`text-white font-bold drop-shadow ${compact ? "line-clamp-1 text-base sm:text-lg" : "line-clamp-3 text-[1.75rem] leading-tight sm:text-4xl lg:text-5xl"}`}
        >
          {banner.title || "Promotion"}
        </p>
        {banner.subtitle?.trim() ? (
          <p className={`text-white/90 drop-shadow ${compact ? "mt-0.5 line-clamp-1 text-xs sm:text-sm" : "mt-3 line-clamp-3 text-base sm:text-lg"}`}>
            {banner.subtitle.trim()}
          </p>
        ) : null}
        {banner.button_label?.trim() && href ? (
          <span
            className={`inline-flex self-start rounded-lg font-semibold ${compact ? "mt-1.5 bg-white/20 px-3 py-1 text-xs text-white backdrop-blur-sm" : "mt-6 bg-(--brand-primary) px-6 py-3.5 text-base text-[#0a0a0a]"}`}
          >
            {banner.button_label.trim()}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function CarouselSlide({ banner, width, compact }) {
  const href = normalizeBannerHref(banner.link_url);
  const external = href && isExternalBannerUrl(href);
  const shellClass = "block w-full shrink-0 rounded-xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500";

  if (!href) {
    return (
      <div className={shellClass} style={{ width }}>
        <BannerSlideContent banner={banner} compact={compact} />
      </div>
    );
  }

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={shellClass} style={{ width }}>
        <BannerSlideContent banner={banner} compact={compact} />
      </a>
    );
  }

  return (
    <Link to={href} className={shellClass} style={{ width }}>
      <BannerSlideContent banner={banner} compact={compact} />
    </Link>
  );
}

/**
 * Responsive carousel: 1 slide (phone), 2 (tablet), 3 (desktop).
 * Category / forceSingle always uses 1 full-width slide.
 */
export default function BannerCarousel({ banners, className = "", forceSingle = false, compact = false }) {
  const visibleCount = useVisibleSlideCount(forceSingle);
  const [index, setIndex] = React.useState(0);
  const [animate, setAnimate] = React.useState(true);
  const [containerWidth, setContainerWidth] = React.useState(0);
  const pausedRef = React.useRef(false);
  const containerRef = React.useRef(null);
  const resetTimerRef = React.useRef(null);

  const canScroll = banners.length > 1;
  const slotsInView = forceSingle ? 1 : Math.min(visibleCount, banners.length);
  const loopSlides = canScroll ? [...banners, ...banners] : banners;

  const slideWidth =
    containerWidth > 0 ? (containerWidth - GAP_PX * (slotsInView - 1)) / slotsInView : 0;
  const stepWidth = slideWidth > 0 ? slideWidth + GAP_PX : 0;

  const activeDot = canScroll ? index % banners.length : 0;

  React.useEffect(() => {
    setIndex(0);
  }, [visibleCount, banners.length, forceSingle]);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => setContainerWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    if (!canScroll) return undefined;

    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      setAnimate(true);
      setIndex((i) => i + 1);
    }, AUTO_MS);

    return () => window.clearInterval(id);
  }, [canScroll, banners.length]);

  React.useEffect(() => {
    if (!canScroll || index !== banners.length) return undefined;

    resetTimerRef.current = window.setTimeout(() => {
      setAnimate(false);
      setIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setAnimate(true));
      });
    }, TRANSITION_MS);

    return () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, [index, banners.length, canScroll]);

  React.useEffect(
    () => () => {
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    },
    []
  );

  if (!banners?.length) return null;

  return (
    <section
      aria-label="Promotions"
      className={className}
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
    >
      <div ref={containerRef} className="overflow-hidden w-full">
        <div
          className={`flex gap-3 will-change-transform ${animate ? "transition-transform duration-500 ease-in-out" : ""}`}
          style={{
            transform: stepWidth ? `translateX(-${index * stepWidth}px)` : undefined,
          }}
        >
          {loopSlides.map((b, i) => (
            <CarouselSlide key={`${b.id}-${i}`} banner={b} width={slideWidth || "100%"} compact={compact} />
          ))}
        </div>
      </div>

      {canScroll ? (
        <div className="flex justify-center gap-1.5 mt-3" role="tablist" aria-label="Banner slides">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={i === activeDot}
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => {
                setAnimate(true);
                setIndex(i);
              }}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === activeDot ? 20 : 6,
                background: i === activeDot ? "var(--accent)" : "var(--border)",
              }}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
