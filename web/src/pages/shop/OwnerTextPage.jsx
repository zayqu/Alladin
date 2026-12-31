import React from "react";
import api from "@/api/http.js";
import { usePageHead } from "@/hooks/usePageHead.js";
import NotFoundPage from "@/pages/shop/NotFoundPage.jsx";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import BusinessDetails from "@/components/shop/BusinessDetails.jsx";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { CHAT } from "@shared/messages.js";
import { serverDate } from "@shared/serverTime.js";
import { dateLocale } from "@shared/i18n/translate.js";

/** A text the owner wrote in the admin: returns or terms. `words` comes from shared/help.js. */
export default function OwnerTextPage({ url, words }) {
  usePageHead(words.title);
  const [policy, setPolicy] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(() => {
    api.get(url, { timeout: 15_000 }).then(({ data }) => { setPolicy(data.policy); setFailed(false); }).catch(() => setFailed(true));
  }, [url]);
  React.useEffect(load, [load]);

  if (failed) return <div className="space-y-4 py-20 text-center"><p>{words.failed}</p><button type="button" onClick={load} className="btn-primary">{CHAT.retry}</button></div>;
  if (!policy) return <PageSpinner />;
  if (!policy.content) return <NotFoundPage />;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="store-page-title">{words.title}</h1>
        {policy.updated_at ? <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>Last changed {serverDate(policy.updated_at).toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" })}</p> : null}
      </div>
      <StorePanel><p className="whitespace-pre-line leading-relaxed" data-own="1">{policy.content}</p></StorePanel>
      <WriteToUs className="btn-soft w-full sm:w-auto" />
      <BusinessDetails />
    </div>
  );
}
