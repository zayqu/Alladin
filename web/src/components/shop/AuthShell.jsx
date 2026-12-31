import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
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

  usePageHead(title, { noindex: true });

  const brand = useStoreThemeStore((s) => s.brand);

  const storeName = brand.store_name || "Alladin";

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg-base)" }}>
      <div className="flex items-center justify-between px-4 py-3 md:px-8">
        <Link to="/" className="store-nav-link">← Back to shop</Link>
        <ThemeToggleButton className="p-2.5" />
      </div>

      <main className="flex-1 flex flex-col items-center px-4 pt-4 pb-10 md:justify-center">
        <div className="auth-shell-content md:rounded-xl md:bg-[var(--bg-elevated)] md:p-10">
          <div className="mb-6 text-center">
            <Link to="/" aria-label={`Home, ${storeName}`} className="inline-block">
              <StoreLogo className="h-16 w-16 object-contain" fallback="/icon01.png" />
            </Link>
            <h1 className="store-page-title mt-4">{title}</h1>
            {subtitle ? (
              <p className="mt-2" style={{ color: "var(--text-muted)" }}>{subtitle}</p>
            ) : null}
          </div>
          {children}
          {footer ? <div className="mt-6">{footer}</div> : null}
        </div>
      </main>

      <p className="pb-6 text-center text-sm">
        <Link to="/privacy-policy" className="hover:underline" style={{ color: "var(--text-muted)" }}>Privacy policy</Link>
      </p>
    </div>
  );
}
