import React from "react";
import api from "@/api/http.js";
import PageSpinner from "@/components/shop/PageSpinner.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { usePageHead } from "@/hooks/usePageHead.js";
import { CHAT } from "@shared/messages.js";
import { AGENTS } from "@shared/shipping.js";

/** The agents who agreed to be shown. */
export default function ShippingAgentsPage() {
  usePageHead(AGENTS.title);
  const [agents, setAgents] = React.useState(null);
  const [failed, setFailed] = React.useState(false);
  const load = React.useCallback(() => {
    api.get("/api/v1/getShippingAgentsPublic", { timeout: 15_000 }).then(({ data }) => { setAgents(data.agents); setFailed(false); }, () => setFailed(true));
  }, []);
  React.useEffect(load, [load]);

  if (failed) return <div className="space-y-4 py-20 text-center"><p>{AGENTS.failed}</p><button type="button" onClick={load} className="btn-primary">{CHAT.retry}</button></div>;
  if (!agents) return <PageSpinner />;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="store-page-title">{AGENTS.title}</h1>
        <p className="mt-1" style={{ color: "var(--text-secondary)" }}>{AGENTS.intro}</p>
      </div>
      {agents.length === 0 ? <p>{AGENTS.none}</p> : null}
      {agents.map((agent) => (
        <StorePanel key={agent.id} title={agent.name}>
          {agent.city ? <p style={{ color: "var(--text-secondary)" }} data-own="1">{agent.city}</p> : null}
          {agent.about ? <p className="whitespace-pre-line">{agent.about}</p> : null}
          {agent.countries ? <p><span className="font-semibold">{AGENTS.countries}:</span> {agent.countries}</p> : null}
        </StorePanel>
      ))}
      <WriteToUs className="btn-soft w-full sm:w-auto" />
    </div>
  );
}
