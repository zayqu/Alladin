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

/** Payment options — icons are added per platform in checkout UI */
export const PAYMENT_METHODS = [
  {
    value: "manual_transfer",
    label: "M-Pesa or bank transfer",
    hint: "You'll receive payment instructions after placing the order. We confirm manually when funds arrive.",
  },
  {
    value: "cash_on_delivery",
    label: "Cash on delivery",
    hint: "Pay the courier when your parcel arrives.",
  },
  {
    value: "pesapal",
    label: "Card or mobile money (Pesapal)",
    hint: "Pay securely with card, M-Pesa, or other methods via Pesapal.",
  },
];

/** Storefront checkout — Pesapal only */
export const CHECKOUT_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m.value === "pesapal");
export const DEFAULT_CHECKOUT_PAYMENT_METHOD = "pesapal";

export const CHECKOUT = {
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
  pendingManualBody:
    "Your order is recorded. Complete payment using the instructions we'll share by SMS or email — we ship after confirmation.",
  receivedBody: "We've received your order and will keep you updated as it moves through fulfillment.",
  pendingPaymentNote:
    "Status: Pending payment until we verify your transfer. Need help? Contact us with your order number.",
  pendingPesapalBody:
    "Complete payment on Pesapal if you have not already. We will update this page once payment is confirmed.",
  pendingPesapalNote:
    "Status: Waiting for Pesapal to confirm your payment. This usually takes a few seconds after you pay.",
  completePesapalPayment: "Pay with Pesapal",
  completePesapalPaymentHint:
    "Your order was saved but payment is not complete yet. Pay now on Pesapal to confirm your order.",
  resumePesapalError: "Could not open Pesapal. Try again or contact us with your order number.",
  pesapalCheckoutMissing:
    "Order saved, but Pesapal did not open. Open your order and tap Pay with Pesapal to continue.",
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
