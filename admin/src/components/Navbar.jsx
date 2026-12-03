import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bars3Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useCurrencyStore } from "@/stores/currencyStore.js";

const getRouteName = (pathname) => {
  const segments = pathname.split("/").filter(Boolean);
  if (!segments.length) return "Dashboard";
  if (segments[0] === "dashboard") return "Dashboard";
  return segments[segments.length - 1]
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const Navbar = ({
  onToggleMobileSidebar,
  onToggleSidebarCollapse,
  sidebarCollapsed = false,
  onLogout,
  onToggleDarkMode,
  darkMode,
}) => {
  const location = useLocation();
  const dropdownRef = React.useRef(null);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = React.useState(false);

  const currencies = useCurrencyStore((s) => s.list);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const setSelectedCurrencyId = useCurrencyStore((s) => s.setSelectedCurrencyId);
  const fetchCurrencies = useCurrencyStore((s) => s.fetchCurrencies);

  React.useEffect(() => {
    if (!currencies.length) {
      void fetchCurrencies();
    }
  }, [currencies.length, fetchCurrencies]);

  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsUserDropdownOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/90 backdrop-blur-md dark:border-gray-700/80 dark:bg-gray-900/90">
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          {/* Mobile: open drawer */}
          <button
            onClick={onToggleMobileSidebar}
            className="shrink-0 rounded-xl p-2 text-gray-500 transition-colors hover:bg-gray-100 focus:outline-none dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
            type="button"
            aria-label="Open menu"
          >
            <Bars3Icon className="h-6 w-6" />
          </button>

          {/* Desktop: collapse / expand sidebar */}
          {onToggleSidebarCollapse ? (
            <button
              onClick={onToggleSidebarCollapse}
              className="hidden shrink-0 rounded-xl p-2 text-gray-500 transition-colors hover:bg-gray-100 focus:outline-none dark:text-gray-300 dark:hover:bg-gray-800 md:inline-flex"
              type="button"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <ChevronRightIcon className="h-5 w-5" />
              ) : (
                <ChevronLeftIcon className="h-5 w-5" />
              )}
            </button>
          ) : null}

          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--admin-accent)" }}>
              Alladin Admin
            </p>
            <h1 className="truncate text-lg font-semibold text-gray-900 dark:text-white sm:text-xl">
              {getRouteName(location.pathname)}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <label className="hidden items-center gap-2 text-sm text-gray-600 dark:text-gray-300 sm:flex">
            <span className="whitespace-nowrap">Currency</span>
            <select
              value={selectedCurrencyId ?? ""}
              onChange={(e) => setSelectedCurrencyId(Number(e.target.value))}
              className="admin-select min-w-[7rem]"
            >
              {currencies.length === 0 ? (
                <option value="">…</option>
              ) : (
                currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} ({c.symbol})
                  </option>
                ))
              )}
            </select>
          </label>

          <button
            onClick={onToggleDarkMode}
            className="rounded-full bg-gray-100 p-2.5 shadow-inner transition-colors hover:bg-gray-200 focus:outline-none dark:bg-gray-800 dark:hover:bg-gray-700"
            aria-label="Toggle dark mode"
            type="button"
          >
            {darkMode ? (
              <svg className="h-5 w-5 text-yellow-300" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" />
              </svg>
            ) : (
              <svg className="h-5 w-5 text-gray-700 dark:text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsUserDropdownOpen((current) => !current)}
              className="flex items-center focus:outline-none"
              aria-label="User menu"
              type="button"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="size-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
              </svg>
            </button>

            {isUserDropdownOpen && (
              <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-gray-100 bg-white py-1 shadow-xl dark:border-gray-700 dark:bg-gray-800">
                <Link
                  to="/profile"
                  onClick={() => setIsUserDropdownOpen(false)}
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Profile
                </Link>
                <button
                  onClick={() => {
                    setIsUserDropdownOpen(false);
                    onLogout();
                  }}
                  className="block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                  type="button"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
