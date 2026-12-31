import axios from "axios";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/api/http";
import { usePermissionStore } from "@/stores/permissionStore.js";
import {
  clearLastActivityAt,
  shouldForceAdminReLogin,
  writeLastActivityAt,
} from "@/utils/adminIdleSession.js";

export const useUserStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      signIn: async ({ email, password }) => {
        const { data } = await api.post("/api/v1/admin/adminSignin", { email, password });
        set({ user: data.user ?? null, token: data.token ?? null });
        if (data.token) {
          axios.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;
        }
        // A shipping agent has its own pages and no rights in the admin.
        if (!data.user?.is_agent) await usePermissionStore.getState().fetchMyPermissions();
        writeLastActivityAt();
        return data;
      },

      signOut: async () => {
        try {
          await api.post(get().user?.is_agent ? "/api/v1/agent/signOut" : "/api/v1/admin/adminLogout");
        } catch {
          // Still clear local session even if token revoke fails (e.g. expired).
        }
        delete axios.defaults.headers.common["Authorization"];
        usePermissionStore.getState().clearPermissions();
        clearLastActivityAt();
        set({ user: null, token: null });
      },

      isAuthenticated: () => {
        if (!get().token) return false;
        if (shouldForceAdminReLogin()) {
          delete axios.defaults.headers.common["Authorization"];
          usePermissionStore.getState().clearPermissions();
          clearLastActivityAt();
          set({ user: null, token: null });
          return false;
        }
        return true;
      },
    }),
    {
      name: "alladin-admin-react-user",
      partialize: (state) => ({ user: state.user, token: state.token }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          if (shouldForceAdminReLogin()) {
            delete axios.defaults.headers.common["Authorization"];
            clearLastActivityAt();
            state.user = null;
            state.token = null;
            return;
          }
          axios.defaults.headers.common["Authorization"] = `Bearer ${state.token}`;
        } else {
          delete axios.defaults.headers.common["Authorization"];
        }
      },
    }
  )
);
