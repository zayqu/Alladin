import React from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar.jsx";
import Sidebar from "@/components/Sidebar.jsx";
import { useUserStore } from "@/stores/userStore.js";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { useThemePreferences } from "@/hooks/useThemePreferences.js";
import { usePermissionStore } from "@/stores/permissionStore.js";
import { useLayoutStore } from "@/stores/layoutStore.js";
import toast from "react-hot-toast";
import { useTableCards } from "@/hooks/useTableCards.js";
import { useAdminIdleTimeout } from "@/hooks/useAdminIdleTimeout.js";
import { usePhotoReader } from "@/hooks/usePhotoReader.js";

const MainLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const signOut = useUserStore((state) => state.signOut);
  const user = useUserStore((state) => state.user);
  const token = useUserStore((state) => state.token);
  const fetchMyPermissions = usePermissionStore((s) => s.fetchMyPermissions);
  const sidebarCollapsed = useLayoutStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useLayoutStore((s) => s.toggleSidebarCollapsed);
  const mainRef = React.useRef(null);
  useTableCards(mainRef);
  usePhotoReader();
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
  const { darkMode, toggleDark: toggleDarkMode } = useThemePreferences();

  React.useEffect(() => {
    if (token) {
      void fetchMyPermissions();
    }
  }, [token, fetchMyPermissions]);

  React.useEffect(() => {
    if (!token || !usePermissionStore.getState().loaded) return;
    void usePermissionStore.getState().refreshPermissions();
  }, [location.pathname, token]);

  React.useEffect(() => {
    if (!token) return;
    const onFocus = () => {
      void usePermissionStore.getState().refreshPermissions();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [token]);

  React.useEffect(() => {
    if (!token) return;
    const interval = window.setInterval(() => {
      void usePermissionStore.getState().refreshPermissions();
    }, 15000);
    return () => window.clearInterval(interval);
  }, [token]);

  React.useEffect(() => {
    setMobileSidebarOpen(false);
    const denied = location.state?.accessDenied;
    if (denied) {
      const label = denied === "add" ? "add records" : denied === "edit" ? "edit records" : denied;
      toast.error(`You don't have permission to ${label} on this page.`);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  React.useEffect(() => {
    void useCurrencyStore.getState().fetchCurrencies();
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  const handleIdleLogout = React.useCallback(async () => {
    await signOut();
    sessionStorage.setItem("alladin-admin-return-to", window.location.pathname);
    toast.error("You were signed out because the admin was not used for a while.");
    navigate("/", { replace: true });
  }, [navigate, signOut]);

  useAdminIdleTimeout({
    enabled: !!token,
    onIdle: () => {
      void handleIdleLogout();
    },
  });

  return (
    <div className="flex h-screen bg-neutral-100 text-neutral-900 transition-colors duration-200 dark:bg-neutral-950 dark:text-neutral-100">
      {mobileSidebarOpen && (
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          aria-label="Close sidebar"
        />
      )}

      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col transition-all duration-300">
        <Navbar
          user={user}
          sidebarCollapsed={sidebarCollapsed}
          onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
          onToggleSidebarCollapse={toggleSidebarCollapsed}
          onLogout={handleLogout}
          onToggleDarkMode={toggleDarkMode}
          darkMode={darkMode}
        />

        <main ref={mainRef} className="flex-1 overflow-y-auto bg-neutral-100 focus:outline-none dark:bg-neutral-950">
          <div className="mx-auto max-w-[88rem] p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
