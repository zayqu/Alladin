import React from "react";
import { Link } from "react-router-dom";
import api from "@/api/http";
import { AGENT_STEPS, agentPrice, packedSize } from "@/utils/agentSteps.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";

const GROUPS = [
  ["To do now", ["price", "expired", "collect"]],
  ["On the way with you", ["way"]],
  ["Waiting", ["waiting", "chosen"]],
  ["Finished", ["done", "refused", "closed", "cancelled"]],
];

/** Everything Alladin asked this agent, what needs doing first. */
export default function AgentJobsPage() {
  const [jobs, setJobs] = React.useState(null);
  const [failed, setFailed] = React.useState("");
  const load = React.useCallback(() => {
    api.get("/api/v1/agent/getJobs").then(({ data }) => { setJobs(data.jobs); setFailed(""); }, (e) => setFailed(formatApiErrorMessage(e, "Your orders could not be loaded")));
  }, []);
  React.useEffect(load, [load]);

  if (failed) return <div role="alert" className="admin-card space-y-4 p-8 text-center"><p>{failed}</p><button type="button" onClick={load} className="admin-btn-primary">Try again</button></div>;
  if (!jobs) return <div className="flex h-64 items-center justify-center"><div className="admin-spinner" role="status" aria-label="Loading" /></div>;
  return (
    <div className="space-y-8">
      <h1 className="admin-page-title">Your orders</h1>
      {jobs.length === 0 ? <p className="admin-card p-6 text-zinc-600 dark:text-zinc-300">Nothing yet. When Alladin has an order to ship, you get an email and the order shows here.</p> : null}
      {GROUPS.map(([title, steps]) => {
        const rows = jobs.filter((job) => steps.includes(job.step));
        return rows.length ? (
          <section key={title}>
            <h2 className="admin-section-title mb-3">{title} ({rows.length})</h2>
            <ul className="admin-card overflow-hidden">
              {rows.map((job, i) => (
                <li key={job.id} style={{ borderTop: i ? "1px solid var(--line)" : 0 }}>
                  <Link to={`/agent/jobs/${job.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800">
                    <span className="min-w-0 flex-1 basis-56">
                      <span className="block font-semibold">{job.city}, {job.country}{job.express ? " · Express" : ""}</span>
                      <span className="block text-sm text-zinc-500">{job.order_number} · {packedSize(job)}</span>
                    </span>
                    {job.amount ? <span className="font-semibold tabular-nums">{agentPrice(job)}</span> : null}
                    <span className={`admin-badge ${AGENT_STEPS[job.step][2]}`}>{AGENT_STEPS[job.step][0]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </div>
  );
}
