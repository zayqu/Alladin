import { Link, useLocation } from "react-router-dom";
import {
  HomeIcon,
  Squares2X2Icon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import {
  HomeIcon as HomeIconSolid,
  Squares2X2Icon as Squares2X2IconSolid,
  ShoppingBagIcon as ShoppingBagIconSolid,
  ShoppingCartIcon as ShoppingCartIconSolid,
  UserIcon as UserIconSolid,
} from "@heroicons/react/24/solid";
import { STORE_CSS } from "@shared/design-tokens/theme.js";
import { useCartStore, selectCartItemCount } from "@/stores/cartStore.js";
import { useUserStore } from "@/stores/userStore.js";

const v = (name) => `var(${name})`;

const TABS = [
  {
    to: "/",
    label: "Home",
    isActive: (path) => path === "/",
    Icon: HomeIcon,
    IconActive: HomeIconSolid,
  },
  {
    to: "/products",
    label: "Shop",
    isActive: (path) => path === "/products" || path.startsWith("/products?"),
    Icon: ShoppingBagIcon,
    IconActive: ShoppingBagIconSolid,
  },
  {
    to: "/categories",
    label: "Categories",
    isActive: (path) => path === "/categories" || path.startsWith("/categories/"),
    Icon: Squares2X2Icon,
    IconActive: Squares2X2IconSolid,
  },
  {
    to: "/cart",
    label: "Cart",
    isActive: (path) => path === "/cart" || path === "/checkout",
    Icon: ShoppingCartIcon,
    IconActive: ShoppingCartIconSolid,
    showBadge: true,
  },
  {
    to: "/account",
    label: "Account",
    isActive: (path) => path.startsWith("/account"),
    Icon: UserIcon,
    IconActive: UserIconSolid,
    authAware: true,
  },
];

export default function ShopMobileNav() {
  const { pathname } = useLocation();
  const cartCount = useCartStore(selectCartItemCount);
  const isAuthenticated = useUserStore((s) => !!s.token);

  return (
    <nav
      className="store-mobile-nav md:hidden"
      aria-label="Main shop navigation"
      style={{
        height: `calc(${v(STORE_CSS.mobileNavHeight)} + env(safe-area-inset-bottom, 0px))`,
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        background: "var(--bg-elevated)",
        borderTop: "1px solid var(--border)",
        boxShadow: "0 -4px 16px rgba(0,0,0,0.08)",
      }}
    >
      <ul
        className="grid h-full"
        style={{
          gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))`,
          height: v(STORE_CSS.mobileNavHeight),
        }}
      >
        {TABS.map((tab) => {
          const active = tab.isActive(pathname);
          const Icon = active ? tab.IconActive : tab.Icon;
          const to =
            tab.authAware && !isAuthenticated ? "/auth/login" : tab.to;
          const badge = tab.showBadge && cartCount > 0;

          return (
            <li key={tab.label}>
              <Link
                to={to}
                className="relative flex flex-col items-center justify-center gap-0.5 h-full px-1"
                style={{
                  color: active ? "var(--brand-primary)" : "var(--text-muted)",
                }}
                aria-current={active ? "page" : undefined}
              >
                <span className="relative inline-flex">
                  <Icon className="w-6 h-6" aria-hidden />
                  {badge ? (
                    <span
                      className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 text-[9px] font-bold rounded-full flex items-center justify-center"
                      style={{
                        background: "var(--brand-primary)",
                        color: "var(--btn-on-primary)",
                      }}
                    >
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  ) : null}
                </span>
                <span
                  className="text-[10px] font-semibold leading-none truncate max-w-full"
                  style={{ color: active ? "var(--brand-primary)" : "var(--text-secondary)" }}
                >
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
