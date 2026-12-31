import { usePageHead } from "@/hooks/usePageHead.js";
import StorePanel from "@/components/shop/StorePanel.jsx";
import BusinessDetails from "@/components/shop/BusinessDetails.jsx";
import WriteToUs from "@/components/shop/WriteToUs.jsx";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { Link } from "react-router-dom";
import { HELP, RETURNS, TERMS, helpQuestions } from "@shared/help.js";
import { AGENTS } from "@shared/shipping.js";
import { CHAT } from "@shared/messages.js";

/** Common questions for everyone; a personal question goes to the messages. */
export default function HelpPage() {
  usePageHead(HELP.title);
  const brand = useStoreThemeStore((s) => s.brand);
  const hasReturns = brand.has_returns_policy;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="store-page-title">{HELP.title}</h1>
        <p className="mt-1" style={{ color: "var(--text-secondary)" }}>{HELP.intro}</p>
      </div>
      <div className="store-group">
        {helpQuestions(brand).map(([question, answer]) => (
          <details key={question} className="group border-b px-5 last:border-b-0" style={{ borderColor: "var(--border)" }}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
              {question}<span className="text-xl font-normal transition-transform group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="pb-5" style={{ color: "var(--text-secondary)" }}>{answer}</p>
          </details>
        ))}
      </div>
      {hasReturns || brand.has_terms || brand.has_shipping_agents ? (
        <div className="flex flex-wrap gap-3">
          {hasReturns ? <Link to="/returns" className="btn-outline w-full sm:w-auto">{RETURNS.title}</Link> : null}
          {brand.has_shipping_agents ? <Link to="/shipping-agents" className="btn-outline w-full sm:w-auto">{AGENTS.title}</Link> : null}
          {brand.has_terms ? <Link to="/terms" className="btn-outline w-full sm:w-auto">{TERMS.title}</Link> : null}
        </div>
      ) : null}
      <StorePanel title={HELP.more}>
        <p style={{ color: "var(--text-secondary)" }}>{CHAT.signIn}</p>
        <WriteToUs className="btn-primary w-full sm:w-auto" />
      </StorePanel>
      <BusinessDetails />
    </div>
  );
}
