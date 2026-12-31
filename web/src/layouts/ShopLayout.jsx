import React from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { usePagePosition } from "@/hooks/usePagePosition.js";
import {
  ShoppingCartIcon,
  BellIcon,
  UserIcon,
  ChatBubbleLeftEllipsisIcon,
  HeartIcon,
  GlobeAltIcon,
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
import BusinessDetails from "@/components/shop/BusinessDetails.jsx";
import StoreNotice from "@/components/shop/StoreNotice.jsx";
import { ORDERS_PAUSED } from "@shared/storefrontLabels.js";
import AppLinks from "@/components/shop/AppLinks.jsx";
import { useUnreadStore } from "@/stores/unreadStore.js";
import BannerPlacementStrip from "@/components/shop/BannerPlacementStrip.jsx";
import BannerPopup from "@/components/shop/BannerPopup.jsx";
import PrivacyPolicyGate from "@/components/shop/PrivacyPolicyGate.jsx";
import { useBanners } from "@/hooks/useBanners.js";
import { BANNER_PLACEMENTS } from "@/constants/bannerPlacements.js";
import { LANGUAGES } from "@shared/i18n/languages.js";
import { language } from "@shared/i18n/translate.js";
import { chooseLanguage } from "@/i18n/language.js";
import { TERMS } from "@shared/help.js";

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold" style={{ background: "var(--brand-primary)", color: "var(--btn-on-primary)" }}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

const SHOPPING = /^\/($|products|categories|brands|cart|photo-search|account\/wishlist)/;

const ShopLayout = () => {
  const isAuthenticated = useUserStore((s) => !!s.token);
  const cartItemCount = useCartStore(selectCartItemCount);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const wishlistCount = useWishlistStore(selectWishlistCount);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const clearWishlist = useWishlistStore((s) => s.clearWishlist);
  const token = useUserStore((s) => s.token);
  const unread = useUnreadStore((s) => s.unread);
  const notices = useUnreadStore((s) => s.notices);
  const { pathname } = useLocation();
  const currencies = useCurrencyStore((s) => s.list);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const setSelectedCurrencyId = useCurrencyStore((s) => s.setSelectedCurrencyId);
  const fetchCurrencies = useCurrencyStore((s) => s.fetchCurrencies);
  const brand = useStoreThemeStore((s) => s.brand);
  const { banners: footerBanners } = useBanners(BANNER_PLACEMENTS.FOOTER);

  const storeName = brand.store_name || "Alladin";
  const welcomeMsg = brand.welcome_message;
  const changeCurrency = (event) => setSelectedCurrencyId(event.target.value);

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

  // New messages: looked for on each page the customer opens and when they come back to this window.
  React.useEffect(() => {
    const { check, clear } = useUnreadStore.getState();
    if (!token) return clear();
    void check();
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, [token, pathname]);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}>
      <a href="#content" className="skip-link">Skip to the page</a>
      <Toaster position="top-right" />
      <BannerPopup />
      <PrivacyPolicyGate />
      <PhotoSearchDialog />

      {/* Main header — compact on mobile */}
      <header className="border-b sticky top-0 z-50" style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}>
        <div className="store-container store-header-mobile flex items-center gap-2 md:gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label={`Home, ${storeName}`}>
            <StoreLogo className="h-9 w-9 object-contain" />
            <span className="text-xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>{storeName}</span>
          </Link>

          <nav className="hidden lg:block" aria-label="Main">
            <ul className="flex items-center">
              <li><Link to="/products" className="store-nav-link">Shop</Link></li>
              <NavCategoriesMenu />
              <li><Link to="/account/orders" className="store-nav-link">Orders</Link></li>
            </ul>
          </nav>

          <ShopSearchWithSuggestions className="hidden flex-1 md:block" />

          <div className="ml-auto flex shrink-0 items-center">
            <label className="store-header-language" title="Language">
              <GlobeAltIcon className="h-5 w-5" aria-hidden />
              <select value={language()} onChange={(event) => chooseLanguage(event.target.value)} aria-label="Language">
                {LANGUAGES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
              </select>
            </label>
            {currencies.length > 1 && (
              <label className="flex items-center" title="Currency">
                <select value={selectedCurrencyId ?? ""} onChange={changeCurrency} className="store-header-currency" aria-label="Currency">
                  {currencies.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
                </select>
              </label>
            )}
            <Link to="/account/wishlist" className="relative p-2.5 max-[379px]:px-2 lg:hidden" aria-label="Wishlist">
              <HeartIcon className="h-6 w-6" />
              <CountBadge count={isAuthenticated ? wishlistCount : 0} />
            </Link>
            <Link to="/account/notifications" className="relative p-2.5 max-[379px]:px-2" aria-label={notices ? `Notifications, ${notices} new` : "Notifications"}>
              <BellIcon className="h-6 w-6" />
              <CountBadge count={isAuthenticated ? notices : 0} />
            </Link>
            <Link to="/account/messages" className="relative p-2.5 max-[379px]:px-2" aria-label={unread ? `Messages, ${unread} new` : "Messages"}>
              <ChatBubbleLeftEllipsisIcon className="h-6 w-6" />
              <CountBadge count={isAuthenticated ? unread : 0} />
            </Link>
            <Link to="/account/profile" className="hidden p-2.5 lg:block" aria-label="Account">
              <UserIcon className="h-6 w-6" />
            </Link>
            <Link to="/cart" className="relative hidden p-2.5 lg:block" aria-label="Cart">
              <ShoppingCartIcon className="h-6 w-6" />
              <CountBadge count={cartItemCount} />
            </Link>
          </div>
        </div>

        {/* On a phone the search stands only where products are: it finds products, not orders or messages. */}
        {SHOPPING.test(pathname) ? (
          <div className="store-container store-header-mobile-tools flex items-center gap-1.5 md:hidden">
            <ShopSearchWithSuggestions className="flex-1 min-w-0" />
          </div>
        ) : null}
      </header>

      <main id="content" tabIndex={-1} className="flex-1 store-container store-main-with-mobile-nav md:py-8">
        {brand.orders_paused ? <StoreNotice className="mb-6">{ORDERS_PAUSED}</StoreNotice> : null}
        <Outlet />
      </main>

      <ShopMobileNav />

      {/* On a phone there is no footer, as in the app: its links stand on the Account page. */}
      <footer className="store-footer hidden lg:block">
        <div className="store-container py-8 md:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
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
              <li><Link to="/account/wishlist">Wishlist</Link></li>
              <li><Link to="/cart">Cart</Link></li>
              <li>
                <Link to="/account/profile">{isAuthenticated ? "Profile" : "Sign in"}</Link>
              </li>
              <li><Link to="/privacy-policy">Privacy policy</Link></li>
              {brand.has_terms ? <li><Link to="/terms">{TERMS.title}</Link></li> : null}
            </ul>
          </div>
          <div>
            <p className="font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
              Support
            </p>
            <p className="leading-relaxed">
              Questions about a product or an order?
            </p>
            <p className="mt-2 flex gap-4"><Link to="/account/messages/general" className="py-1 font-semibold underline underline-offset-4">Write to us</Link><Link to="/help" className="py-1 underline underline-offset-4">Help</Link>{brand.has_returns_policy ? <Link to="/returns" className="py-1 underline underline-offset-4">Returns</Link> : null}</p>
            <AppLinks className="mt-2" />
            <BusinessDetails className="mt-3" />
          </div>
        </div>
        {footerBanners.length > 0 ? (
          <div className="store-container pt-6 pb-2">
            <BannerPlacementStrip banners={footerBanners} variant="footer" />
          </div>
        ) : null}
        <div className="border-t md:border-t" style={{ borderColor: "var(--border)" }}>
          <div
            className="store-container py-3 md:py-4 flex flex-col sm:flex-row items-center justify-between gap-2 md:gap-3 text-xs text-center md:text-left"
           
          >
            <ThemeToggleButton className="p-2.5" />
            <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
            <p>{welcomeMsg}</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ShopLayout;
