import { Link, useLocation } from "react-router-dom";
import { MENU_ICONS } from "@shared/menuIcons.js";
import { STORE_CSS } from "@shared/design-tokens/theme.js";
import { useCartStore, selectCartItemCount } from "@/stores/cartStore.js";

const v = (name) => `var(${name})`;

const TABS = [
  { to: "/", label: "Shop", icon: "shop", isActive: (path) => path === "/" || path.startsWith("/products") || path.startsWith("/brands") },
  { to: "/categories", label: "Categories", icon: "categories", isActive: (path) => path.startsWith("/categories") },
  { to: "/cart", label: "Cart", icon: "cart", isActive: (path) => path === "/cart" || path === "/checkout", showBadge: true },
  { to: "/account/orders", label: "Orders", icon: "orders", isActive: (path) => path.startsWith("/account/orders") || path.startsWith("/order-confirm") },
  { to: "/account", label: "Account", icon: "account", isActive: (path) => /^\/(account(?!\/orders)|auth|help|returns|privacy-policy)/.test(path) },
];

function MenuIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden>
      {MENU_ICONS[name].map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

export default function ShopMobileNav() {
  const { pathname } = useLocation();
  const cartCount = useCartStore(selectCartItemCount);

  return (
    <nav
      className="store-mobile-nav lg:hidden"
      aria-label="Main shop navigation"
      style={{
        height: `calc(${v(STORE_CSS.mobileNavHeight)} + env(safe-area-inset-bottom, 0px))`,
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        background: "var(--bg-elevated)",
        borderTop: "1px solid var(--border)",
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
          const badge = tab.showBadge && cartCount > 0;

          return (
            <li key={tab.label}>
              <Link
                to={tab.to}
                className="relative flex flex-col items-center justify-center gap-1 h-full"
                style={{
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                }}
                aria-current={active ? "page" : undefined}
              >
                <span className="relative inline-flex">
                  <MenuIcon name={tab.icon} />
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
                  className={`max-w-full truncate text-[0.6875rem] leading-none min-[360px]:text-xs ${active ? "font-semibold" : ""}`}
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
