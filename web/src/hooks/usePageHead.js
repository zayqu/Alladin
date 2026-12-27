import React from "react";
import { useLocation } from "react-router-dom";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";

function tag(selector, make) {
  const found = document.head.querySelector(selector);
  if (found) return found;
  const el = make();
  document.head.append(el);
  return el;
}

/**
 * Title and address of the page for the browser tab, shared links and search engines. The server already writes them
 * for the first page (StorefrontPage), this keeps them right while the customer moves around.
 * `title` is empty while the page is still loading; `noindex` is for pages that do not belong in search results.
 */
export function usePageHead(title, { noindex = false, page = 1 } = {}) {
  const { pathname } = useLocation();
  const store = useStoreThemeStore((s) => s.brand.store_name) || "Alladin";

  React.useEffect(() => {
    if (!title) return;
    document.title = title.includes(store) ? title : `${title} | ${store}`;
    const canonical = tag('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }));
    const site = new URL(canonical.href || window.location.origin).origin;
    canonical.href = `${site}${pathname}${page > 1 ? `?page=${page}` : ""}`;
    const robots = document.head.querySelector('meta[name="robots"]');
    if (noindex) tag('meta[name="robots"]', () => Object.assign(document.createElement("meta"), { name: "robots" })).content = "noindex";
    else robots?.remove();
  }, [title, store, noindex, page, pathname]);
}
