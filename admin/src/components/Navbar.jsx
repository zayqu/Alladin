import React from "react";
import { Link } from "react-router-dom";
import { Bars3Icon, MoonIcon, SunIcon, UserCircleIcon } from "@heroicons/react/24/outline";
import { useCurrencyStore } from "@/stores/currencyStore.js";

const Navbar = ({
  onToggleMobileSidebar,
  onToggleSidebarCollapse,
  sidebarCollapsed = false,
  onLogout,
  onToggleDarkMode,
  darkMode,
}) => {
  const dropdownRef = React.useRef(null);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = React.useState(false);

  const currencies = useCurrencyStore((s) => s.list);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const setSelectedCurrencyId = useCurrencyStore((s) => s.setSelectedCurrencyId);
  const defaultCurrency = useCurrencyStore((s) => s.defaultCurrency);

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
    <header className="sticky top-0 z-20" style={{ background: "var(--surface)", borderBottom: "1px solid var(--line)" }}>
      <div className="flex items-center justify-between h-16 px-3 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          {/* Mobile: open drawer */}
          <button
            onClick={onToggleMobileSidebar}
            className="admin-icon-btn md:hidden"
            type="button"
            aria-label="Open menu"
          >
            <Bars3Icon className="h-6 w-6" />
          </button>

          {/* Desktop: collapse / expand sidebar */}
          {onToggleSidebarCollapse ? (
            <button
              onClick={onToggleSidebarCollapse}
              className="admin-icon-btn !hidden md:!inline-flex"
              type="button"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
          ) : null}

        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <label className="hidden items-center gap-2 text-sm text-zinc-500 sm:flex">
            <span className="whitespace-nowrap">Show prices in</span>
            <select
              value={selectedCurrencyId ?? ""}
              onChange={(e) => setSelectedCurrencyId(e.target.value ? Number(e.target.value) : null)}
              className="admin-select min-w-[7rem]"
            >
              <option value="">Store default{defaultCurrency ? ` (${defaultCurrency.code})` : ""}</option>
              {currencies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </label>

          <button
            onClick={onToggleDarkMode}
            className="admin-icon-btn"
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            type="button"
          >
            {darkMode ? <SunIcon className="h-6 w-6" /> : <MoonIcon className="h-6 w-6" />}
          </button>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsUserDropdownOpen((current) => !current)}
              className="admin-icon-btn"
              aria-label="User menu"
              type="button"
            >
              <UserCircleIcon className="h-6 w-6" />
            </button>

            {isUserDropdownOpen && (
              <div className="admin-tile absolute right-0 z-50 mt-2 w-52 p-1.5 shadow-xl">
                <Link
                  to="/profile"
                  onClick={() => setIsUserDropdownOpen(false)}
                  className="admin-nav"
                >
                  Profile
                </Link>
                <button
                  onClick={() => {
                    setIsUserDropdownOpen(false);
                    onLogout();
                  }}
                  className="admin-nav"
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
