import axios from "axios";
import { API_BASE_URL } from "../constants/config";

// eslint-disable-next-line import/no-named-as-default-member -- axios factory on default export
const http = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

http.interceptors.request.use((config) => {
  try {
    // Lazy require avoids http <-> userStore circular import at startup.
    const { useUserStore } = require("../stores/userStore");
    const token = useUserStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    /* store not ready yet */
  }
  return config;
});

export default http;
