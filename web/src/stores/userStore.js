import axios from "axios";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/api/http.js";
import toast from "react-hot-toast";
import { normalizePhonePair } from "@/utils/phone.js";

function applySession(set, data) {
  set({ user: data.user ?? null, token: data.token ?? null });
  if (data.token) {
    axios.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;
  }
}

export const useUserStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      signIn: async ({ email, country_code, phone, password, navigate, redirectTo }) => {
        const account = email ? { email: email.trim() } : normalizePhonePair(country_code, phone);
        try {
          const { data } = await api.post("/api/v1/signinCustomer", {
            ...account,
            password,
          });
          applySession(set, data);
          toast.success(data.message ?? "Signed in successfully");
          if (navigate) navigate(redirectTo ?? "/account/orders", { replace: true });
          return { ok: true, data };
        } catch (e) {
          return { ok: false, error: e };
        }
      },

      signUp: async ({ name, email, country_code, phone, password, privacy_policy_accepted, navigate, redirectTo }) => {
        const normalized = normalizePhonePair(country_code, phone);
        try {
          const { data } = await api.post("/api/v1/signupCustomer", {
            name,
            email: email?.trim(),
            ...normalized,
            password,
            privacy_policy_accepted: !!privacy_policy_accepted,
          });
          applySession(set, data);
          const signedIn = data.message === "Signed in successfully";
          toast.success(
            signedIn ? "Welcome back — you're signed in." : (data.message ?? "Account created")
          );
          if (navigate) navigate(redirectTo ?? (signedIn ? "/account/orders" : "/"), { replace: true });
          return { ok: true, data, signedIn };
        } catch (e) {
          return { ok: false, error: e };
        }
      },

      signOut: async () => {
        try {
          if (get().token) await api.post("/api/logout");
        } catch {
          // ignore
        }
        delete axios.defaults.headers.common["Authorization"];
        set({ user: null, token: null });
      },

      isAuthenticated: () => !!get().token,
    }),
    {
      name: "alladin-web-user",
      partialize: (state) => ({ user: state.user, token: state.token }),
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          axios.defaults.headers.common["Authorization"] = `Bearer ${state.token}`;
        } else {
          delete axios.defaults.headers.common["Authorization"];
        }
      },
    }
  )
);
