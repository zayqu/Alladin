import { create } from "zustand";
import api from "@/api/http.js";

/** How many messages of the shop were not opened yet. Asked now and then, not all the time. */
export const useUnreadStore = create((set) => ({
  unread: 0,
  /** News about orders and prices that were not seen yet. */
  notices: 0,
  clear: () => set({ unread: 0, notices: 0 }),
  check: async () => {
    try {
      const { data } = await api.get("/api/v1/customer/getUnreadMessages", { timeout: 10_000 });
      set({ unread: data.unread, notices: data.notices ?? 0 });
    } catch {
      /* the number stays as it was */
    }
  },
}));
