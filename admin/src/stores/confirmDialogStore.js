import { create } from "zustand";

/** @typedef {'danger' | 'neutral' | 'warning'} ConfirmVariant */

const initial = {
  isOpen: false,
  title: "Are you sure?",
  message: "",
  confirmLabel: "Confirm",
  cancelLabel: "Cancel",
  variant: /** @type {ConfirmVariant} */ ("danger"),
};

export const useConfirmDialogStore = create((set, get) => ({
  ...initial,
  pendingResolve: null,

  /** @returns {Promise<boolean>} */
  requestConfirm: (options = {}) => {
    const {
      title = "Are you sure?",
      message = "",
      confirmLabel = "Confirm",
      cancelLabel = "Cancel",
      variant = "danger",
    } = options;

    return new Promise((resolve) => {
      set({
        isOpen: true,
        title,
        message,
        confirmLabel,
        cancelLabel,
        variant,
        pendingResolve: resolve,
      });
    });
  },

  resolve: (value) => {
    const fn = get().pendingResolve;
    set({
      ...initial,
      pendingResolve: null,
    });
    fn?.(value);
  },
}));
