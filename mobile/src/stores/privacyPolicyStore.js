import { create } from "zustand";
import http from "../api/http";
import { useUserStore } from "./userStore";

/**
 * Published privacy policy (content + version) and acceptance helpers.
 * Mirrors web/src/stores/privacyPolicyStore.js.
 */
export const usePrivacyPolicyStore = create((set, get) => ({
  policy: null,
  loaded: false,
  accepting: false,

  fetchPolicy: async ({ force = false } = {}) => {
    if (get().loaded && !force) return get().policy;
    try {
      const { data } = await http.get("/v1/getPrivacyPolicyPublic");
      const policy = data.policy ?? null;
      set({ policy, loaded: true });
      return policy;
    } catch {
      set({ loaded: true });
      return null;
    }
  },

  accept: async () => {
    set({ accepting: true });
    try {
      const { data } = await http.post("/v1/customer/acceptPrivacyPolicy");
      if (data.user) {
        useUserStore.setState({ user: data.user });
      }
      return { ok: true };
    } catch (error) {
      return { ok: false, error };
    } finally {
      set({ accepting: false });
    }
  },
}));

/** True when the signed-in user must (re-)accept the current policy. */
export function userNeedsPolicyAcceptance(policy, user) {
  const version = Number(policy?.version ?? 0);
  if (version <= 0 || !user) return false;
  return Number(user.privacy_policy_accepted_version ?? 0) < version;
}
