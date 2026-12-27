import React from "react";
import { useRouteError } from "react-router-dom";

/** A page that could not be opened, usually because the connection stopped while it was loading. */
export default function PageProblem() {
  const error = useRouteError();
  React.useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-24 text-center">
      <h1 className="store-page-title">This page did not open</h1>
      <p style={{ color: "var(--text-secondary)" }}>Check your connection, then try again. Your cart is kept.</p>
      <button type="button" className="btn-primary w-full" onClick={() => window.location.reload()}>Try again</button>
      <a href="/" className="btn-outline w-full">Go to the shop</a>
    </main>
  );
}
