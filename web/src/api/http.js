import axios from "axios";
import { takeAnswer } from "@/api/pageData.js";
import { settledLanguage } from "@shared/i18n/translate.js";
import { useUserStore } from "@/stores/userStore.js";

const api = axios.create({
  /** Empty in dev → relative /api/... uses Vite proxy; prod → full origin from .env.production */
  baseURL: import.meta.env.VITE_API_URL ?? "",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// What came with the first page does not have to be asked for again.
api.interceptors.request.use((config) => {
  const answer = config.method === "get" ? takeAnswer(config.url, config.params) : undefined;
  if (answer) config.adapter = async () => ({ data: answer, status: 200, statusText: "OK", headers: {}, config });
  return config;
});

api.interceptors.request.use((config) => {
  const token = useUserStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    // Kept with the account: emails come in this language.
    config.headers["X-Language"] = settledLanguage();
  }
  return config;
});

// The server no longer accepts this sign-in: sign out here too, instead of showing empty pages.
api.interceptors.response.use(undefined, (error) => {
  const token = useUserStore.getState().token;
  if (token && error.response?.status === 401 && error.config?.headers?.Authorization === `Bearer ${token}`) {
    useUserStore.setState({ user: null, token: null });
  }
  return Promise.reject(error);
});

export default api;
