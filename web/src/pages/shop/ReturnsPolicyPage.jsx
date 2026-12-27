import React from "react";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import NotFoundPage from "@/pages/shop/NotFoundPage.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import BusinessDetails from "@/components/shop/BusinessDetails.jsx";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { RETURNS } from "@shared/help.js";
import { CHAT } from "@shared/messages.js";
import { serverDate } from "@shared/serverTime.js";

/** What the owner wrote in the admin about returns and refunds. */
export default function ReturnsPolicyPage() {
  usePageHead(RETURNS.title);
  const [policy, setPolicy] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(() => {
    api.get("/api/v1/getReturnsPolicyPublic", { timeout: 15_000 }).then(({ data }) => { setPolicy(data.policy); setFailed(false); }).catch(() => setFailed(true));
  }, []);
  React.useEffect(load, [load]);

  if (failed) return <div className="space-y-4 py-20 text-center"><p>{RETURNS.failed}</p><button type="button" onClick={load} className="btn-primary">{CHAT.retry}</button></div>;
  if (!policy) return <PageSpinner />;
  if (!policy.content) return <NotFoundPage />;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="store-page-title">{RETURNS.title}</h1>
        {policy.updated_at ? <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>Last changed {serverDate(policy.updated_at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</p> : null}
      </div>
      <StorePanel><p className="whitespace-pre-line leading-relaxed">{policy.content}</p></StorePanel>
      <WriteToUs className="btn-soft w-full sm:w-auto" />
      <BusinessDetails />
    </div>
  );
}
