import React from "react";
import { serverDate } from "@shared/serverTime.js";

/** Only a real test can say "Connected". */
export function ProviderStatus({ provider }) {
  const [tone, text] = !provider.can_connect
    ? ["", "Not available yet"]
    : provider.check_ok
      ? ["is-good", "Connected"]
      : provider.check_ok === false
        ? ["is-stop", "Not connected"]
        : ["is-wait", "Not tested"];
  return <span className={`admin-badge shrink-0 ${tone}`}>{text}</span>;
}

/** What the last test said, and when. */
export function ProviderTestResult({ provider }) {
  if (!provider.can_connect || provider.check_ok === null) return null;
  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-300" role="status">
      {provider.check_message}{" "}
      <span className="text-zinc-500">Tested {serverDate(provider.checked_at).toLocaleString()}.</span>
    </p>
  );
}

/** What the platform offers, asks and costs, from its own documentation. */
export default function ProviderGuide({ guide, canConnect }) {
  if (!guide) return null;
  return (
    <section className="admin-card p-5 space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
      <h2 className="admin-section-title">What you get</h2>
      <p>{guide.about}</p>
      <p><strong>Cost:</strong> {guide.cost}</p>
      <p><strong>Good to know:</strong> {guide.limits}</p>
      <div>
        <strong>{canConnect ? "How to connect" : "How to get access"}</strong>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          {guide.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>
      <p className="text-xs text-zinc-500">
        <a href={guide.docs} target="_blank" rel="noreferrer" className="admin-link underline">Official page</a>, read on {new Date(guide.checked).toLocaleDateString()}
      </p>
    </section>
  );
}
