/**
 * The language of the shop and the app. The code is written in English; the sentence is looked up at the moment it is
 * drawn (web/src/i18n and mobile/src/i18n), so a screen never has to know about languages.
 * A sentence with a changing part stands in the lists as "Order {0}". New sentence? `node --test shared/i18n.test.mjs` says it.
 */
let current = "en";
let table = null;
let countries = {};
let settled = false;
let patterns = [];
let seen = new Map();

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function setLanguage(code, words, countryNames) {
  current = words ? code : "en";
  settled = true;
  table = words ?? null;
  countries = (words && countryNames) || {};
  seen = new Map();
  patterns = Object.keys(words ?? {}).filter((key) => key.includes("{0}"))
    .sort((a, b) => b.replace(/\{\d\}/g, "").length - a.replace(/\{\d\}/g, "").length)
    .map((key) => ({
      match: new RegExp(`^${key.split(/\{\d\}/).map(escape).join("([^]+?)")}$`),
      // "{0} pieces" or "{0} to {1}" is about numbers. Without one it is somebody's own text, such as a product name.
      number: /^\{0\} [a-z]+( [a-z]+)?( \{\d\})?$/.test(key),
      // "Order from 10 pieces." is a sentence of the shop owner, "Order ALL-12." is ours.
      oneWord: key.startsWith("Order {0}"),
      words: words[key],
    }));
}

export const language = () => current;

/** For the server, which keeps it with the account. Nothing while the list is still loading: the page asks for data before that. */
export const settledLanguage = () => (settled ? current : undefined);

/** Countries are kept by their English name and shown by their name in the chosen language. */
export const countryName = (name) => countries[name] ?? name;

/** For a list to choose from: [{ name, shown }], in the order of the chosen language. */
export const countryChoices = (names) => names.map((name) => ({ name, shown: countryName(name) })).sort((a, b) => a.shown.localeCompare(b.shown, current));

/** For dates: the chosen language, or the customer's own way of writing when that is the same language. */
export function dateLocale() {
  const own = Intl.DateTimeFormat().resolvedOptions().locale;
  return own.split("-")[0] === current ? undefined : current;
}

function find(text) {
  if (table[text] !== undefined) return table[text];
  for (const { match, number, oneWord, words } of patterns) {
    const parts = text.match(match)?.slice(1);
    if (parts && (!number || parts.some((part) => /\d/.test(part))) && !(oneWord && /\s/.test(parts[0]))) return words.replace(/\{(\d)\}/g, (hole, n) => translate(parts[n]));
  }
  // "Messages (2)", "Ships to:"
  const counted = text.match(/^(.+)( \(\d+\)|:)$/);
  if (counted) return translate(counted[1]) + counted[2];
  // "ALL-12 · Out for delivery": pieces next to each other.
  return text.includes(" · ") ? text.split(" · ").map(translate).join(" · ") : text;
}

/** The sentence in the chosen language; what we do not know stays as it is. */
export function translate(text) {
  if (!table || typeof text !== "string" || !/[a-z]/i.test(text)) return text;
  const known = seen.get(text);
  if (known !== undefined) return known;
  const core = text.trim().replace(/\s+/g, " ");
  const found = core.length > 600 ? core : find(core);
  const said = found === core ? text : text.match(/^\s*/)[0] + found + text.match(/\s*$/)[0];
  if (seen.size > 3000) seen.clear();
  seen.set(text, said);
  return said;
}

const isText = (child) => typeof child === "string" || typeof child === "number";

/** `Show {count} products` reaches us in three pieces; they are one sentence. Empty places keep the others where they were. */
function translateChildren(children) {
  if (isText(children)) return translate(children);
  if (!Array.isArray(children) || !children.some((child) => typeof child === "string")) return children;
  const out = [...children];
  for (let i = 0; i < out.length; i++) {
    if (!isText(out[i])) continue;
    let end = i;
    let text = "";
    for (; end < out.length && (isText(out[end]) || out[end] == null || typeof out[end] === "boolean"); end++) if (isText(out[end])) text += out[end];
    const said = translate(text);
    if (said !== text) {
      out.fill(null, i, end);
      out[i] = said;
    }
    i = end;
  }
  return out;
}

const SPOKEN = ["placeholder", "title", "alt", "aria-label", "label", "accessibilityLabel", "accessibilityHint"];

/** The same props, with what people read or hear in their language. `data-own` marks somebody's own words: they stay. */
export function translateProps(props) {
  if (!table || !props || props["data-own"]) return props;
  let out = props;
  const change = (key, value) => {
    if (value === props[key]) return;
    if (out === props) out = { ...props };
    out[key] = value;
  };
  for (const key of SPOKEN) if (typeof props[key] === "string") change(key, translate(props[key]));
  if (props.children != null) change("children", translateChildren(props.children));
  // The titles of the screens in the app.
  if (typeof props.options?.title === "string") change("options", { ...props.options, title: translate(props.options.title) });
  return out;
}
