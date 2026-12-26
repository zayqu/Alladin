import React from "react";
import { useUserStore } from "../stores/userStore";

/**
 * Redirects to Login when the screen requires auth (mirrors web RequireAuth).
 * Returns true when the user may view protected content.
 */
export function useRequireAuth(navigation, { nextScreen, nextParams, redirect = true } = {}) {
  const token = useUserStore((s) => s.token);

  React.useEffect(() => {
    if (!token && redirect) {
      navigation.replace(
        "Login",
        nextScreen
          ? { next: nextScreen, checkoutParams: nextParams }
          : undefined
      );
    }
  }, [token, navigation, nextScreen, nextParams, redirect]);

  return !!token;
}
