import React from "react";
import { usePageHead } from "@/hooks/usePageHead.js";
import { usePrivacyPolicyStore, userNeedsPolicyAcceptance } from "@/stores/privacyPolicyStore.js";
import { useUserStore } from "@/stores/userStore.js";
import StorePanel from "@/components/shop/StorePanel.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import toast from "react-hot-toast";
import { PRIVACY } from "@shared/storefrontLabels.js";
import { serverDate } from "@shared/serverTime.js";
import { dateLocale } from "@shared/i18n/translate.js";

const PrivacyPolicyPage = () => {
  usePageHead(PRIVACY.pageTitle);
  const policy = usePrivacyPolicyStore((s) => s.policy);
  const loaded = usePrivacyPolicyStore((s) => s.loaded);
  const accepting = usePrivacyPolicyStore((s) => s.accepting);
  const fetchPolicy = usePrivacyPolicyStore((s) => s.fetchPolicy);
  const accept = usePrivacyPolicyStore((s) => s.accept);
  const user = useUserStore((s) => s.user);
  const token = useUserStore((s) => s.token);

  React.useEffect(() => {
    void fetchPolicy({ force: true });
  }, [fetchPolicy]);

  if (!loaded) return <PageSpinner />;

  const needsAcceptance = !!token && userNeedsPolicyAcceptance(policy, user);

  const handleAccept = async () => {
    const result = await accept();
    if (result.ok) toast.success(PRIVACY.accepted);
    else toast.error(result.error?.response?.data?.error ?? "Could not record acceptance");
  };

  return (
    <div className="max-w-3xl mx-auto w-full">
      <h1 className="store-page-title mb-2">{PRIVACY.pageTitle}</h1>
      {policy?.version > 0 && (
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          {PRIVACY.versionLabel(policy.version)}
          {policy.updated_at ? ` · ${serverDate(policy.updated_at).toLocaleDateString(dateLocale())}` : ""}
        </p>
      )}

      <StorePanel>
        {policy?.content ? (
          <div className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text-secondary)" }}>
            {policy.content}
          </div>
        ) : (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {PRIVACY.emptyBody}
          </p>
        )}
      </StorePanel>

      {needsAcceptance && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => void handleAccept()}
            disabled={accepting}
            className="btn-primary px-8 disabled:opacity-60"
          >
            {accepting ? "Saving…" : PRIVACY.accept}
          </button>
        </div>
      )}
    </div>
  );
};

export default PrivacyPolicyPage;
