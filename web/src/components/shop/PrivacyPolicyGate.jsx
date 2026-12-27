import React from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useUserStore } from "@/stores/userStore.js";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "@/stores/privacyPolicyStore.js";
import { useModalFocus } from "@/hooks/useModalFocus.js";
import { PRIVACY } from "@shared/storefrontLabels.js";

/**
 * Global popup shown to signed-in users who haven't accepted the current
 * privacy policy version. Dismissible ("Not now") so browsing continues, but
 * order placement stays blocked server-side until acceptance.
 */
export default function PrivacyPolicyGate() {
  const location = useLocation();
  const token = useUserStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const accepting = usePrivacyPolicyStore((s) => s.accepting);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);
  const accept = usePrivacyPolicyStore((s) => s.accept);
  const [dismissedVersion, setDismissedVersion] = React.useState(0);

  React.useEffect(() => {
    void fetchPolicy();
  }, [fetchPolicy]);

  const needsAcceptance = !!token && userNeedsPolicyAcceptance(policy, user);
  const onPolicyPage = location.pathname.startsWith("/privacy-policy");
  const visible =
    needsAcceptance && !onPolicyPage && dismissedVersion < Number(policy?.version ?? 0);

  const box = useModalFocus(visible, () => setDismissedVersion(Number(policy?.version ?? 0)));

  if (!visible) return null;

  const handleAccept = async () => {
    const result = await accept();
    if (result.ok) toast.success(PRIVACY.accepted);
    else toast.error(result.error?.response?.data?.error ?? "Could not record acceptance");
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)" }}
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={PRIVACY.popupTitle}
    >
      <div
        className="w-full max-w-md rounded-lg border shadow-xl p-6"
        style={{ background: "var(--bg-elevated)", borderColor: "var(--border)" }}
      >
        <h2 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>
          {PRIVACY.popupTitle}
        </h2>
        <p className="text-sm leading-relaxed mb-4" style={{ color: "var(--text-secondary)" }}>
          {PRIVACY.popupBody}
        </p>
        <Link
          to="/privacy-policy"
          className="text-sm font-semibold underline underline-offset-2"
          style={{ color: "var(--brand-ink)" }}
        >
          {PRIVACY.readPolicy}
        </Link>
        <div className="flex items-center gap-3 mt-6">
          <button
            type="button"
            onClick={() => void handleAccept()}
            disabled={accepting}
            className="btn-primary flex-1 disabled:opacity-60"
          >
            {accepting ? "Saving…" : PRIVACY.accept}
          </button>
          <button
            type="button"
            onClick={() => setDismissedVersion(Number(policy?.version ?? 0))}
            className="btn-outline text-sm py-2.5 px-4"
          >
            {PRIVACY.later}
          </button>
        </div>
      </div>
    </div>
  );
}
