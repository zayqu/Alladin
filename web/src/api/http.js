import axios from "axios";
import { useUserStore } from "@/stores/userStore.js";

const api = axios.create({
  /** Empty in dev → relative /api/... uses Vite proxy; prod → full origin from .env.production */
  baseURL: import.meta.env.VITE_API_URL ?? "",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = useUserStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
