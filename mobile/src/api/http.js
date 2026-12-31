import axios from "axios";
import { Platform } from "react-native";
import { settledLanguage } from "@shared/i18n/translate.js";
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
      // Kept with the account: emails and phone notifications come in this language.
      config.headers["X-Language"] = settledLanguage();
    }
  } catch {
    /* store not ready yet */
  }
  return config;
});

// A robot check or a page of the network instead of our data. The app cannot answer it, so it counts as an error.
const onlyData = (response) => (typeof response.data === "string" && /^\s*</.test(response.data)
  ? Promise.reject(Object.assign(new Error("A page came instead of data"), { response, config: response.config }))
  : response);
publicHttp.interceptors.response.use(onlyData);
http.interceptors.response.use(onlyData);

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
