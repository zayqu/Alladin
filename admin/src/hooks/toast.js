import React from "react";
import toast from "react-hot-toast";
import { HiOutlineExclamationTriangle } from "react-icons/hi2";

export const toastContainerProps = {
  position: "top-right",
  toastOptions: {
    duration: 4000,
    success: { iconTheme: { primary: "#4a8263", secondary: "#ffffff" } },
    error: { iconTheme: { primary: "#b5504a", secondary: "#ffffff" } },
  },
  containerStyle: {
    top: 20,
    right: 20,
    left: 20,
    bottom: 20,
  },
};

export const useToast = () => {
  const showToast = (message, type = "info") => {
    if (type === "success") toast.success(message);
    else if (type === "error") toast.error(message);
    else if (type === "warning")
      toast(message, {
        icon: React.createElement(HiOutlineExclamationTriangle, {
          className: "text-xl text-brand shrink-0",
          "aria-hidden": true,
        }),
      });
    else toast(message);
  };

  return { showToast };
};
