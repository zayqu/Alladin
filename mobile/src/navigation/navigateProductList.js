import { getRootNavigation, navigateToTab } from "./getRootNavigation";

/**
 * Open product listing — Shop tab when unfiltered, stack ProductList when filtered.
 */
export function navigateToProductList(navigation, raw = {}) {
  const idNum = Number(raw.categoryId);
  const categoryId =
    raw.categoryId != null && raw.categoryId !== "" && Number.isFinite(idNum) ? idNum : undefined;

  const brandIdNum = Number(raw.brandId);
  const brandId =
    raw.brandId != null && raw.brandId !== "" && Number.isFinite(brandIdNum) ? brandIdNum : undefined;

  const initialSearch = raw.initialSearch ?? "";
  const initialSort = raw.initialSort ?? "";
  const hasFilters = !!(categoryId || raw.categorySlug || brandId || raw.brandSlug || initialSearch || initialSort);

  const nav = getRootNavigation(navigation);
  if (!nav?.navigate) return;

  if (!hasFilters) {
    navigateToTab(nav, "ShopTab");
    return;
  }

  nav.navigate("ProductList", {
    title: raw.title,
    initialSort,
    initialSearch,
    categorySlug: raw.categorySlug ?? null,
    categoryId,
    brandSlug: raw.brandSlug ?? null,
    brandId,
  });
}
