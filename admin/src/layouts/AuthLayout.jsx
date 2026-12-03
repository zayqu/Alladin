import React from "react";
import { Outlet } from "react-router-dom";
import { useThemePreferences } from "@/hooks/useThemePreferences.js";

const AuthLayout = () => {
  const { darkMode, toggleDark } = useThemePreferences();

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="h-screen bg-neutral-100 text-neutral-900 transition-colors duration-200 dark:bg-neutral-950 dark:text-neutral-100 flex items-center justify-center p-4">
        <div className="w-full">
          <Outlet context={{ darkMode, setDarkMode: toggleDark, toggleDark }} />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
