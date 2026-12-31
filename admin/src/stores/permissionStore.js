import { create } from "zustand";
import api from "@/api/http";
import { saveIdleMinutes } from "@/utils/adminIdleSession.js";

export const usePermissionStore = create((set, get) => ({
  menus: [],
  rights: [],
  loaded: false,
  loading: false,
  loadError: false,

  /** Apply menus + rights payload without a network round-trip. */
  setFromPayload: (data) => {
    saveIdleMinutes(data?.idle_minutes);
    set({
      menus: Array.isArray(data?.menus) ? data.menus : [],
      rights: Array.isArray(data?.rights) ? data.rights : [],
      loaded: true,
      loading: false,
      loadError: false,
    });
  },

  fetchMyPermissions: async (options = {}) => {
    const { force = false, silent = false } = options;
    if (!force && get().loading) return get();

    if (!silent) set({ loading: true, loadError: false });

    try {
      const { data } = await api.get("/api/v1/admin/getMyPermissions", { timeout: 10_000 });
      get().setFromPayload(data);
    } catch {
      // A moment without connection must not close the page someone is working on.
      set(get().loaded ? { loading: false } : { menus: [], rights: [], loading: false, loadError: true });
    }
    return get();
  },

  refreshPermissions: () => get().fetchMyPermissions({ force: true, silent: true }),

  clearPermissions: () => set({ menus: [], rights: [], loaded: false, loading: false, loadError: false }),

  can: (submenuCode, actionCode = "view") => {
    if (!submenuCode) return false;
    return get().rights.includes(`${submenuCode}.${actionCode}`);
  },

  canPath: (path) => {
    const code = pathToSubmenuCode(path);
    return code ? get().can(code, "view") : false;
  },
}));

/** Map SPA paths to submenu permission codes (longest match wins). */
const PATH_TO_SUBMENU = [
  ["/catalogue/categories", "cat-categories"],
  ["/catalogue/brands", "cat-brands"],
  ["/catalogue/products", "cat-products"],
  ["/inventory/warehouses", "inv-warehouses"],
  ["/inventory/suppliers", "inv-suppliers"],
  ["/inventory/stock", "inv-stock"],
  ["/inventory/purchase-orders", "inv-purchase"],
  ["/orders/all", "ord-all"],
  ["/orders/pending", "ord-pending"],
  ["/orders/shipping", "ord-shipping"],
  ["/orders/agents", "ord-agents"],
  ["/orders/returns", "ord-returns"],
  ["/orders/refunds", "ord-refunds"],
  ["/orders/view", "ord-all"],
  ["/customers/groups", "cus-groups"],
  ["/customers/all", "cus-list"],
  ["/customers/add", "cus-list"],
  ["/customers/edit", "cus-list"],
  ["/customers/reviews", "cus-reviews"],
  ["/customers/messages", "cus-messages"],
  ["/marketing/coupons", "mkt-coupons"],
  ["/marketing/discounts", "mkt-discounts"],
  ["/marketing/banners", "mkt-banners"],
  ["/marketing/campaigns", "mkt-campaigns"],
  ["/payments/gateways", "pay-gateways"],
  ["/payments/transactions", "pay-transactions"],
  ["/payments/payouts", "pay-payouts"],
  ["/reports/sales", "rep-sales"],
  ["/reports/products", "rep-products"],
  ["/reports/customers", "rep-customers"],
  ["/reports/traffic", "rep-traffic"],
  ["/settings/general", "set-general"],
  ["/settings/store", "set-store"],
  ["/settings/shipping", "set-shipping"],
  ["/settings/tax", "set-tax"],
  ["/settings/users", "set-users"],
  ["/sourcing/requests", "src-requests"],
  ["/sourcing", "src-providers"],
  ["/dashboard", "dashboard"],
];

export function pathToSubmenuCode(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/dashboard";
  const hit = PATH_TO_SUBMENU.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
  return hit ? hit[1] : null;
}

/** Infer action from route suffix for add/edit pages. */
export function pathRequiredAction(pathname) {
  if (/\/add\/?$/.test(pathname)) return "add";
  if (/\/edit(\/|$)/.test(pathname)) return "edit";
  return "view";
}

export function hasPermission(rights, submenuCode, actionCode = "view") {
  if (!submenuCode) return false;
  return rights.includes(`${submenuCode}.${actionCode}`);
}

/** List page to return to when add/edit is not allowed. */
export function parentListPath(pathname) {
  let path = pathname.replace(/\/+$/, "") || "/dashboard";

  if (path.endsWith("/add")) {
    path = path.slice(0, -4);
    if (path === "/customers") return "/customers/all";
    return path;
  }

  path = path.replace(/\/edit\/[^/]+$/, "");
  if (path === "/customers") return "/customers/all";

  return path || "/dashboard";
}
