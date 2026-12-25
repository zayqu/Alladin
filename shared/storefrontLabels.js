/** Shared copy for web + mobile storefront parity */

export const HOME_SECTIONS = {
  featured: "Featured products",
  newArrivals: "New arrivals",
  savedItems: "Saved items",
  recentlyViewed: "Recently viewed",
  categories: "Categories",
  brands: "Brands",
  viewAll: "View all",
  viewWishlist: "View wishlist",
};

export const SHOP_QUICK_LINKS = [
  { label: "Shop", path: "/products" },
  { label: "Brands", path: "/brands" },
  { label: "New arrivals", path: "/products?sort=new" },
];

export const PRODUCT_SORT_OPTIONS = [
  { value: "", label: "Default" },
  { value: "new", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export const SEARCH = {
  placeholder: "Search products…",
  trendingLabel: "Trending products",
  resultsLabel: "Search results",
  searching: "Searching…",
  /** @param {string} action e.g. "Press enter" (web) or "Tap search" (mobile) */
  noMatches: (action) => `No matches. ${action} to see all results.`,
  viewAllResults: (q) => `View all results for “${q}”`,
};

export const CATALOG_LIST = {
  emptyTitle: "No products found",
  emptyBody: "Try adjusting filters or search.",
  loadErrorTitle: "Couldn’t load products",
  loadErrorBody: "Check your connection and try again.",
  offlineTitle: "You’re offline",
  offlineSaved: "These are the products from your last visit. Prices update when you’re back online.",
  offlineEmpty: "Products will show here as soon as you’re back online.",
  retry: "Retry",
};

export const CATALOG_CROSS_LINKS = {
  browseBrands: "Browse brands →",
  browseCategories: "Browse categories →",
};

export const CART = {
  emptyTitle: "Your cart is empty",
  emptyBody: "Browse products and add items to continue.",
  continueShopping: "Continue shopping",
  couponPlaceholder: "Coupon code",
  couponInvalid: "Invalid coupon",
  estimatedTotal: "Estimated total",
  proceedToCheckout: "Proceed to checkout",
  checkoutSignInRequired: "Sign in to proceed to checkout.",
  guestCheckoutSignIn: "Sign in",
};

export const WISHLIST = {
  emptyTitle: "Your wishlist is empty",
  browseProducts: "Browse products",
};

export const CHECKOUT = {
  paymentMethodsUnavailable: "Online payment is not available right now. Please try again later.",
  paymentMethodsFailed: "We could not load the payment options. Check your connection and try again.",
  shipmentMilestonesTitle: "Shipment milestones",
  shippingInfoLead:
    "International delivery is finalized after your order is packed. Product totals are charged first; any shipping balance is coordinated before shipment.",
  shippingQuoteToggle: "Already received a shipping quote (TZS)?",
  shippingQuoteFieldLabel: "Add quoted shipping to your order total",
  shippingQuoteHintMobile:
    "Shipping from China is finalized after packing. Add a quoted shipping fee if you already received one.",
};

export const ORDER_CONFIRM = {
  thankYou: "Thank you for your order",
  pendingBody: "Your order is saved. Complete payment to confirm it.",
  receivedBody: "We've received your order and will keep you updated as it moves through fulfillment.",
  bankDetailsTitle: "Send your payment to",
  bankDetailsNote: "Use your order number as the payment reference. We confirm your order once the money arrives.",
  switchedToManual: "Online payment didn't go through, so you can pay by bank transfer instead.",
  switchedMethod: "That payment option isn't working right now. Taking you to another one.",
  chooseMethod: "Choose how to pay",
  chooseAnother: "Or pay another way",
  payError: "We couldn't open this payment option. Try another one or contact us with your order number.",
  loadFailedTitle: "We couldn't load this order",
  loadFailedGuest:
    "If you checked out as a guest, open this page right after placing your order. Signed-in customers can view all orders under their account.",
  continueShopping: "Continue shopping",
  myOrders: "My orders",
  createAccount: "Create account",
  createAccountCta: "Create account to track orders",
  viewOrderDetails: "View order details",
};

export const ACCOUNT_GUEST = {
  signInPrompt:
    "Sign in to check out, view orders, and manage your wishlist — same account on web and mobile.",
};

export const AUTH = {
  loginSubtitle:
    "Sign in with the same account on web and mobile — orders, wishlist, and checkout.",
  registerSubtitle: "One account for web and mobile — track orders and save your wishlist.",
};

export const APPEARANCE = {
  title: "Appearance",
  system: "System",
  light: "Light",
  dark: "Dark",
};

/** @param {"system" | "light" | "dark"} mode */
export function getAppearanceHint(mode, isDark) {
  if (mode === "system") {
    return `Following device theme (${isDark ? "dark" : "light"}).`;
  }
  if (mode === "light") return "Always using light theme.";
  return "Always using dark theme.";
}

export const PRIVACY = {
  pageTitle: "Privacy Policy",
  emptyBody: "The privacy policy has not been published yet. Please check back soon.",
  registerCheckbox: "I have read and accept the",
  policyLinkLabel: "Privacy Policy",
  registerRequired: "You must accept the privacy policy to create an account.",
  checkoutCheckbox: "I have read and accept the",
  checkoutRequired: "You must accept the privacy policy before placing an order.",
  popupTitle: "Privacy policy updated",
  popupBody:
    "Our privacy policy has been updated. Please review and accept the new version to continue. You won't be able to place orders until you accept.",
  readPolicy: "Read the privacy policy",
  accept: "Accept & continue",
  later: "Not now",
  accepted: "Privacy policy accepted",
  /** @param {number} version */
  versionLabel: (version) => `Version ${version}`,
};

export const ACCOUNT = {
  profileCrossPlatformWeb: "Prefer shopping on mobile? Use the ALLADIN app with the same account.",
  profileCrossPlatformMobile: "Prefer shopping on desktop? Use the web shop with the same account.",
};
