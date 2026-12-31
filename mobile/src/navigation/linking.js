import { getStateFromPath as defaultGetStateFromPath } from "@react-navigation/native";

const prefixes = [
  "alladin://",
  "https://alladinevents.com",
  "https://www.alladinevents.com",
  "https://web.alladinevents.com",
  "https://daraja.co.tz",
  "https://www.daraja.co.tz",
];

const config = {
  // A link may open the app on any page; the shop stays behind it, so there is a way back.
  initialRouteName: "Tabs",
  screens: {
    Tabs: {
      screens: {
        HomeTab: "",
        ShopTab: "products",
        CategoriesTab: "categories",
        CartTab: "cart",
        AccountTab: "account",
      },
    },
    ProductDetail: "products/:productSlug",
    ProductList: "products/list",
    Login: "auth/login",
    Register: "auth/register",
    Checkout: "checkout",
    OrderConfirm: "order-confirm/:orderId",
    Orders: "account/orders",
    AccountOrderDetail: "account/orders/:orderId",
    Wishlist: "account/wishlist",
    Requests: "account/requests",
    NewRequest: "account/requests/new",
    Request: "account/requests/:id",
    Quote: "account/requests/:id/prices/:quoteId",
    Notifications: "account/notifications",
    NoticeSettings: "account/notifications/settings",
    Messages: "account/messages",
    Conversation: "account/messages/:topic",
    Profile: "account/profile",
    DeleteAccount: "account/delete",
    Brands: "brands",
    Help: "help",
    ReturnsPolicy: "returns",
    Terms: "terms",
    ShippingAgents: "shipping-agents",
    ForgotPassword: "auth/forgot-password",
  },
};

function getStateFromPath(path, options = config) {
  const queryStart = path.indexOf("?");
  const normalized = (queryStart < 0 ? path : path.slice(0, queryStart)).replace(/^\/+|\/+$/g, "");
  try {
    decodeURI(normalized);
  } catch {
    return undefined;
  }
  // Only closes the payment window; the screen behind it carries on.
  if (normalized === "payment-done") return undefined;
  const query = queryStart < 0 ? "" : path.slice(queryStart + 1);
  const params = Object.fromEntries(new URLSearchParams(query));

  if (normalized === "products" || normalized === "products/list") {
    const hasFilters = params.search || params.sort || params.category || params.brand;
    if (hasFilters) {
      return {
        routes: [
          { name: "Tabs" },
          {
            name: "ProductList",
            params: {
              initialSearch: params.search ?? "",
              initialSort: params.sort ?? "",
              categorySlug: params.category || undefined,
              brandSlug: params.brand || undefined,
              title: params.search ? "Search results" : "Products",
            },
          },
        ],
      };
    }
    return {
      routes: [{ name: "Tabs", state: { routes: [{ name: "ShopTab" }] } }],
    };
  }

  const state = defaultGetStateFromPath(path, options);
  if (state) return state;

  const categoryMatch = normalized.match(/^categories\/([^/]+)$/);
  if (categoryMatch) {
    return {
      routes: [{ name: "Tabs" }, { name: "ProductList", params: { categorySlug: decodeURIComponent(categoryMatch[1]), title: "Category" } }],
    };
  }

  const brandMatch = normalized.match(/^brands\/([^/]+)$/);
  if (brandMatch) {
    return {
      routes: [{ name: "Tabs" }, { name: "ProductList", params: { brandSlug: decodeURIComponent(brandMatch[1]), title: "Brand" } }],
    };
  }

  if (normalized === "brands") {
    return {
      routes: [{ name: "Brands" }],
    };
  }

  return undefined;
}

export const linking = { prefixes, config, getStateFromPath };
