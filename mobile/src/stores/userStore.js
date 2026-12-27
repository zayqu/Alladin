import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import http from "../api/http";
import { forgetPhone } from "../utils/push";
import { normalizePhonePair } from "../utils/phone";
import { useToastStore } from "./toastStore";

export const useUserStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,

      signIn: async ({ email, country_code, phone, password }) => {
        const account = email ? { email: email.trim() } : normalizePhonePair(country_code, phone);
        try {
          const { data } = await http.post("/v1/signinCustomer", {
            ...account,
            password,
          });
          set({ user: data.user ?? null, token: data.token ?? null });
          useToastStore.getState().show(data.message ?? "Signed in successfully");
          return { ok: true, data };
        } catch (error) {
          return { ok: false, error };
        }
      },

      signUp: async ({ name, email, country_code, phone, password, privacy_policy_accepted }) => {
        const normalized = normalizePhonePair(country_code, phone);
        try {
          const { data } = await http.post("/v1/signupCustomer", {
            name,
            email: email?.trim(),
            ...normalized,
            password,
            privacy_policy_accepted: !!privacy_policy_accepted,
          });
          set({ user: data.user ?? null, token: data.token ?? null });
          const signedIn = data.message === "Signed in successfully";
          useToastStore.getState().show(
            signedIn ? "Welcome back — you're signed in." : (data.message ?? "Account created")
          );
          return { ok: true, data, signedIn };
        } catch (error) {
          return { ok: false, error };
        }
      },

      signOut: async () => {
        try {
          if (get().token) {
            await forgetPhone().catch(() => {});
            await http.post("/logout");
          }
        } catch {
          /* noop */
        }
        set({ user: null, token: null });
      },

      isAuthenticated: () => !!get().token,
    }),
    {
      name: "alladin-mobile-user",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
