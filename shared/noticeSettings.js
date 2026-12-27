import { NOTICES } from "./notices.js";

/** Which emails the customer wants. React and the way to reach the server are handed in, so website and app share it. */
export function makeUseNoticeSettings(React, http, base) {
  return function useNoticeSettings(ready = true) {
    const [state, setState] = React.useState({ status: "loading", settings: null });
    /** "", "saving", "saved" or "failed" */
    const [saved, setSaved] = React.useState("");
    const load = React.useCallback(() => http.get(`${base}/customer/getNoticeSettings`, { timeout: 20_000 })
      .then(({ data }) => setState({ status: "ready", settings: data.settings }))
      .catch(() => setState((now) => (now.settings ? now : { status: "failed", settings: null }))), []);
    React.useEffect(() => { if (ready) void load(); }, [ready, load]);

    const change = (name, value) => {
      setSaved("");
      setState((now) => ({ ...now, settings: { ...now.settings, [name]: value } }));
    };
    const save = async () => {
      setSaved("saving");
      try {
        const { email_order_news, email_messages } = state.settings;
        const { data } = await http.put(`${base}/customer/updateNoticeSettings`, { email_order_news, email_messages });
        setState({ status: "ready", settings: data.settings });
        setSaved("saved");
      } catch {
        setSaved("failed");
        void load();
      }
    };
    return { ...state, saved, load, change, save };
  };
}

export const EMAIL_CHOICES = [
  ["email_order_news", NOTICES.orders, NOTICES.ordersBody],
  ["email_messages", NOTICES.messages, NOTICES.messagesBody],
];
