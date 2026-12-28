import React from "react";
import toast from "react-hot-toast";
import api from "@/api/http";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const when = (date) => new Date(date).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const size = (bytes) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
const EMPTY = { password: "", password_confirmation: "", my_password: "" };

/** The nightly backup. Shown only to administrators: the server refuses everybody else. */
export default function BackupCard() {
  const [state, setState] = React.useState(null);
  const [form, setForm] = React.useState(null);
  const [busy, setBusy] = React.useState("");
  const card = React.useRef(null);

  React.useEffect(() => {
    api.get("/api/v1/admin/getBackups").then(({ data }) => {
      setState(data);
      if (window.location.hash === "#backup") window.setTimeout(() => card.current?.scrollIntoView({ block: "start" }), 0);
    }).catch(() => {});
  }, []);

  const run = async (name, request, done) => {
    setBusy(name);
    try {
      const { data } = await request();
      setState(data);
      setForm(null);
      toast.success(done);
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not save"));
    } finally {
      setBusy("");
    }
  };
  const download = async (name) => {
    setBusy(name);
    try {
      const { data } = await api.get(`/api/v1/admin/downloadBackup/${name}`, { responseType: "blob" });
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(data), download: name });
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    } catch {
      toast.error("The backup could not be downloaded");
    } finally {
      setBusy("");
    }
  };

  if (!state) return null;
  const field = (name, label, help) => (
    <div>
      <label htmlFor={`backup-${name}`} className="admin-label">{label}</label>
      <input id={`backup-${name}`} type="password" autoComplete={name === "my_password" ? "current-password" : "new-password"} required minLength={name === "my_password" ? undefined : 12} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} className="admin-input w-full" />
      {help ? <p className="mt-1 text-sm text-zinc-500">{help}</p> : null}
    </div>
  );

  return (
    <section id="backup" ref={card} className="admin-card space-y-4 p-5">
      <div>
        <h2 className="admin-section-title">Backup</h2>
        <p className="mt-1 max-w-prose text-zinc-600 dark:text-zinc-300">Every night the server saves all orders, customers, products and messages in one locked file, and keeps the last seven. Download one every week and keep it on a USB drive, because these files are lost if the whole server is lost. Photos and receipts sent by customers are not in it.</p>
      </div>
      {!state.set_up && !form ? <div className="admin-notice" role="status"><p className="min-w-0 flex-1 basis-60">Nothing is saved yet. Choose a backup password first.</p><button type="button" onClick={() => setForm(EMPTY)} className="admin-btn-primary">Choose a password</button></div> : null}
      {form ? (
        <form onSubmit={(e) => { e.preventDefault(); void run("password", () => api.post("/api/v1/admin/setBackupPassword", form), "Password set, and a backup is made"); }} className="max-w-md space-y-4">
          <p className="font-medium" role="note">Write this password on paper and keep it safe. Without it nobody can open the backups, not even we.{state.set_up ? " Older files keep their old password." : ""}</p>
          {field("password", "New backup password", "At least 12 characters. Not your sign-in password.")}
          {field("password_confirmation", "The same again")}
          {field("my_password", "Your sign-in password", "To make sure it is you.")}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy !== ""} className="admin-btn-primary">{busy ? "Saving…" : "Save and make a backup"}</button>
            <button type="button" disabled={busy !== ""} onClick={() => setForm(null)} className="admin-btn-outline">Not now</button>
          </div>
        </form>
      ) : null}
      {state.set_up ? (
        <>
          {state.attention ? <p role="alert" className="font-medium text-red-600 dark:text-red-400">There is no new backup for two days. Press “Make one now”.</p> : null}
          <ul>
            {state.backups.map((b, n) => (
              <li key={b.name} className="flex flex-wrap items-center gap-3 py-3" style={{ borderTop: n ? "1px solid var(--line)" : 0 }}>
                <span className="min-w-0 flex-1 basis-48">{when(b.made_at)} <span className="text-zinc-500">· {size(b.size)}</span></span>
                <button type="button" disabled={busy !== ""} onClick={() => void download(b.name)} className="admin-btn-outline">{busy === b.name ? "Downloading…" : "Download"}</button>
              </li>
            ))}
          </ul>
          {form ? null : (
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy !== ""} onClick={() => void run("now", () => api.post("/api/v1/admin/makeBackup"), "Backup made")} className="admin-btn-primary">{busy === "now" ? "Making it…" : "Make one now"}</button>
              <button type="button" disabled={busy !== ""} onClick={() => setForm(EMPTY)} className="admin-btn-outline">Change the password</button>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
