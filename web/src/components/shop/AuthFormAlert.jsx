import React from "react";
import { Link, useLocation } from "react-router-dom";

/**
 * Inline feedback on login / register forms (replaces toast-only errors).
 */
export default function AuthFormAlert({ id, type = "error", message, children }) {
  if (!message && !children) return null;

  const isError = type === "error";
  const isSuccess = type === "success";

  return (
    <div
      id={id}
      role={isError ? "alert" : "status"}
      className="rounded-lg px-3.5 py-3 text-sm leading-relaxed"
      style={{
        background: isError
          ? "color-mix(in srgb, var(--color-danger, #dc2626) 12%, transparent)"
          : isSuccess
            ? "color-mix(in srgb, var(--brand-primary) 14%, transparent)"
            : "var(--surface-muted)",
        border: `1px solid ${
          isError
            ? "color-mix(in srgb, var(--color-danger, #dc2626) 35%, transparent)"
            : isSuccess
              ? "color-mix(in srgb, var(--brand-primary) 40%, transparent)"
              : "var(--border-subtle)"
        }`,
        color: isError ? "var(--color-danger, #b91c1c)" : "var(--text-primary)",
      }}
    >
      {message ? <p>{message}</p> : null}
      {children ? <div className={message ? "mt-2" : ""}>{children}</div> : null}
    </div>
  );
}

// These keep where the customer was going (`location.state`).
export function AuthFormAlertLoginLink() {
  const { state } = useLocation();
  return (
    <Link to="/auth/login" state={state} className="font-semibold underline underline-offset-2">
      Go to sign in
    </Link>
  );
}

export function AuthFormAlertRegisterLink() {
  const { state } = useLocation();
  return (
    <Link to="/auth/register" state={state} className="font-semibold underline underline-offset-2">
      Create an account
    </Link>
  );
}
