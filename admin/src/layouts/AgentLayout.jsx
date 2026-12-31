import React from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { ArrowRightOnRectangleIcon, MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { useAdminIdleTimeout } from "@/hooks/useAdminIdleTimeout.js";
import { useThemePreferences } from "@/hooks/useThemePreferences.js";
import { useUserStore } from "@/stores/userStore.js";

/** The frame around the pages of a shipping agent: one list, one order. */
export default function AgentLayout() {
  const navigate = useNavigate();
  const name = useUserStore((s) => s.user?.name);
  const signOut = useUserStore((s) => s.signOut);
  const { darkMode, toggleDark } = useThemePreferences();
  const leave = React.useCallback(async () => {
    await signOut();
    navigate("/", { replace: true });
  }, [navigate, signOut]);
  useAdminIdleTimeout({ enabled: true, onIdle: () => void leave() });

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <header className="sticky top-0 z-20 border-b bg-white dark:bg-neutral-900" style={{ borderColor: "var(--line)" }}>
        <div className="mx-auto flex h-16 max-w-4xl items-center gap-3 px-4">
          <Link to="/agent" className="flex min-w-0 flex-1 items-center gap-3">
            <img src="/icon01.png" alt="" className="h-10 w-10 object-contain" />
            <span className="min-w-0"><span className="block truncate font-bold">{name}</span><span className="block text-sm text-zinc-500">Shipping for Alladin</span></span>
          </Link>
          <button type="button" onClick={toggleDark} className="admin-icon-btn" aria-label={darkMode ? "Light colours" : "Dark colours"}>{darkMode ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}</button>
          <button type="button" onClick={() => void leave()} className="admin-icon-btn" aria-label="Sign out"><ArrowRightOnRectangleIcon className="h-5 w-5" /></button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6"><Outlet /></main>
    </div>
  );
}
