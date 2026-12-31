import React from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import api from "@/api/http";
import { AGENT_STEPS, agentPrice, packedSize } from "@/utils/agentSteps.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { exactTzs } from "@shared/settlement.js";

/** Ask shipping agents what this order costs, compare, choose one. Only the team sees this. */
export default function AgentPrices({ order, jobs, canEdit, onChanged }) {
  const [agents, setAgents] = React.useState(null);
  const [asking, setAsking] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const last = jobs[0];
  const [form, setForm] = React.useState({ agents: [], cartons: last?.cartons ?? "", weight_kg: last?.weight_kg ?? "", volume_m3: last?.volume_m3 ?? "", question: last?.question ?? "" });
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const open = async () => {
    setAsking(true);
    try {
      const { data } = await api.get("/api/v1/admin/getShippingAgents");
      const active = data.agents.filter((a) => a.is_active);
      setAgents(active);
      setForm((f) => ({ ...f, agents: active.filter((a) => a.users.length).map((a) => a.id) }));
    } catch (e) {
      setAsking(false);
      toast.error(formatApiErrorMessage(e, "Could not load the agents"));
    }
  };
  const post = async (path, body) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/api/v1/admin/${path}/${order.id}`, body);
      toast.success(data.message);
      setAsking(false);
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
    } finally {
      setBusy(false);
    }
  };
  const ask = (e) => {
    e.preventDefault();
    void post("askShippingAgents", { ...form, volume_m3: form.volume_m3 || null, question: form.question.trim() || null });
  };

  return (
    <div className="space-y-3">
      {jobs.length ? (
        <ul className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--line)" }}>
          {[...jobs].sort((a, b) => (a.amount_tzs ?? Infinity) - (b.amount_tzs ?? Infinity)).map((job, i) => (
            <li key={job.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3" style={{ borderTop: i ? "1px solid var(--line)" : 0 }}>
              <span className="min-w-0 flex-1 basis-52">
                <span className="block font-semibold">{job.agent}</span>
                <span className="block text-sm text-zinc-500">{job.amount ? [job.travel_time, job.answer, `valid until ${job.valid_until}`].filter(Boolean).join(" · ") : packedSize(job)}</span>
              </span>
              {job.amount ? <span className="text-right"><span className="block font-bold">{agentPrice(job)}</span><span className="block text-sm text-zinc-500">{exactTzs(job.amount_tzs)}</span></span> : null}
              {job.step === "waiting" && canEdit ? <button type="button" disabled={busy} onClick={() => void post("chooseShippingAgent", { job_id: job.id })} className="admin-btn-outline">Choose</button>
                : <span className={`admin-badge ${AGENT_STEPS[job.step][2]}`}>{AGENT_STEPS[job.step][1]}</span>}
            </li>
          ))}
        </ul>
      ) : null}
      {canEdit && !asking ? <button type="button" onClick={() => void open()} className="admin-btn-outline">{jobs.length ? "Ask again, or ask others" : "Ask shipping agents for a price"}</button> : null}
      {asking && agents ? (agents.length === 0 ? <p>No shipping agent yet. <Link to="/orders/agents" className="font-semibold underline">Add one first</Link>.</p> : (
        <form onSubmit={ask} className="max-w-xl space-y-4 rounded-xl border p-4" style={{ borderColor: "var(--line)" }}>
          <fieldset>
            <legend className="admin-label">Who do you ask?</legend>
            {agents.map((a) => <label key={a.id} className="flex items-center gap-3 py-1.5"><input type="checkbox" checked={form.agents.includes(a.id)} onChange={(e) => setForm((f) => ({ ...f, agents: e.target.checked ? [...f.agents, a.id] : f.agents.filter((x) => x !== a.id) }))} className="h-4 w-4" /><span>{a.name}{a.users.length ? "" : " (no sign-in yet, gets no email)"}</span></label>)}
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block"><span className="admin-label">Cartons</span><input name="cartons" type="number" min={1} step={1} required value={form.cartons} onChange={set} className="admin-input w-full" /></label>
            <label className="block"><span className="admin-label">Weight, kg</span><input name="weight_kg" type="number" min="0.01" step="any" required value={form.weight_kg} onChange={set} className="admin-input w-full" /></label>
            <label className="block"><span className="admin-label">Volume, m³</span><input name="volume_m3" type="number" min="0.001" step="any" value={form.volume_m3} onChange={set} className="admin-input w-full" /></label>
          </div>
          <label className="block"><span className="admin-label">Something they must know (optional)</span><input name="question" maxLength={500} value={form.question} onChange={set} placeholder="Glass, please keep upright" className="admin-input w-full" /></label>
          <p className="text-sm text-zinc-500">They see the goods, the city and the country. Name, phone and street only after you chose them and the customer paid the shipping.</p>
          <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy || !form.agents.length} className="admin-btn-primary">{busy ? "Sending…" : "Ask for a price"}</button><button type="button" disabled={busy} onClick={() => setAsking(false)} className="admin-btn-outline">Not now</button></div>
        </form>
      )) : null}
    </div>
  );
}
