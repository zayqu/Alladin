import AsyncStorage from "@react-native-async-storage/async-storage";
import { publicHttp } from "./http";
import { asList, paginatorMeta } from "../utils/apiList";
import { wrongAnswer } from "@shared/connection.js";

/** Saved products are for looking at without internet, never for buying, so an older copy beats an empty shop. */
const CACHE_MAX_AGE = 30 * 24 * 60 * 60 * 1000;
export const CATALOG_PAGE_SIZE = 20;

function cacheKey({ page, per_page, currency_id, sort, search, category, category_id, brand, brand_id, color, min_price, max_price, ids }) {
  if (page !== 1 || per_page !== CATALOG_PAGE_SIZE || search || category || category_id || brand || brand_id || color || min_price || max_price || ids) return null;
  if (sort && sort !== "new") return null;
  return `alladin-catalog-v1:${sort || "default"}:${currency_id ?? "default"}`;
}

export async function readCatalogSnapshot(params) {
  const key = cacheKey(params);
  if (!key) return [];

  try {
    const snapshot = JSON.parse(await AsyncStorage.getItem(key));
    if (snapshot?.savedAt > Date.now() - CACHE_MAX_AGE && Array.isArray(snapshot.rows)) return snapshot.rows;
  } catch {
    // The catalog also works with storage disabled.
  }
  return [];
}

/** `signal` stops it when the page asks again or closes. */
export async function fetchCatalogPage(params, signal) {
  let response;
  try {
    response = await publicHttp.get("/v1/getProductsPublic", { params, signal, timeout: 20_000 });
  } catch (error) {
    const status = error.response?.status;
    // Once more at once, but not for an answer that would be the same, and not when nobody waits for it any more.
    if (signal?.aborted) throw error;
    if (status && status !== 408 && status < 500) throw error;
    response = await publicHttp.get("/v1/getProductsPublic", { params, signal, timeout: 20_000 });
  }

  const products = response.data?.products;
  const rows = asList(products, null);
  if (rows === null) throw wrongAnswer("Invalid catalog response");

  const key = cacheKey(params);
  if (key) {
    const save = rows.length
      ? AsyncStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), rows }))
      : AsyncStorage.removeItem(key);
    void save.catch(() => {});
  }
  return { rows, meta: paginatorMeta(products), colors: asList(response.data.colors) };
}
