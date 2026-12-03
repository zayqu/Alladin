import { getStateFromPath as defaultGetStateFromPath } from "@react-navigation/native";

const prefixes = [
  "alladin://",
  "https://web.alladinevents.com",
  "https://www.web.alladinevents.com",
  "https://daraja.co.tz",
  "https://www.daraja.co.tz",
];

const config = {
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
    Profile: "account/profile",
    DeleteAccount: "account/delete",
    Brands: "brands",
  },
};

function getStateFromPath(path, options) {
  const normalized = path.replace(/^\//, "").split("?")[0];
  const query = path.includes("?") ? path.split("?")[1] : "";
  const params = Object.fromEntries(new URLSearchParams(query));

  if (normalized === "products" || normalized === "products/list") {
    const hasFilters = params.search || params.sort || params.category || params.brand;
    if (hasFilters) {
      return {
        routes: [
          {
            name: "ProductList",
            params: {
              initialSearch: params.search ?? "",
              initialSort: params.sort ?? "",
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

  const state = defaultGetStateFromPath(path, { ...options, config });
  if (state) return state;

  const categoryMatch = normalized.match(/^categories\/([^/]+)$/);
  if (categoryMatch) {
    return {
      routes: [{ name: "ProductList", params: { categorySlug: categoryMatch[1], title: "Category" } }],
    };
  }

  const brandMatch = normalized.match(/^brands\/([^/]+)$/);
  if (brandMatch) {
    return {
      routes: [{ name: "ProductList", params: { brandSlug: brandMatch[1], title: "Brand" } }],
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
