import React from "react";
import { Outlet, Link } from "react-router-dom";
import { usePagePosition } from "@/hooks/usePagePosition.js";
import {
  ShoppingCartIcon,
  UserIcon,
  HeartIcon,
  MapPinIcon,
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
import ShopSearchWithSuggestions from "@/components/shop/ShopSearchWithSuggestions.jsx";
import PhotoSearchDialog from "@/components/shop/PhotoSearchDialog.jsx";
import StoreLogo from "@/components/shop/StoreLogo.jsx";
import AppLinks from "@/components/shop/AppLinks.jsx";
import SupportContact from "@/components/shop/SupportContact.jsx";
import BannerPlacementStrip from "@/components/shop/BannerPlacementStrip.jsx";
import BannerPopup from "@/components/shop/BannerPopup.jsx";
import PrivacyPolicyGate from "@/components/shop/PrivacyPolicyGate.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold" style={{ background: "var(--brand-primary)", color: "var(--btn-on-primary)" }}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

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
  const welcomeMsg = brand.welcome_message;
  const currencyPreference = currencies.find((currency) => String(currency.id) === String(preferredCurrencyId))?.id ?? "";
  const currencyCode = currencies.find((currency) => currency.id === selectedCurrencyId)?.code;
  const automaticLabel = currencyCode && currencyPreference === "" ? `${currencyCode} (auto)` : "Automatic";
  const changeCurrency = (event) => setSelectedCurrencyId(event.target.value || null);

  usePagePosition();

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
      <PhotoSearchDialog />

      {/* Main header — compact on mobile */}
      <header className="border-b sticky top-0 z-50" style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}>
        <div className="store-container store-header-mobile flex items-center gap-2 md:gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label={`${storeName} home`}>
            <StoreLogo className="h-9 w-9 object-contain" />
            <span className="text-xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>{storeName}</span>
          </Link>

          <nav className="hidden lg:block" aria-label="Main">
            <ul className="flex items-center">
              <li><Link to="/products" className="store-nav-link">Shop</Link></li>
              <NavCategoriesMenu />
              <li><Link to={isAuthenticated ? "/account/orders" : "/auth/login"} className="store-nav-link">Orders</Link></li>
            </ul>
          </nav>

          <ShopSearchWithSuggestions className="hidden flex-1 md:block" />

          <div className="ml-auto flex shrink-0 items-center">
            {currencies.length > 1 && (
              <label className="flex items-center" title="Currency">
                <MapPinIcon className="h-5 w-5" aria-hidden />
                <select value={currencyPreference} onChange={changeCurrency} className="store-header-currency" aria-label="Currency">
                  <option value="">{automaticLabel}</option>
                  {currencies.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
                </select>
              </label>
            )}
            <Link to={isAuthenticated ? "/account/wishlist" : "/auth/login"} className="relative p-2.5 md:hidden" aria-label="Wishlist">
              <HeartIcon className="h-6 w-6" />
              <CountBadge count={isAuthenticated ? wishlistCount : 0} />
            </Link>
            <Link to={isAuthenticated ? "/account/profile" : "/auth/login"} className="hidden p-2.5 md:block" aria-label="Account">
              <UserIcon className="h-6 w-6" />
            </Link>
            <Link to="/cart" className="relative hidden p-2.5 md:block" aria-label="Cart">
              <ShoppingCartIcon className="h-6 w-6" />
              <CountBadge count={cartItemCount} />
            </Link>
          </div>
        </div>

        {/* Mobile search only — hidden from md up */}
        <div className="store-container store-header-mobile-tools flex items-center gap-1.5 md:hidden">
          <ShopSearchWithSuggestions className="flex-1 min-w-0" />
        </div>
      </header>

      <main className="flex-1 store-container store-main-with-mobile-nav md:py-8">
        <Outlet />
      </main>

      <ShopMobileNav />

      {/* Footer — compact on mobile (tabs handle primary navigation) */}
      <footer className="store-footer store-footer-with-mobile-nav">
        <div className="store-container py-8 md:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm hidden md:grid">
          <div>
            <p className="font-bold text-lg mb-3" style={{ color: "var(--text-primary)" }}>{storeName}</p>
            <p className="leading-relaxed">
              {brand.tagline}
            </p>
          </div>
          <div>
            <p className="font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
              Shop
            </p>
            <ul className="space-y-2">
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/categories">Categories</Link></li>
              <li><Link to="/brands">Brands</Link></li>
              <li><Link to="/products?sort=new">New arrivals</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
              Account
            </p>
            <ul className="space-y-2">
              <li><Link to="/account/orders">My Orders</Link></li>
              <li><Link to={isAuthenticated ? "/account/wishlist" : "/auth/login"}>Wishlist</Link></li>
              <li><Link to="/cart">Cart</Link></li>
              <li>
                <Link to={isAuthenticated ? "/account/profile" : "/auth/login"}>{isAuthenticated ? "Profile" : "Sign in"}</Link>
              </li>
              <li><Link to="/privacy-policy">Privacy Policy</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
              Support
            </p>
            <p className="leading-relaxed">
              Questions about a product or an order?
            </p>
            <SupportContact className="mt-2" />
            <AppLinks className="mt-2" />
          </div>
        </div>
        {footerBanners.length > 0 ? (
          <div className="store-container pt-6 pb-2 hidden md:block">
            <BannerPlacementStrip banners={footerBanners} variant="footer" />
          </div>
        ) : null}
        <div className="border-t md:border-t" style={{ borderColor: "var(--border)" }}>
          <div
            className="store-container py-3 md:py-4 flex flex-col sm:flex-row items-center justify-between gap-2 md:gap-3 text-xs text-center md:text-left"
           
          >
            <ThemeToggleButton className="p-2.5" />
            <p className="hidden md:block">© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
            <SupportContact className="justify-center text-sm md:hidden" />
            <AppLinks className="justify-center text-sm md:hidden" />
            <p>{welcomeMsg}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ShopLayout;
