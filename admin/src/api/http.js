import axios from "axios";
import toast from "react-hot-toast";
import { useUserStore } from "@/stores/userStore";
import { usePermissionStore } from "@/stores/permissionStore";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = useUserStore.getState().token;
  if (token && token !== "dummy-frontend-token") {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let handlingUnauthorized = false;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const requestUrl = String(error.config?.url ?? "");

    if (status === 403 && requestUrl.includes("/api/v1/admin/")) {
      void usePermissionStore.getState().refreshPermissions();
    }

    if (status === 401 && !handlingUnauthorized && !requestUrl.includes("adminSignin")) {
      handlingUnauthorized = true;
      try {
        await useUserStore.getState().signOut();
      } catch {
        useUserStore.setState({ user: null, token: null });
        delete axios.defaults.headers.common["Authorization"];
      }
      sessionStorage.setItem("alladin-admin-return-to", window.location.pathname);
      toast.error("Your session expired. Please sign in again.");
      if (window.location.pathname !== "/") {
        window.location.href = "/";
      }
      handlingUnauthorized = false;
    }

    return Promise.reject(error);
  }
);

export default api;
