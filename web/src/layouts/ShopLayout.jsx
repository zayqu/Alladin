import React from "react";
import { Outlet, Link } from "react-router-dom";
import {
  ShoppingCartIcon,
  UserIcon,
  HeartIcon,
} from "@heroicons/react/24/outline";
import { Toaster } from "react-hot-toast";
import { useUserStore } from "@/stores/userStore.js";
import { useCartStore, selectCartItemCount } from "@/stores/cartStore.js";
import { useWishlistStore, selectWishlistCount } from "@/stores/wishlistStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import ShopMobileNav from "@/components/shop/ShopMobileNav.jsx";
import ThemeToggleButton from "@/components/shop/ThemeToggleButton.jsx";
import NavCategoriesMenu from "@/components/shop/NavCategoriesMenu.jsx";
import NavBrandsMenu from "@/components/shop/NavBrandsMenu.jsx";
import ShopSearchWithSuggestions from "@/components/shop/ShopSearchWithSuggestions.jsx";
import StoreLogo from "@/components/shop/StoreLogo.jsx";
import BannerPlacementStrip from "@/components/shop/BannerPlacementStrip.jsx";
import BannerPopup from "@/components/shop/BannerPopup.jsx";
import PrivacyPolicyGate from "@/components/shop/PrivacyPolicyGate.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";

const NAV_LINKS = [
  { to: "/products", label: "Shop" },
  { to: "/products?sort=new", label: "New arrivals" },
];

const ShopLayout = () => {
  const isAuthenticated = useUserStore((s) => !!s.token);
  const cartItemCount = useCartStore(selectCartItemCount);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const wishlistCount = useWishlistStore(selectWishlistCount);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);
  const token = useUserStore((s) => s.token);
  const currencies = useCurrencyStore((s) => s.list);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const preferredCurrencyId = useCurrencyStore((s) => s.preferredCurrencyId);
  const setSelectedCurrencyId = useCurrencyStore((s) => s.setSelectedCurrencyId);
  const fetchCurrencies = useCurrencyStore((s) => s.fetchCurrencies);
  const brand = useStoreThemeStore((s) => s.brand);
  const { banners: footerBanners } = useBanners(BANNER_PLACEMENTS.FOOTER);

  const storeName = brand.store_name || "Alladin";
  const welcomeMsg = brand.welcome_message || "Free shipping from China to Tanzania";
  const currencyPreference = currencies.find((currency) => String(currency.id) === String(preferredCurrencyId))?.id ?? "";
  const currencyCode = currencies.find((currency) => currency.id === selectedCurrencyId)?.code;
  const automaticLabel = `Automatic${currencyCode && currencyPreference === "" ? ` (${currencyCode})` : ""}`;
  const changeCurrency = (event) => setSelectedCurrencyId(event.target.value || null);

  React.useEffect(() => {
    fetchCurrencies();
  }, [fetchCurrencies]);

  React.useEffect(() => {
    if (selectedCurrencyId == null) return;
    void fetchCart(selectedCurrencyId, { silent: true });
  }, [fetchCart, selectedCurrencyId, token]);

  React.useEffect(() => {
    if (token) void fetchWishlist({ silent: true });
    else clearWishlist();
  }, [token, fetchWishlist, clearWishlist]);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}>
      <Toaster position="top-right" />
      <BannerPopup />
      <PrivacyPolicyGate />

      {/* Utility bar */}
      <div className="hidden sm:block text-xs border-b store-brand-band" style={{ borderColor: "transparent" }}>
        <div className="store-container flex items-center justify-between py-2">
          <p className="font-medium truncate pr-4" style={{ color: "var(--brand-primary)" }}>
            {welcomeMsg}
          </p>
          <div className="flex items-center gap-4 shrink-0" style={{ color: "var(--text-on-brand-muted)" }}>
            {currencies.length > 0 && (
              <label className="flex items-center gap-1.5">
                <span>Currency</span>
                <select
                  value={currencyPreference}
                  onChange={changeCurrency}
                  className="text-xs rounded px-2 py-0.5 border focus:outline-none focus:ring-1"
                  style={{
                    background: "rgba(255,255,255,0.1)",
                    color: "var(--text-on-brand)",
                    borderColor: "rgba(255,255,255,0.2)",
                  }}
                >
                  <option value="" style={{ color: "#1a1a1a" }}>{automaticLabel}</option>
                  {currencies.map((c) => (
                    <option key={c.id} value={c.id} style={{ color: "#1a1a1a" }}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!isAuthenticated && (
              <Link to="/auth/login" className="hover:underline" style={{ color: "var(--text-on-brand)" }}>
                Login / Register
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main header — compact on mobile */}
      <header className="border-b sticky top-0 z-50" style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}>
        <div className="store-container store-header-mobile flex items-center gap-2 md:gap-8 md:py-4">
          <Link to="/" className="flex items-center gap-2 shrink-0" aria-label={`${storeName} home`}>
            <StoreLogo className="h-9 w-9 md:h-10 md:w-10 object-contain" />
            <span className="font-bold text-lg md:text-xl tracking-tight hidden sm:block" style={{ color: "var(--text-primary)" }}>
              {storeName}
            </span>
          </Link>

          <ShopSearchWithSuggestions variant="desktop" className="flex-1 max-w-2xl hidden md:block" />

          <div className="flex items-center gap-0.5 sm:gap-2 ml-auto shrink-0">
            {currencies.length > 1 && (
              <select
                value={currencyPreference}
                onChange={changeCurrency}
                className="store-currency-select md:hidden"
                aria-label="Currency"
              >
                <option value="">{automaticLabel}</option>
                {currencies.map((c) => (
                  <option key={c.id} value={c.id}>{c.code}</option>
                ))}
              </select>
            )}
            <ThemeToggleButton className="inline-flex p-2 md:p-2.5" />

            <Link
              to={isAuthenticated ? "/account/wishlist" : "/auth/login"}
              className="relative p-2.5 rounded transition-colors hover:opacity-80"
              style={{ color: "var(--text-secondary)" }}
              aria-label="Wishlist"
            >
              <HeartIcon className="w-6 h-6" />
              {isAuthenticated && wishlistCount > 0 && (
                <span
                  className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 text-[10px] font-bold rounded-full flex items-center justify-center"
                  style={{ background: "var(--brand-primary)", color: "var(--btn-on-primary)" }}
                >
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to={isAuthenticated ? "/account/orders" : "/auth/login"}
              className="hidden sm:flex p-2.5 rounded transition-colors hover:opacity-80"
              style={{ color: "var(--text-secondary)" }}
              aria-label="Account"
            >
              <UserIcon className="w-6 h-6" />
            </Link>

            <Link
              to="/cart"
              className="relative p-2.5 rounded transition-colors hover:opacity-80"
              aria-label="Cart"
            >
              <ShoppingCartIcon className="w-6 h-6" style={{ color: "var(--text-primary)" }} />
              {cartItemCount > 0 && (
                <span
                  className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 text-[10px] font-bold rounded-full flex items-center justify-center"
                  style={{ background: "var(--brand-primary)", color: "var(--btn-on-primary)" }}
                >
                  {cartItemCount > 99 ? "99+" : cartItemCount}
                </span>
              )}
            </Link>

          </div>
        </div>

        {/* Mobile search only — hidden from md up */}
        <div className="store-container store-header-mobile-tools flex items-center gap-1.5 md:hidden">
          <ShopSearchWithSuggestions variant="mobile" className="flex-1 min-w-0" />
        </div>
      </header>

      {/* Primary navigation */}
      <nav className="hidden md:block border-b" style={{ background: "var(--brand-secondary)", borderColor: "transparent" }}>
        <div className="store-container">
          <ul className="flex items-center justify-center gap-1">
            {NAV_LINKS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="block px-5 py-3 text-sm font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <NavCategoriesMenu />
            <NavBrandsMenu />
            {isAuthenticated && (
              <li>
                <Link
                  to="/account/orders"
                  className="block px-5 py-3 text-sm font-medium text-white/90 hover:text-white hover:bg-white/10 transition-colors"
                >
                  My Orders
                </Link>
              </li>
            )}
          </ul>
        </div>
      </nav>

      <main className="flex-1 store-container store-main-with-mobile-nav md:py-8">
        <Outlet />
      </main>

      <ShopMobileNav />

      {/* Footer — compact on mobile (tabs handle primary navigation) */}
      <footer className="store-brand-band store-footer-with-mobile-nav">
        <div className="store-container py-8 md:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm hidden md:grid">
          <div>
            <p className="font-bold text-lg mb-3">{storeName}</p>
            <p className="leading-relaxed" style={{ color: "var(--text-on-brand-muted)" }}>
              {brand.tagline || "Quality products shipped from China to Tanzania."}
            </p>
          </div>
          <div>
            <p className="font-semibold mb-3 uppercase text-xs tracking-wider" style={{ color: "var(--text-on-brand-muted)" }}>
              Shop
            </p>
            <ul className="space-y-2">
              <li><Link to="/products" className="hover:underline">All Products</Link></li>
              <li><Link to="/categories" className="hover:underline">Categories</Link></li>
              <li><Link to="/products?sort=new" className="hover:underline">New arrivals</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-3 uppercase text-xs tracking-wider" style={{ color: "var(--text-on-brand-muted)" }}>
              Account
            </p>
            <ul className="space-y-2">
              <li><Link to="/account/orders" className="hover:underline">My Orders</Link></li>
              <li><Link to="/cart" className="hover:underline">Cart</Link></li>
              <li><Link to="/auth/login" className="hover:underline">Login</Link></li>
              <li><Link to="/privacy-policy" className="hover:underline">Privacy Policy</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-3 uppercase text-xs tracking-wider" style={{ color: "var(--text-on-brand-muted)" }}>
              Support
            </p>
            <p className="leading-relaxed" style={{ color: "var(--text-on-brand-muted)" }}>
              Secure payments · Real-time tracking · Customer support
            </p>
          </div>
        </div>
        {footerBanners.length > 0 ? (
          <div className="store-container pt-6 pb-2 hidden md:block">
            <BannerPlacementStrip banners={footerBanners} variant="footer" />
          </div>
        ) : null}
        <div className="border-t md:border-t" style={{ borderColor: "rgba(255,255,255,0.12)" }}>
          <div
            className="store-container py-3 md:py-4 flex flex-col sm:flex-row items-center justify-between gap-2 md:gap-3 text-xs text-center md:text-left"
            style={{ color: "var(--text-on-brand-muted)" }}
          >
            <p className="md:hidden font-medium" style={{ color: "var(--brand-primary)" }}>
              {storeName}
            </p>
            <p className="hidden md:block">© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
            <p className="hidden sm:block">{welcomeMsg}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ShopLayout;
