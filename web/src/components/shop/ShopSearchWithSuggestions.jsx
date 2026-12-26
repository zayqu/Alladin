import React from "react";
import { useNavigate } from "react-router-dom";
import { CameraIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { HiOutlineCube } from "react-icons/hi2";
import api from "@/api/http.js";
import { usePhotoSearchStore } from "@/stores/photoSearchStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { asList } from "@/utils/apiList.js";
import { formatProductPrice } from "@/utils/formatProductPrice.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";
import { PHOTO_SEARCH, SEARCH } from "@shared/storefrontLabels.js";

function useDebounced(value, ms) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function ShopSearchWithSuggestions({ className = "" }) {
  const navigate = useNavigate();
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const openPhotoDialog = usePhotoSearchStore((s) => s.openDialog);
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState([]);
  const [trending, setTrending] = React.useState([]);
  const [resolvedQuery, setResolvedQuery] = React.useState("");
  const debounced = useDebounced(query, 300);
  const rootRef = React.useRef(null);

  React.useEffect(() => {
    if (!open || debounced.trim()) return;
    let cancelled = false;
    api
      .get("/api/v1/getProductsPublic", { params: { per_page: 6, currency_id: selectedCurrencyId } })
      .then((r) => {
        if (!cancelled) setTrending(asList(r.data.products));
      })
      .catch(() => {
        if (!cancelled) setTrending([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, debounced, selectedCurrencyId]);

  React.useEffect(() => {
    const q = debounced.trim();
    if (!open || !q) return;
    let cancelled = false;
    api
      .get("/api/v1/getProductsPublic", { params: { search: q, per_page: 6, currency_id: selectedCurrencyId } })
      .then((r) => {
        if (!cancelled) {
          setSuggestions(asList(r.data.products));
          setResolvedQuery(q);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSuggestions([]);
          setResolvedQuery(q);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [debounced, open, selectedCurrencyId]);

  React.useEffect(() => {
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const submitSearch = (term) => {
    const q = (term ?? query).trim();
    if (!q) return;
    setOpen(false);
    setQuery("");
    navigate(`/products?search=${encodeURIComponent(q)}`);
  };

  const goProduct = (product) => {
    setOpen(false);
    setQuery("");
    navigate(`/products/${product.slug ?? product.id}`);
  };

  const items = debounced.trim() ? suggestions : trending;
  const showLoading = open && !!debounced.trim() && resolvedQuery !== debounced.trim();
  const panelLabel = debounced.trim() ? SEARCH.resultsLabel : SEARCH.trendingLabel;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSearch();
        }}
        role="search"
        className="relative"
      >
        <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: "var(--text-secondary)" }} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={SEARCH.placeholder}
          aria-label="Search products"
          className="h-11 w-full rounded-lg pl-10 pr-12 text-base"
          style={{ background: "var(--bg-muted)", color: "var(--text-primary)" }}
          autoComplete="off"
          aria-expanded={open}
          aria-controls="shop-search-suggestions"
        />
        <button type="button" onClick={() => { setOpen(false); openPhotoDialog(); }} aria-label={PHOTO_SEARCH.title} title={PHOTO_SEARCH.title} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-lg">
          <CameraIcon className="h-6 w-6" aria-hidden />
        </button>
      </form>

      {open && (items.length > 0 || showLoading || debounced.trim()) && (
        <div
          id="shop-search-suggestions"
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border shadow-lg"
          style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}
        >
          <div className="px-3 py-2 border-b text-xs font-semibold uppercase tracking-wide" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
            {showLoading ? SEARCH.searching : panelLabel}
          </div>
          {items.length === 0 && !showLoading && debounced.trim() ? (
            <p className="px-3 py-4 text-sm" style={{ color: "var(--text-muted)" }}>
              {SEARCH.noMatches("Press enter")}
            </p>
          ) : (
            <ul className="max-h-72 overflow-y-auto">
              {items.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => goProduct(p)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  >
                    <div className="w-10 h-10 shrink-0 rounded overflow-hidden border" style={{ borderColor: "var(--border)", background: "var(--bg-muted)" }}>
                      {p.primary_image ? (
                        <img src={resolveMediaUrl(p.primary_image)} alt="" className="w-full h-full bg-white object-contain" />
                      ) : (
                        <span className="w-full h-full flex items-center justify-center">
                          <HiOutlineCube className="w-5 h-5" style={{ color: "var(--text-muted)" }} />
                        </span>
                      )}
                    </div>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium line-clamp-1" style={{ color: "var(--text-primary)" }}>
                        {p.name}
                      </span>
                      <span className="block text-xs font-bold mt-0.5" style={{ color: "var(--text-primary)" }}>
                        {formatProductPrice(p.price, p.currency_code)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {debounced.trim() ? (
            <button
              type="button"
              onClick={() => submitSearch(debounced)}
              className="w-full px-3 py-2.5 text-xs font-semibold border-t text-left"
              style={{ borderColor: "var(--border)", color: "var(--brand-ink)" }}
            >
              {SEARCH.viewAllResults(debounced.trim())} →
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
