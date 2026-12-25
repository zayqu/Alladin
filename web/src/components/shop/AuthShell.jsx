import React from "react";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { Link } from "react-router-dom";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import ThemeToggleButton from "@/components/shop/ThemeToggleButton.jsx";
import StoreLogo from "@/components/shop/StoreLogo.jsx";

export default function AuthShell({ title, subtitle, children, footer }) {
  // These pages can be the first one opened, so ask here for the visitor's country (phone code).
  const fetchCurrencies = useCurrencyStore((s) => s.fetchCurrencies);
  React.useEffect(() => {
    if (!useCurrencyStore.getState().country) void fetchCurrencies();
  }, [fetchCurrencies]);

  const brand = useStoreThemeStore((s) => s.brand);

  const storeName = brand.store_name || "Alladin";

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 xl:p-14 store-brand-band">
        <div>
          <Link to="/" className="inline-flex items-center gap-3">
            <StoreLogo className="h-11 w-11 object-contain" fallback="/icon01.png" />
            <span className="text-xl font-bold">{storeName}</span>
          </Link>
          <p className="mt-10 text-3xl font-bold leading-tight max-w-md">
            Your account for orders, wishlist, and checkout across web and mobile.
          </p>
          <p className="mt-4 text-sm max-w-sm leading-relaxed" style={{ color: "var(--text-on-brand-muted)" }}>
            {brand.tagline}
          </p>
        </div>
        <p className="text-xs" style={{ color: "var(--text-on-brand-muted)" }}>
          {brand.welcome_message}
        </p>
      </div>

      <div className="flex flex-col min-h-screen" style={{ background: "var(--bg-base)" }}>
        <div
          className="flex items-center justify-between px-4 py-4 lg:px-8 border-b lg:border-0"
          style={{ borderColor: "var(--border)" }}
        >
          <Link to="/" className="lg:hidden flex items-center gap-2">
            <StoreLogo className="h-9 w-9 object-contain" fallback="/icon01.png" />
            <span className="font-bold">{storeName}</span>
          </Link>
          <Link to="/" className="hidden lg:inline text-sm hover:underline" style={{ color: "var(--text-muted)" }}>
            ← Back to shop
          </Link>
          <ThemeToggleButton className="btn-outline p-2.5" iconClassName="w-5 h-5" />
        </div>

        <div className="flex-1 flex items-center justify-center px-4 py-6 sm:py-8 lg:py-12">
          <div className="auth-shell-content">
            <div className="mb-6 sm:mb-8">
              <h1 className="store-page-title text-xl sm:text-2xl">{title}</h1>
              {subtitle ? (
                <p className="text-sm mt-2" style={{ color: "var(--text-muted)" }}>
                  {subtitle}
                </p>
              ) : null}
            </div>
            {children}
            {footer ? <div className="mt-6">{footer}</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
