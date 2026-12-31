/* Messages between a customer and the shop. The same words and rules on the website, in the app and in the admin. */
import { serverDate } from "./serverTime.js";
import { dateLocale } from "./i18n/translate.js";

export const CHAT = {
  title: "Messages",
  general: "Questions and requests",
  order: (number) => `Order ${number}`,
  request: (number) => `Price request ${number}`,
  emptyTitle: "No messages yet",
  emptyBody: "Ask about a product or an order, or send a photo of something you are looking for.",
  start: "Write to us",
  about: "Ask about this product",
  aboutOrder: "Write to us about this order",
  firstTitle: "How can we help?",
  firstBody: "Write your question below. You can add a photo. We answer here, and we send you an email when we do.",
  safe: "We only talk with you here. Never pay someone who writes to you anywhere else in our name.",
  hint: "Write a message",
  attach: "Add a photo",
  removeFile: "Remove the photo",
  send: "Send",
  sending: "Sending…",
  notSent: "Not sent. Tap to try again.",
  refused: "Not sent.",
  remove: "Delete",
  older: "Show older messages",
  openFile: "Open the file",
  photo: "Photo",
  pdf: "PDF",
  photoFailed: "The photo could not be opened",
  loadFailed: "We can’t load your messages right now",
  offline: "No connection. New messages show when it is back.",
  retry: "Try again",
  missing: "This order is not in your account.",
  signIn: "Sign in to write to us, so we both know who we talk to.",
  findTitle: "Can’t find what you need?",
  findBody: "Send us a photo or a description and we’ll look for it and send you a price.",
};

/** The one line under a conversation's name in a list. */
export const previewText = ({ text, file, mine }) => `${mine ? "You: " : ""}${text ?? CHAT[file] ?? ""}`;

/** Today the time, else the day. */
export function shortTime(value, now = new Date()) {
  const date = serverDate(value);
  return date.toDateString() === now.toDateString()
    ? date.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }) });
}

/** The day above the first message of each day, or null. */
export function dayAbove(messages, index) {
  const day = (m) => serverDate(m.created_at).toDateString();
  if (index > 0 && day(messages[index - 1]) === day(messages[index])) return null;
  return serverDate(messages[index].created_at).toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long" });
}

/** Two lists into one, each message once, oldest first. */
export function mergeMessages(known, more) {
  const all = new Map(known.map((m) => [m.id, m]));
  for (const m of more) all.set(m.id, m);
  return [...all.values()].sort((a, b) => a.id - b.id);
}

/** What the server says is wrong with a message, or "" when only the connection failed and trying again makes sense. */
export function refusal(error) {
  const status = error?.response?.status;
  if (!status || status >= 500 || status === 429 || status === 401) return "";
  const data = error.response.data;
  return Object.values(data?.errors ?? {})[0]?.[0] ?? (typeof data?.error === "string" ? data.error : CHAT.refused);
}
