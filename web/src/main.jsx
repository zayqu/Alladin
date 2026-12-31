import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import router from "@/router/index.jsx";
import "@/index.css";
import { loadLanguage } from "@/i18n/language.js";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";

void useStoreThemeStore.getState().fetchTheme();

const show = () => ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
void loadLanguage().then(show);
