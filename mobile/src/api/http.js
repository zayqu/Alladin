import axios from "axios";
import { Platform } from "react-native";
import { API_BASE_URL, APP_VERSION } from "../constants/config";

const options = {
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
    // Tells the server this app shows its own "new version" message.
    ...(Platform.OS !== "web" && APP_VERSION ? { "X-App-Version": APP_VERSION } : {}),
  },
};

// eslint-disable-next-line import/no-named-as-default-member -- axios factory on default export
export const publicHttp = axios.create(options);
// eslint-disable-next-line import/no-named-as-default-member -- axios factory on default export
const http = axios.create(options);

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

// The server no longer accepts this sign-in: sign out here too, instead of showing empty pages.
http.interceptors.response.use(undefined, (error) => {
  const { useUserStore } = require("../stores/userStore");
  const token = useUserStore.getState().token;
  if (token && error.response?.status === 401 && error.config?.headers?.Authorization === `Bearer ${token}`) {
    useUserStore.setState({ user: null, token: null });
  }
  return Promise.reject(error);
});

export default http;
