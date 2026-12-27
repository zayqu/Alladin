import React from "react";
import api from "@/api/http.js";

/** One request with its prices. `set` takes the newer one that an answer brings back. */
export function useQuoteRequest(id) {
  const [state, setState] = React.useState({ status: "loading", request: null });
  const load = React.useCallback(() => api.get(`/api/v1/customer/getQuoteRequest/${id}`, { timeout: 15_000 })
    .then(({ data }) => setState({ status: "ready", request: data.request }))
    .catch((e) => setState((now) => (now.request ? now : { status: e?.response?.status === 404 ? "missing" : "failed", request: null }))), [id]);
  React.useEffect(() => {
    void load();
    // A price may have changed while the page was in the background.
    const back = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [load]);
  return { ...state, load, set: (request) => setState({ status: "ready", request }) };
}
