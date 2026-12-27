import api from "@/api/http.js";
import { asList } from "@/utils/apiList.js";

const KEEP_MS = 300_000;
let categories = null;

/** The categories, asked for once and shared by the menu and the pages. */
export function fetchCategories() {
  if (!categories || Date.now() - categories.at > KEEP_MS) {
    const request = api.get("/api/v1/getCategoriesPublic", { params: { per_page: 100 } }).then((r) => asList(r.data.categories));
    const mine = (categories = { at: Date.now(), request });
    // A failed answer is not kept.
    request.catch(() => {
      if (categories === mine) categories = null;
    });
  }
  return categories.request;
}
