import React from "react";
import api from "@/api/http.js";
import AgentFields from "@/components/shop/AgentFields.jsx";
import { useToast } from "@/hooks/toast.js";
import { EMPTY_AGENT, SHIPPING, agentPayload } from "@shared/shipping.js";

/** On an order that Alladin would ship: take an own agent after all. */
export default function OwnAgentInstead({ order, onChanged }) {
  const { showToast } = useToast();
  const [form, setForm] = React.useState(null);
  const [errors, setErrors] = React.useState({});
  const [busy, setBusy] = React.useState(false);

  if (!form) return <button type="button" onClick={() => setForm(EMPTY_AGENT)} className="btn-outline w-full">{SHIPPING.ownAgent}</button>;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/api/v1/customer/useOwnAgent/${order.id}`, agentPayload(form));
      showToast(SHIPPING.ownAgentSaved);
      onChanged();
    } catch (error) {
      const problems = error.response?.data?.errors ?? {};
      setErrors(Object.fromEntries(Object.entries(problems).map(([key, value]) => [key, [value].flat()[0]])));
      if (problems.shipping || !Object.keys(problems).length) showToast(problems.shipping?.[0] ?? SHIPPING.failed, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4 border-t pt-4" style={{ borderColor: "var(--border)" }}>
      <p className="font-semibold">{SHIPPING.agentTitle}</p>
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{SHIPPING.ownAgentNote}</p>
      <AgentFields form={form} errors={errors} onChange={(f, value) => { setForm({ ...form, [f.key]: value }); setErrors({ ...errors, [f.error]: undefined }); }} />
      <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-50">{busy ? "Saving…" : SHIPPING.ownAgentSave}</button>
      <button type="button" disabled={busy} onClick={() => setForm(null)} className="btn-outline w-full">Not now</button>
    </form>
  );
}
