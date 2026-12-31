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
import { photoSources } from "@shared/mediaUrl.js";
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
  // Draw the prices again when the currency changes.
  useCurrencyStore((s) => s.selectedCurrencyId);
  const openPhotoDialog = usePhotoSearchStore((s) => s.openDialog);
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState([]);
  const [trending, setTrending] = React.useState([]);
  const [resolvedQuery, setResolvedQuery] = React.useState("");
  /** Which choice the arrow keys are on; -1 is the text itself. */
  const [at, setAt] = React.useState(-1);
  const listId = React.useId();
  const debounced = useDebounced(query, 300);
  const rootRef = React.useRef(null);

  React.useEffect(() => {
    if (!open || debounced.trim()) return;
    let cancelled = false;
    api
      .get("/api/v1/getProductsPublic", { params: { per_page: 6 } })
      .then((r) => {
        if (!cancelled) setTrending(asList(r.data.products));
      })
      .catch(() => {
        if (!cancelled) setTrending([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, debounced]);

  React.useEffect(() => {
    const q = debounced.trim();
    if (!open || !q) return;
    let cancelled = false;
    api
      .get("/api/v1/getProductsPublic", { params: { search: q, per_page: 6 } })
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
  }, [debounced, open]);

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
  const typed = debounced.trim();
  // The products, and after them "View all results".
  const choices = [...items.map((product) => () => goProduct(product)), ...(typed ? [() => submitSearch(typed)] : [])];
  const current = at < choices.length ? at : -1;
  const shown = open && (items.length > 0 || showLoading || Boolean(typed));
  const choiceId = (i) => `${listId}-${i}`;
  const move = (i) => {
    setAt(i);
    document.getElementById(choiceId(i))?.scrollIntoView({ block: "nearest" });
  };
  const onKeyDown = (e) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      setAt(-1);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      else if (choices.length) move(e.key === "ArrowDown" ? (current + 1) % choices.length : (current <= 0 ? choices.length : current) - 1);
    } else if (e.key === "Enter" && shown && current >= 0) {
      e.preventDefault();
      choices[current]();
    }
  };
  const status = !shown ? "" : showLoading ? SEARCH.searching : items.length === 0 ? "No matches" : `${items.length} ${items.length === 1 ? "suggestion" : "suggestions"}`;
  const panelLabel = debounced.trim() ? SEARCH.resultsLabel : SEARCH.trendingLabel;

  return (
    <div ref={rootRef} className={`relative ${className}`} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <p role="status" className="sr-only">{status}</p>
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
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setAt(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={SEARCH.placeholder}
          aria-label="Search products"
          className="h-11 w-full rounded-lg pl-10 pr-12 text-base placeholder:text-[var(--text-secondary)]"
          style={{ background: "var(--bg-muted)", color: "var(--text-primary)" }}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={listId}
          aria-activedescendant={shown && current >= 0 ? choiceId(current) : undefined}
        />
        <button type="button" onClick={() => { setOpen(false); openPhotoDialog(); }} aria-label={PHOTO_SEARCH.title} title={PHOTO_SEARCH.title} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-lg">
          <CameraIcon className="h-6 w-6" aria-hidden />
        </button>
      </form>

      {shown && (
        <div
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border shadow-lg"
          style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}
        >
          <div className="px-3 py-2 border-b text-xs font-semibold uppercase tracking-wide" style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}>
            {showLoading ? SEARCH.searching : panelLabel}
          </div>
          {items.length === 0 && !showLoading && typed ? (
            <p className="px-3 py-4 text-sm" style={{ color: "var(--text-secondary)" }}>{SEARCH.noMatches("Press enter")}</p>
          ) : null}
          {/* Pressing with the mouse must not take the focus out of the search box first. */}
          <ul id={listId} role="listbox" aria-label={panelLabel} className="max-h-[min(26rem,60svh)] overflow-y-auto" onMouseDown={(e) => e.preventDefault()}>
            {items.map((p, i) => (
              <li
                key={p.id}
                id={choiceId(i)}
                role="option"
                aria-selected={current === i}
                onClick={choices[i]}
                className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-black/5 dark:hover:bg-white/5"
                style={current === i ? { background: "var(--brand-primary-soft)" } : undefined}
              >
                <span className="h-10 w-10 shrink-0 overflow-hidden rounded border" style={{ borderColor: "var(--border)", background: "var(--bg-muted)" }}>
                  {p.primary_image ? (
                    <img {...photoSources(resolveMediaUrl(p.primary_image), "40px")} alt="" className="h-full w-full bg-white object-contain" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center"><HiOutlineCube className="h-5 w-5" aria-hidden /></span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 block text-sm font-medium" data-own="1">{p.name}</span>
                  <span className="mt-0.5 block text-xs font-bold">{formatProductPrice(p.price, p.currency_code)}</span>
                </span>
              </li>
            ))}
            {typed ? (
              <li
                id={choiceId(items.length)}
                role="option"
                aria-selected={current === items.length}
                onClick={choices[items.length]}
                className="cursor-pointer border-t px-3 py-3 text-sm font-semibold"
                style={{ borderColor: "var(--border)", background: current === items.length ? "var(--brand-primary-soft)" : undefined }}
              >
                {SEARCH.viewAllResults(typed)}
              </li>
            ) : null}
          </ul>
        </div>
      )}
    </div>
  );
}
