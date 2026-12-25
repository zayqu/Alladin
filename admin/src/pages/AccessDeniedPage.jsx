import React from "react";
import { Link } from "react-router-dom";
import { ShieldExclamationIcon } from "@heroicons/react/24/outline";

const ACTION_LABELS = {
  view: "view this page",
  add: "create new records here",
  edit: "edit records here",
  delete: "delete records here",
};

export default function AccessDeniedPage({ submenu, action = "view" }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
        <ShieldExclamationIcon className="h-8 w-8" />
      </div>
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Access denied</h1>
      <p className="mt-2 max-w-md text-sm text-zinc-500">
        Your account does not have permission to {ACTION_LABELS[action] ?? "perform this action"}.
        {submenu ? ` (${submenu})` : ""}
      </p>
      <Link
        to="/dashboard"
        className="mt-6 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-medium text-neutral-950 hover:opacity-90"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
