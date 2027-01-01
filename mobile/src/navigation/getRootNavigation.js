import { StackActions } from "@react-navigation/native";

const TAB_ROUTE_MARKERS = ["HomeTab", "ShopTab", "CategoriesTab", "CartTab", "OrdersTab", "AccountTab"];
const STACK_ROUTE_MARKERS = [
  "Tabs",
  "ProductList",
  "ProductDetail",
  "Login",
  "Register",
  "Checkout",
  "OrderConfirm",
  "Brands",
  "Wishlist",
  "Orders",
  "AccountOrderDetail",
  "Profile",
  "DeleteAccount",
  "PrivacyPolicy",
  "Messages",
  "Conversation",
  "Requests",
  "Request",
];

/**
 * Stack navigator that owns ProductDetail, Login, Checkout, etc.
 * Walks up from tab (or nested) screens until the main stack is found.
 */
export function getRootNavigation(navigation) {
  if (!navigation?.getState) return navigation ?? null;

  let nav = navigation;
  while (nav) {
    const routeNames = nav.getState()?.routeNames ?? [];
    if (STACK_ROUTE_MARKERS.some((name) => routeNames.includes(name))) {
      return nav;
    }
    const parent = nav.getParent?.();
    if (!parent || parent === nav) break;
    nav = parent;
  }

  const routeNames = navigation.getState()?.routeNames ?? [];
  if (TAB_ROUTE_MARKERS.some((name) => routeNames.includes(name))) {
    const parent = navigation.getParent?.();
    const grandparent = parent?.getParent?.();
    return grandparent ?? parent ?? navigation;
  }

  return navigation;
}

/** Open a main tab from either the tab or stack navigator. */
export function navigateToTab(navigation, tabScreen) {
  if (!navigation) return;

  const routeNames = navigation.getState?.()?.routeNames ?? [];
  if (routeNames.includes(tabScreen)) {
    navigation.navigate(tabScreen);
    return;
  }

  // Back to the tabs that are open below. `navigate` would put a second copy of the whole shop on top.
  getRootNavigation(navigation)?.dispatch(StackActions.popTo("Tabs", { screen: tabScreen }));
}

export function navigateToStack(navigation, screen, params) {
  const nav = getRootNavigation(navigation);
  if (!nav?.navigate) return;
  nav.navigate(screen, params);
}

export function navigateToHomeTab(navigation) {
  navigateToTab(navigation, "HomeTab");
}

export function navigateToCart(navigation) {
  navigateToTab(navigation, "CartTab");
}

export function navigateToLogin(navigation, params) {
  navigateToStack(navigation, "Login", params);
}

export function navigateToRegister(navigation, params) {
  navigateToStack(navigation, "Register", params);
}

export function navigateToBrands(navigation) {
  navigateToStack(navigation, "Brands");
}

export function navigateToPrivacyPolicy(navigation) {
  navigateToStack(navigation, "PrivacyPolicy");
}

export function navigateToCheckout(navigation, params) {
  navigateToStack(navigation, "Checkout", params);
}

export function navigateToOrders(navigation) {
  navigateToStack(navigation, "Orders");
}

export function navigateToWishlist(navigation) {
  navigateToStack(navigation, "Wishlist");
}

export function navigateToProfile(navigation) {
  navigateToStack(navigation, "Profile");
}

export function navigateToDeleteAccount(navigation) {
  navigateToStack(navigation, "DeleteAccount");
}

export function navigateToAccountOrderDetail(navigation, orderId) {
  navigateToStack(navigation, "AccountOrderDetail", { orderId });
}

/** The form to ask for a price; a product page brings its product along. */
export function navigateToNewRequest(navigation, params) {
  navigateToStack(navigation, "NewRequest", params);
}

/** The conversation about one order (its id), one price request ("request-5"), or the general one. `product` is what the question is about. */
export function navigateToConversation(navigation, { topic = "general", product } = {}) {
  navigateToStack(navigation, "Conversation", { topic: String(topic), product });
}
