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

export const PRODUCT_SORT_OPTIONS = [
  { value: "", label: "Recommended" },
  { value: "new", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export const SEARCH = {
  placeholder: "Search products",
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
  offlineTitle: "No internet connection",
  offlineSaved: "Showing your last visit. Prices may have changed.",
  offlineEmpty: "Turn on Wi-Fi or mobile data, then refresh.",
  retry: "Refresh",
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
  estimatedTotal: "Total",
  proceedToCheckout: "Check out",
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

/** Order and payment words that read better than the stored value. */
export const STATUS_LABELS = { pending_payment: "Waiting for payment", awaiting_fulfillment: "Preparing", processing: "Preparing", unpaid: "Not paid" };

/** The same words for the team, where paid orders still to prepare must stand out. */
export const ADMIN_STATUS_LABELS = { ...STATUS_LABELS, awaiting_fulfillment: "Paid, to prepare", active: "Published" };

/** Customer order list: [group sent to the server, label]. */
export const ORDER_GROUPS = [["", "All"], ["attention", "Waiting for payment"], ["progress", "In progress"], ["completed", "Completed"], ["cancelled", "Cancelled"]];

export const CANCEL_ORDER = {
  action: "Cancel order",
  question: "Cancel this order? If you have already sent the money, keep the order and message us instead.",
  confirm: "Yes, cancel order",
  keep: "Keep order",
  done: "Order cancelled",
  error: "We couldn't cancel this order. Please try again or contact us.",
};

export const ACCOUNT_GUEST = {
  signInPrompt:
    "Sign in to check out, view orders, and manage your wishlist — same account on web and mobile.",
};

export const AUTH = {
  loginSubtitle:
    "See your orders and wishlist, and check out.",
  registerSubtitle: "One account for the app and the website.",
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
  profileCrossPlatformMobile: "Prefer shopping on desktop? Use the web shop with the same account.",
};

export const PHOTO_SEARCH = {
  title: "Search with a photo",
  tip: "Works best with one product, in good light.",
  take: "Take a photo",
  choose: "Choose from your photos",
  private: "Your photo stays on your phone or computer. We don’t receive it.",
  pageTitle: "Photo search",
  adjustTitle: "Adjust photo",
  adjustTip: "Drag the corners around the product you want to find.",
  search: "Search",
  another: "Try another photo",
  searching: "Looking for similar products…",
  searchingNote: "The first time takes a little longer.",
  cancel: "Cancel",
  found: "Similar products",
  foundCount: (n) => `${n} result${n === 1 ? "" : "s"} from your photo`,
  foundNote: "These look similar to your photo. Check the details before you buy: they may not be the exact product.",
  edit: "Edit photo",
  none: "No close matches",
  noneNote: "We couldn’t find products similar enough to your photo.",
  byName: "Search by name",
  badFile: "This file can’t be used. Choose a JPEG, PNG or WebP photo.",
  failed: "Photo search didn’t work. Check your connection and try again.",
  retry: "Try again",
};

export const BUY_NOW = {
  tooFew: (minimum, chosen) => `Buy now needs at least ${minimum} pieces. You chose ${chosen}, add ${minimum - chosen} more.`,
  cartStays: "Only this product. What is in your cart stays there.",
  failed: "Couldn’t open checkout. Check your connection and try again.",
};
