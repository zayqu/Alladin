import { Navigate, useLocation } from "react-router-dom";
import { useUserStore } from "@/stores/userStore.js";

export default function RequireAuth({ children }) {
  const isAuthenticated = useUserStore((s) => !!s.token);
  const location = useLocation();
  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/auth/login" state={{ from }} replace />;
  }
  return children;
}
