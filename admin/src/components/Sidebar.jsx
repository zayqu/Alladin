import React from "react";
import { createPortal } from "react-dom";
import * as Icons from "@heroicons/react/24/outline";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowRightOnRectangleIcon,
} from "@heroicons/react/24/outline";
import { Link, NavLink, useLocation } from "react-router-dom";
import { usePermissions } from "@/hooks/permission.js";

const resolveIcon = (name) => (name ? Icons[name] ?? null : null);

const navActive =
  "border border-white/10 bg-white/10 text-white shadow-sm";
const navIdle = "text-zinc-300 hover:bg-white/5 hover:text-white";
const subActive = "border border-white/10 bg-white/5 text-white";
const subIdle = "text-zinc-400 hover:bg-white/5 hover:text-white";

/** Tooltip shown to the right when sidebar is collapsed. */
const CollapsedTip = ({ label }) => (
  <span
    className="pointer-events-none absolute left-[calc(100%+0.5rem)] top-1/2 z-[70] -translate-y-1/2 whitespace-nowrap rounded-md border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover/item:opacity-100"
    role="tooltip"
  >
    {label}
  </span>
);

/** Flyout submenu panel when sidebar is collapsed (fixed so it is not clipped). */
const CollapsedFlyoutPanel = ({ flyout, onClose, onKeepOpen, onScheduleClose }) => {
  if (!flyout) return null;

  return createPortal(
    <div
      className="fixed z-[100] min-w-[11.5rem] overflow-hidden rounded-lg border border-white/10 py-1.5 shadow-2xl"
      style={{ left: "4.75rem", top: flyout.top, background: "var(--admin-sidebar)" }}
      onMouseEnter={onKeepOpen}
      onMouseLeave={onScheduleClose}
    >
      <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {flyout.title}
      </p>
      <div className="space-y-0.5 px-1">
        {flyout.submenus.map((sub) => {
          const SubIcon = resolveIcon(sub.icon);
          const active =
            flyout.pathname === sub.path || flyout.pathname.startsWith(`${sub.path}/`);

          return (
            <NavLink
              key={sub.code}
              to={sub.path}
              onClick={onClose}
              className={`flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                active ? subActive : subIdle
              }`}
            >
              {SubIcon ? <SubIcon className="mr-2.5 h-4 w-4 shrink-0 opacity-80" /> : null}
              {sub.name}
            </NavLink>
          );
        })}
      </div>
    </div>,
    document.body
  );
};

const Sidebar = ({
  collapsed = false,
  mobileOpen = false,
  onToggleCollapse,
  onMobileClose,
  onLogout,
}) => {
  const location = useLocation();
  const { menus, isLoading } = usePermissions();
  const [activeDropdown, setActiveDropdown] = React.useState(null);
  const [hoverMenu, setHoverMenu] = React.useState(null);
  const [flyout, setFlyout] = React.useState(null);
  const hoverTimer = React.useRef(null);
  const [isDesktop, setIsDesktop] = React.useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches
  );

  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const iconOnly = collapsed && isDesktop;

  React.useEffect(() => {
    const match = menus.find((m) =>
      (m.submenus ?? []).some((s) => location.pathname.startsWith(s.path))
    );
    if (match) setActiveDropdown(match.code);
  }, [location.pathname, menus]);

  React.useEffect(() => {
    if (iconOnly) setActiveDropdown(null);
    else setFlyout(null);
  }, [iconOnly]);

  React.useEffect(() => {
    setFlyout(null);
    setHoverMenu(null);
  }, [location.pathname]);

  const clearHoverTimer = () => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  const scheduleHoverClear = () => {
    clearHoverTimer();
    hoverTimer.current = setTimeout(() => {
      setHoverMenu(null);
      setFlyout(null);
    }, 120);
  };

  const openFlyout = (event, menu) => {
    clearHoverTimer();
    setHoverMenu(menu.code);
    const rect = event.currentTarget.getBoundingClientRect();
    setFlyout({
      code: menu.code,
      title: menu.name,
      top: rect.top,
      submenus: menu.submenus ?? [],
      pathname: location.pathname,
    });
  };

  const toggleDropdown = (id) => {
    setActiveDropdown((cur) => (cur === id ? null : id));
  };

  const widthClass = iconOnly ? "md:w-[4.5rem]" : "md:w-64";
  const mobileTransform = mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0";

  const itemPad = iconOnly ? "justify-center px-0 py-3" : "px-4 py-3";
  const iconClass = iconOnly ? "h-5 w-5 shrink-0" : "mr-3 h-5 w-5 shrink-0";

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 h-screen w-64 transform text-white shadow-xl transition-[width,transform] duration-300 ease-in-out md:relative md:overflow-visible ${widthClass} ${mobileTransform}`}
      style={{ background: "var(--admin-sidebar)" }}
    >
      <div className="flex h-full flex-col">
        {/* Header */}
        <div
          className={`flex items-center border-b border-white/10 p-4 ${
            iconOnly ? "md:justify-center md:px-2" : "justify-between"
          }`}
        >
          <Link
            to="/dashboard"
            onClick={onMobileClose}
            className={`flex items-center p-0.5 ${iconOnly ? "md:justify-center" : "space-x-2"}`}
            title="Alladin"
          >
            <img src="/logo.png" alt="Alladin" className="h-8 w-8 shrink-0 object-contain" />
            <span
              className={`whitespace-nowrap text-xl font-bold transition-opacity duration-200 ${
                iconOnly ? "md:hidden" : ""
              }`}
            >
              Alladin
            </span>
          </Link>
          <button
            onClick={onMobileClose}
            className="rounded-md p-1 transition-colors hover:bg-white/10 focus:outline-none md:hidden"
            type="button"
            aria-label="Close menu"
          >
            <ChevronLeftIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Nav */}
        <nav className={`flex-1 overflow-y-auto py-4 px-2 ${iconOnly ? "md:px-1.5" : ""}`}>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            </div>
          ) : (
            <div className="space-y-1">
              {menus.map((menu) => {
                const subs = menu.submenus ?? [];

                if (!subs.length) {
                  const Icon = resolveIcon(menu.icon);
                  const active = location.pathname === menu.path;

                  return (
                    <div key={menu.code} className={`group/item relative ${iconOnly ? "md:flex md:justify-center" : ""}`}>
                      <NavLink
                        to={menu.path}
                        onClick={onMobileClose}
                        title={iconOnly ? menu.name : undefined}
                        className={`mb-2 flex items-center rounded-md text-sm font-medium transition-colors duration-200 ${itemPad} ${
                          active ? navActive : navIdle
                        } ${iconOnly ? "md:w-full" : ""}`}
                      >
                        {Icon ? (
                          <Icon className={`${iconClass} opacity-90`} style={{ color: "var(--admin-accent)" }} />
                        ) : null}
                        <span className={iconOnly ? "md:hidden" : ""}>{menu.name}</span>
                      </NavLink>
                      {iconOnly ? <CollapsedTip label={menu.name} /> : null}
                    </div>
                  );
                }

                const MenuIcon = resolveIcon(menu.icon);
                const menuActive = subs.some(
                  (s) => location.pathname === s.path || location.pathname.startsWith(`${s.path}/`)
                );

                if (iconOnly) {
                  return (
                    <div
                      key={menu.code}
                      className="group/item relative md:flex md:justify-center"
                      onMouseEnter={(e) => openFlyout(e, menu)}
                      onMouseLeave={scheduleHoverClear}
                    >
                      <button
                        type="button"
                        title={menu.name}
                        className={`flex w-full items-center rounded-md text-sm font-medium transition-all duration-200 ${itemPad} ${
                          menuActive || hoverMenu === menu.code ? navActive : navIdle
                        } md:justify-center`}
                      >
                        {MenuIcon ? (
                          <MenuIcon className={`${iconClass} opacity-90`} style={{ color: "var(--admin-accent)" }} />
                        ) : null}
                      </button>
                      <CollapsedTip label={menu.name} />
                    </div>
                  );
                }

                return (
                  <div key={menu.code}>
                    <button
                      onClick={() => toggleDropdown(menu.code)}
                      className={`flex w-full items-center justify-between rounded-md text-sm font-medium transition-all duration-200 ${itemPad} ${
                        activeDropdown === menu.code ? navActive : navIdle
                      }`}
                      type="button"
                    >
                      <div className="flex items-center min-w-0">
                        {MenuIcon ? (
                          <MenuIcon className={`${iconClass} opacity-90`} style={{ color: "var(--admin-accent)" }} />
                        ) : null}
                        <span className="truncate">{menu.name}</span>
                      </div>
                      <svg
                        className={`h-4 w-4 shrink-0 opacity-70 transition-transform duration-200 ${
                          activeDropdown === menu.code ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {activeDropdown === menu.code && (
                      <div className="ml-4 mt-1 space-y-1 overflow-hidden border-l border-white/10 pl-2">
                        {subs.map((sub) => {
                          const SubIcon = resolveIcon(sub.icon);
                          const active =
                            location.pathname === sub.path ||
                            location.pathname.startsWith(`${sub.path}/`);

                          return (
                            <NavLink
                              key={sub.code}
                              to={sub.path}
                              onClick={onMobileClose}
                              className={`flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                                active ? subActive : subIdle
                              }`}
                            >
                              {SubIcon ? <SubIcon className="mr-3 h-4 w-4 opacity-80" /> : null}
                              {sub.name}
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* Footer: collapse + sign out */}
        <div className={`border-t border-white/10 space-y-2 ${iconOnly ? "md:p-2 p-4" : "p-4"}`}>
          {onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={iconOnly ? "Expand sidebar" : "Collapse sidebar"}
              className={`hidden md:flex w-full items-center rounded-md border border-white/10 bg-white/5 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white ${
                iconOnly ? "justify-center p-2.5" : "gap-2 px-3 py-2 text-xs font-medium"
              }`}
            >
              {iconOnly ? (
                <ChevronRightIcon className="h-5 w-5" style={{ color: "var(--admin-accent)" }} />
              ) : (
                <>
                  <ChevronLeftIcon className="h-4 w-4" style={{ color: "var(--admin-accent)" }} />
                  <span>Collapse menu</span>
                </>
              )}
            </button>
          ) : null}

          <div className={`group/item relative ${iconOnly ? "md:flex md:justify-center" : ""}`}>
            <button
              onClick={() => void onLogout()}
              title={iconOnly ? "Sign out" : undefined}
              className={`flex w-full cursor-pointer items-center rounded-md border border-white/10 bg-white/5 text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/10 hover:text-white ${
                iconOnly ? "md:justify-center md:p-2.5 gap-2 px-4 py-2.5" : "justify-center gap-2 px-4 py-2.5"
              }`}
              type="button"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5 shrink-0" />
              <span className={iconOnly ? "md:hidden" : ""}>Sign Out</span>
            </button>
            {iconOnly ? <CollapsedTip label="Sign out" /> : null}
          </div>
        </div>
      </div>

      <CollapsedFlyoutPanel
        flyout={iconOnly ? flyout : null}
        onClose={() => {
          setFlyout(null);
          setHoverMenu(null);
          onMobileClose?.();
        }}
        onKeepOpen={clearHoverTimer}
        onScheduleClose={scheduleHoverClear}
      />
    </aside>
  );
};

export default Sidebar;
