import { getRootNavigation } from "./getRootNavigation";

/** Navigate to product detail using id or slug (matches web `/products/:idOrSlug`). */
export function navigateToProductDetail(navigation, product) {
  if (!product) return;

  const nav = getRootNavigation(navigation);
  if (!nav?.navigate) return;

  nav.navigate("ProductDetail", {
    productId: product.id,
    productSlug: product.slug ?? null,
  });
}
