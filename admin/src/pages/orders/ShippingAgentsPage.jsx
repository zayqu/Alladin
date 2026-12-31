import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import AdminPageHeader from "@/components/AdminPageHeader.jsx";
import { confirm } from "@/hooks/confirm.js";
import { usePermissions } from "@/hooks/permission.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const EMPTY = { name: "", contact_name: "", phone: "", city: "", address: "", about: "", countries: "", is_public: false, is_active: true, login_email: "", login_password: "" };

function AgentForm({ agent, busy, onSave, onClose }) {
  const user = agent.users?.[0];
  const [form, setForm] = React.useState({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, agent[k] ?? EMPTY[k]])), login_email: user?.email ?? "" });
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const field = (name, label, props) => <label className="block"><span className="admin-label">{label}</span><input name={name} value={form[name]} onChange={set} autoComplete="off" className="admin-input w-full" {...props} /></label>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); void onSave({ ...form, id: agent.id }); }} className="admin-card space-y-5 p-5">
      <h2 className="admin-section-title">{agent.id ? agent.name : "New shipping agent"}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {field("name", "Company name", { required: true, maxLength: 191 })}
        {field("contact_name", "Contact person", { maxLength: 191 })}
        {field("phone", "Phone or WeChat number", { maxLength: 32 })}
        {field("city", "City", { maxLength: 128 })}
      </div>
      {field("address", "Address of their warehouse", { maxLength: 500 })}
      <fieldset className="space-y-4 border-t pt-5" style={{ borderColor: "var(--line)" }}>
        <legend className="sr-only">Sign-in</legend>
        <div><h3 className="font-semibold">Their sign-in</h3><p className="text-sm text-zinc-500">They sign in on this same page of the admin, but see only the orders you ask them about. Send them the password yourself; they can change it with “Forgot password”.</p></div>
        <div className="grid gap-4 md:grid-cols-2">
          {field("login_email", "Email", { type: "email", maxLength: 191 })}
          {field("login_password", user ? "New password (only to change it)" : "First password, 10 characters or more", { type: "password", minLength: 10, autoComplete: "new-password" })}
        </div>
      </fieldset>
      <fieldset className="space-y-4 border-t pt-5" style={{ borderColor: "var(--line)" }}>
        <legend className="sr-only">Page for customers</legend>
        <label className="flex items-start gap-3"><input type="checkbox" name="is_public" checked={form.is_public} onChange={set} className="mt-1 h-4 w-4" /><span><span className="font-semibold">Show this agent to customers</span><span className="block text-sm text-zinc-500">On the page Shipping agents. Only when the agent has agreed. Customers never see the phone number or the prices.</span></span></label>
        {form.is_public ? (
          <>
            {field("countries", "Countries they ship to", { maxLength: 500, placeholder: "Kenya, Ghana, Brazil" })}
            <label className="block"><span className="admin-label">About them</span><textarea name="about" rows={3} maxLength={1000} value={form.about} onChange={set} className="admin-input w-full" /></label>
          </>
        ) : null}
      </fieldset>
      <label className="flex items-center gap-3"><input type="checkbox" name="is_active" checked={form.is_active} onChange={set} className="h-4 w-4" /><span>We work with this agent. Without the tick they cannot sign in.</span></label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="admin-btn-primary">{busy ? "Saving…" : "Save"}</button>
        <button type="button" disabled={busy} onClick={onClose} className="admin-btn-outline">Not now</button>
      </div>
    </form>
  );
}

/** The companies that ship for Alladin, their sign-in, and what customers may see of them. */
export default function ShippingAgentsPage() {
  const canEdit = usePermissions().canAction("ord-agents", "edit");
  const [agents, setAgents] = React.useState(null);
  const [open, setOpen] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const load = React.useCallback(() => api.get("/api/v1/admin/getShippingAgents").then(({ data }) => setAgents(data.agents), (e) => toast.error(formatApiErrorMessage(e, "Could not load the agents"))), []);
  React.useEffect(() => void load(), [load]);

  const run = async (work, failed) => {
    setBusy(true);
    try {
      const { data } = await work();
      toast.success(data.message);
      setOpen(null);
      await load();
    } catch (e) {
      toast.error(formatApiErrorMessage(e, failed));
    } finally {
      setBusy(false);
    }
  };
  const remove = async (agent) => {
    if (await confirm({ title: `Take ${agent.name} away?`, message: "They can no longer sign in. Past orders keep their name.", confirmLabel: "Take away", variant: "danger" })) await run(() => api.delete(`/api/v1/admin/deleteShippingAgent/${agent.id}`), "Could not take the agent away");
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Shipping agents" subtitle="They give prices for packed orders and report where the goods are">
        {canEdit && !open ? <button type="button" onClick={() => setOpen({})} className="admin-btn-primary">Add agent</button> : null}
      </AdminPageHeader>
      {open ? <AgentForm key={open.id ?? "new"} agent={open} busy={busy} onSave={(form) => run(() => api.post("/api/v1/admin/saveShippingAgent", form), "Could not save the agent")} onClose={() => setOpen(null)} /> : null}
      {!agents ? <div className="flex h-40 items-center justify-center"><div className="admin-spinner" role="status" aria-label="Loading" /></div> : agents.length === 0 && !open ? (
        <p className="admin-card p-6 text-zinc-600 dark:text-zinc-300">No agent yet. Add the first one and give them a sign-in. Then open a paid order and ask for a price.</p>
      ) : (
        <ul className="admin-card overflow-hidden empty:hidden">
          {agents.map((agent, i) => (
            <li key={agent.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4" style={{ borderTop: i ? "1px solid var(--line)" : 0 }}>
              <span className="min-w-0 flex-1 basis-60">
                <span className="block font-semibold">{agent.name}</span>
                <span className="block text-sm text-zinc-500">{[agent.city, agent.users[0]?.email ?? "No sign-in yet", agent.working_on ? `${agent.working_on} open ${agent.working_on === 1 ? "order" : "orders"}` : null].filter(Boolean).join(" · ")}</span>
              </span>
              <span className={`admin-badge ${agent.is_active ? "is-good" : "is-stop"}`}>{agent.is_active ? (agent.is_public ? "Active, shown to customers" : "Active") : "Off"}</span>
              {canEdit ? <span className="flex gap-2"><button type="button" onClick={() => { setOpen(agent); window.scrollTo(0, 0); }} className="admin-btn-outline">Change</button><button type="button" disabled={busy} onClick={() => void remove(agent)} className="admin-btn-outline">Take away</button></span> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
