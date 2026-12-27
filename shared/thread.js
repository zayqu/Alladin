import { mergeMessages, refusal } from "./messages.js";

const EVERY = 15_000;
let count = 0;
const newKey = () => `${Date.now().toString(36)}-${(count += 1)}-${Math.random().toString(36).slice(2, 10)}`;

/**
 * One open conversation: reads it, looks for new messages while it is on screen, and keeps what could not be sent.
 * React and the way to reach the server are handed in, so the website, the app and the admin share this one piece.
 * `read` and `send` make the address from the conversation's name; `prepare` may make a file smaller first.
 */
export function makeUseThread(React, { http, read, send, prepare = async (file) => file }) {
  return function useThread(name, { product, isActive = () => true } = {}) {
    const [state, setState] = React.useState({ status: "loading", messages: [], more: false, stale: false });
    const [outbox, setOutbox] = React.useState([]);
    const last = React.useRef(0);
    const active = React.useRef(isActive);
    React.useEffect(() => { active.current = isActive; });

    const take = React.useCallback((messages, rest = {}) => {
      last.current = Math.max(last.current, ...messages.map((m) => m.id));
      setState((now) => ({ ...now, ...rest, status: "ready", stale: false, messages: mergeMessages(now.messages, messages) }));
    }, []);

    const load = React.useCallback(async () => {
      try {
        const first = last.current === 0;
        const { data } = await http.get(read(name), { params: first ? { product } : { after: last.current }, timeout: 20_000 });
        const { messages, more, ...info } = data;
        // Only the first answer knows whether there are older ones.
        take(messages, first ? { ...info, more } : { order: info.order, needs_answer: info.needs_answer });
      } catch (error) {
        const missing = error?.response?.status === 404;
        setState((now) => (now.status === "ready" ? { ...now, stale: true } : { ...now, status: missing ? "missing" : "failed" }));
      }
    }, [name, product, take]);

    React.useEffect(() => {
      void load();
      const timer = setInterval(() => { if (active.current()) void load(); }, EVERY);
      return () => clearInterval(timer);
    }, [load]);

    const loadOlder = async () => {
      const { data } = await http.get(read(name), { params: { before: state.messages[0].id }, timeout: 20_000 });
      setState((now) => ({ ...now, more: data.more, messages: mergeMessages(data.messages, now.messages) }));
    };

    const deliver = async (item) => {
      const change = (values) => setOutbox((list) => list.map((one) => (one.key === item.key ? { ...one, ...values } : one)));
      change({ status: "sending", error: "" });
      try {
        const form = new FormData();
        form.append("key", item.key);
        if (item.body) form.append("body", item.body);
        if (item.product_id) form.append("product_id", String(item.product_id));
        if (item.file) {
          const file = await prepare(item.file);
          form.append("file", file, ...(file.uri ? [] : [file.name]));
        }
        const { data } = await http.post(send(name), form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 90_000 });
        // `last` stays: a message of the other side may have come just before this one.
        setState((now) => ({ ...now, status: "ready", needs_answer: false, messages: mergeMessages(now.messages, [data.message]) }));
        setOutbox((list) => list.filter((one) => one.key !== item.key));
      } catch (error) {
        change({ status: "failed", error: refusal(error) });
      }
    };

    const write = ({ body = "", file = null, preview = null, product_id = null }) => {
      const item = { key: newKey(), body: body.trim(), file, preview, product_id, status: "sending", error: "" };
      if (!item.body && !file) return false;
      setOutbox((list) => [...list, item]);
      void deliver(item);
      return true;
    };

    return { ...state, outbox, reload: load, loadOlder, write, retry: deliver, drop: (key) => setOutbox((list) => list.filter((one) => one.key !== key)) };
  };
}
