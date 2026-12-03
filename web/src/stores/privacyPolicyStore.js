import { create } from "zustand";
import api from "@/api/http.js";
import { useUserStore } from "@/stores/userStore.js";

/**
 * Published privacy policy (content + version) and acceptance helpers.
 * A user "needs acceptance" when a policy is published (version > 0) and their
 * accepted version is older than the published one.
 */
export const usePrivacyPolicyStore = create((set, get) => ({
  policy: null,
  loaded: false,
  accepting: false,

  fetchPolicy: async ({ force = false } = {}) => {
    if (get().loaded && !force) return get().policy;
    try {
      const { data } = await api.get("/api/v1/getPrivacyPolicyPublic");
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
      const { data } = await api.post("/api/v1/customer/acceptPrivacyPolicy");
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
