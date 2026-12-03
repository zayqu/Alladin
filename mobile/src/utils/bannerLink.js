import { Linking } from "react-native";
import { getRootNavigation, navigateToBrands } from "../navigation/getRootNavigation";
import { navigateToProductList } from "../navigation/navigateProductList";
import { HOME_SECTIONS } from "@shared/storefrontLabels.js";

/**
 * Open banner link — external URL or in-app path shared with the web storefront.
 */
export function handleBannerPress(banner, navigation) {
  const href = banner?.link_url?.trim();
  if (!href) return;

  if (/^https?:\/\//i.test(href)) {
    void Linking.openURL(href).catch(() => {});
    return;
  }

  const parent = getRootNavigation(navigation);
  const path = href.replace(/^\//, "");
  const [pathname, query = ""] = path.split("?");
  const params = Object.fromEntries(new URLSearchParams(query));

  if (pathname === "" || pathname === "home") {
    parent?.navigate("Tabs", { screen: "HomeTab" });
    return;
  }

  if (pathname === "products" || pathname === "products/list") {
    navigateToProductList(parent ?? navigation, {
      title: params.search ? "Search results" : params.sort === "new" ? HOME_SECTIONS.newArrivals : "Products",
      initialSearch: params.search ?? "",
      initialSort: params.sort ?? "",
    });
    return;
  }

  if (pathname === "categories") {
    parent?.navigate("Tabs", { screen: "CategoriesTab" });
    return;
  }

  if (pathname === "brands") {
    navigateToBrands(navigation);
    return;
  }

  if (pathname === "cart") {
    parent?.navigate("Tabs", { screen: "CartTab" });
    return;
  }

  if (pathname === "checkout") {
    parent?.navigate("Checkout");
    return;
  }

  if (pathname === "account/wishlist") {
    parent?.navigate("Wishlist");
    return;
  }

  if (pathname === "account/orders") {
    parent?.navigate("Orders");
    return;
  }

  if (pathname === "account/profile") {
    parent?.navigate("Profile");
    return;
  }

  if (pathname === "auth/login") {
    parent?.navigate("Login");
    return;
  }

  if (pathname === "auth/register") {
    parent?.navigate("Register");
    return;
  }

  if (pathname.startsWith("products/")) {
    const slug = pathname.slice("products/".length);
    parent?.navigate("ProductDetail", { productSlug: slug });
    return;
  }

  if (pathname.startsWith("categories/")) {
    const slug = pathname.slice("categories/".length);
    navigateToProductList(parent ?? navigation, { categorySlug: slug, title: banner.title ?? "Category" });
    return;
  }

  if (pathname.startsWith("brands/")) {
    const slug = pathname.slice("brands/".length);
    navigateToProductList(parent ?? navigation, { brandSlug: slug, title: banner.title ?? "Brand" });
    return;
  }

  if (href.startsWith("/")) {
    void Linking.openURL(href).catch(() => {});
  }
}
