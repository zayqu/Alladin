import React from "react";
import { translate } from "@shared/i18n/translate.js";
import { useLocation } from "react-router-dom";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";

function tag(selector, make) {
  const found = document.head.querySelector(selector);
  if (found) return found;
  const el = make();
  document.head.append(el);
  return el;
}

/** The page the server wrote the head for. After the first move to another one, everything is written here. */
const landing = window.location.pathname;
let moved = false;

function meta(property, content) {
  const key = property.startsWith("og:") ? "property" : "name";
  const selector = `meta[${key}="${property}"]`;
  if (!content) {
    document.head.querySelector(selector)?.remove();
    return;
  }
  tag(selector, () => {
    const el = document.createElement("meta");
    el.setAttribute(key, property);
    return el;
  }).content = content;
}

function writeSchema(graph) {
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach((el) => el.remove());
  if (!graph?.length) return;
  const el = Object.assign(document.createElement("script"), { type: "application/ld+json" });
  el.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  document.head.append(el);
}

/**
 * Title and address of the page for the browser tab, shared links and search engines. The server already writes them
 * for the first page (StorefrontPage), this keeps them right while the customer moves around.
 * What belongs to one page only (description, picture, the product and its price) never stays behind on the next one.
 * `about` is { description, image, schema }, as the API gives it with a product.
 * `words` is empty while the page is still loading; `noindex` is for pages that do not belong in search results.
 */
export function usePageHead(words, { noindex = false, page = 1, about } = {}) {
  // The name of a product is its own; every other title is ours.
  const title = about ? words : translate(words);
  const { pathname } = useLocation();
  const store = useStoreThemeStore((s) => s.brand.store_name) || "Alladin";
  const welcome = useStoreThemeStore((s) => s.brand.welcome_message);

  // At once, also while the next page still loads: the former product must not stand under this address.
  React.useEffect(() => {
    if (pathname !== landing) moved = true;
    if (moved && !about) writeSchema(null);
  }, [pathname, about]);

  React.useEffect(() => {
    if (!title) return;
    document.title = title.includes(store) ? title : `${title} | ${store}`;
    const canonical = tag('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }));
    const site = new URL(canonical.href || window.location.origin).origin;
    canonical.href = `${site}${pathname}${page > 1 ? `?page=${page}` : ""}`;
    const robots = document.head.querySelector('meta[name="robots"]');
    if (noindex) tag('meta[name="robots"]', () => Object.assign(document.createElement("meta"), { name: "robots" })).content = "noindex";
    else robots?.remove();
    if (!moved) return;
    const description = about?.description ?? `${title}. ${welcome ?? ""}`.trim();
    meta("description", description);
    meta("og:type", about ? "product" : "website");
    meta("og:title", document.title);
    meta("og:description", description);
    meta("og:url", canonical.href);
    meta("og:image", about?.image);
    writeSchema(about?.schema);
  }, [title, store, welcome, noindex, page, pathname, about]);
}
