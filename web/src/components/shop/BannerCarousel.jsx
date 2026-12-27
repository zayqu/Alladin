import React from "react";
import { Link } from "react-router-dom";
import { PauseIcon, PlayIcon } from "@heroicons/react/24/solid";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { photoSources } from "@shared/mediaUrl.js";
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

/** The words sit on a solid area and never on the photo, so both can always be seen. */
function HeroSlide({ banner }) {
  const [whole, setWhole] = React.useState(true);
  return (
    <div className="hero-banner">
      <div className="hero-banner__words">
        <p className="hero-banner__title">{banner.title || "Promotion"}</p>
        {banner.subtitle?.trim() ? <p className="hero-banner__subtitle line-clamp-5">{banner.subtitle.trim()}</p> : null}
        {banner.button_label?.trim() && normalizeBannerHref(banner.link_url) ? (
          <span className="btn-primary mt-3 !min-h-10 !px-4 sm:mt-6 sm:!min-h-12 sm:!px-6">{banner.button_label.trim()}</span>
        ) : null}
      </div>
      <div className="hero-banner__photo">
        {banner.image_url ? (
          <img {...photoSources(resolveMediaUrl(banner.image_url), "(min-width: 640px) 50vw, 45vw")} alt="" fetchPriority="high" className={whole ? "is-whole" : ""} onLoad={(e) => setWhole(e.currentTarget.naturalWidth < e.currentTarget.naturalHeight * 1.25)} />
        ) : null}
      </div>
    </div>
  );
}

function StripSlide({ banner }) {
  const href = normalizeBannerHref(banner.link_url);

  return (
    <div className="relative h-28 w-full overflow-hidden sm:h-32" style={{ background: "var(--bg-muted)" }}>
      {banner.image_url ? (
        <img
          src={resolveMediaUrl(banner.image_url)}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
      <div className="relative z-[1] flex h-full max-w-md flex-col justify-center px-4 sm:px-6">
        <p className="line-clamp-1 text-base font-bold text-white drop-shadow sm:text-lg">
          {banner.title || "Promotion"}
        </p>
        {banner.subtitle?.trim() ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-white/90 drop-shadow sm:text-sm">
            {banner.subtitle.trim()}
          </p>
        ) : null}
        {banner.button_label?.trim() && href ? (
          <span className="mt-1.5 inline-flex self-start rounded-lg bg-white/20 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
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
  const content = compact ? <StripSlide banner={banner} /> : <HeroSlide banner={banner} />;
  const shellClass = "block w-full shrink-0 rounded-xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500";

  if (!href) {
    return (
      <div className={shellClass} style={{ width }}>
        {content}
      </div>
    );
  }

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={shellClass} style={{ width }}>
        {content}
      </a>
    );
  }

  return (
    <Link to={href} className={shellClass} style={{ width }}>
      {content}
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
  const [stopped, setStopped] = React.useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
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
    if (!canScroll || stopped) return undefined;

    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      setAnimate(true);
      setIndex((i) => i + 1);
    }, AUTO_MS);

    return () => window.clearInterval(id);
  }, [canScroll, stopped, banners.length]);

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
          className={`flex gap-3 will-change-transform ${animate ? "transition-transform duration-500 ease-in-out motion-reduce:transition-none" : ""}`}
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
        <div className="mt-1 flex items-center justify-center gap-3">
        <button type="button" onClick={() => setStopped((v) => !v)} aria-label={stopped ? "Play banners" : "Pause banners"} className="flex h-11 w-11 items-center justify-center">
          {stopped ? <PlayIcon className="h-4 w-4" /> : <PauseIcon className="h-4 w-4" />}
        </button>
        <div className="flex" role="group" aria-label="Banners">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-current={i === activeDot ? "true" : undefined}
              aria-label={`Banner ${i + 1} of ${banners.length}`}
              onClick={() => {
                setAnimate(true);
                setIndex(i);
              }}
              className="flex h-6 min-w-6 items-center justify-center"
            >
              <span className="h-1.5 rounded-full transition-all duration-300" style={{ width: i === activeDot ? 20 : 6, background: i === activeDot ? "var(--brand-ink)" : "var(--border-strong)" }} />
            </button>
          ))}
        </div>
        </div>
      ) : null}
    </section>
  );
}
