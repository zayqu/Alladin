import React from "react";
import { useFocusEffect } from "@react-navigation/native";
import http from "../api/http";

/** One request with its prices, read again each time the screen comes back. */
export function useQuoteRequest(id, authed) {
  const [state, setState] = React.useState({ status: "loading", request: null });
  const load = React.useCallback(() => http.get(`/v1/customer/getQuoteRequest/${id}`, { timeout: 20_000 })
    .then(({ data }) => setState({ status: "ready", request: data.request }))
    .catch((e) => setState((now) => (now.request ? now : { status: e?.response?.status === 404 ? "missing" : "failed", request: null }))), [id]);
  useFocusEffect(React.useCallback(() => { if (authed) void load(); }, [authed, load]));
  return { ...state, load, set: (request) => setState({ status: "ready", request }) };
}
