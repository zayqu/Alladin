import { create } from "zustand";

let hideTimer;

/** Lightweight app-wide toast (no extra native deps). */
export const useToastStore = create((set) => ({
  message: null,

  show: (message, durationMs = 2600) => {
    if (hideTimer) clearTimeout(hideTimer);
    set({ message: String(message) });
    hideTimer = setTimeout(() => {
      set({ message: null });
      hideTimer = undefined;
    }, durationMs);
  },

  hide: () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = undefined;
    set({ message: null });
  },
}));
