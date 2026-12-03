import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "react-hot-toast";
import "./index.css";
import App from "./App.jsx";
import { toastContainerProps } from "./hooks/toast.js";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
    <Toaster {...toastContainerProps} />
  </StrictMode>
);
