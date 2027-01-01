/* Asking for a price: the same words and rules on the website and in the app. */
import { exactTzs } from "./settlement.js";
import { serverDate } from "./serverTime.js";
import { dateLocale } from "./i18n/translate.js";

export const REQUESTS = {
  title: "Requests",
  ask: "Ask for a price",
  askProduct: "Need more? Ask for a price",
  emptyTitle: "No requests yet",
  emptyBody: "Tell us what you need and how many. We look for it in China and send you a price.",
  emptyGroup: "Nothing here",
  loadFailed: "We can’t load your requests right now",
  missing: "This request is not in your account.",
  retry: "Try again",
  what: "What do you need?",
  whatHint: "Gold wedding chair, white cushion",
  details: "Details (optional)",
  detailsHint: "Size, material, colour, a link: anything we should match",
  photos: "Photos (optional, up to 5)",
  addPhoto: "Add a photo",
  removePhoto: "Remove this photo",
  quantity: "Quantity",
  unit: "Unit",
  target: "Your target price for one (optional)",
  targetHint: "Helps us look for the right thing. You promise nothing.",
  country: "Deliver to",
  city: "City",
  needed: "Needed by (optional)",
  neededHint: "YYYY-MM-DD",
  neededWrong: "Write the date as year-month-day, for example 2027-02-15.",
  privacy: "We may show your description and photos to suppliers. We never give them your name, phone, email or address.",
  send: "Send request",
  sending: "Sending…",
  sent: "Request sent. We email you when the price is ready.",
  failed: "Couldn’t send. Check your connection and try again.",
  progress: "Progress",
  prices: "Prices",
  compare: "Compare prices",
  compareNote: "All prices are for one piece, before shipping, in shillings.",
  messages: "Messages about this request",
  photosTitle: "Your photos",
  close: "I don’t need this any more",
  closeAsk: "Close this request? We stop looking.",
  closeYes: "Close it",
  open: "Open",
  accept: "Accept this price",
  acceptTitle: "Accept this price?",
  acceptTick: "I accept this price and these terms.",
  acceptNext: "Continue to checkout",
  acceptNote: "Shipping, duties and taxes are not in this price. Nothing is ordered until you place the order.",
  notNow: "Not now",
  change: "Ask for changes",
  changeTitle: "What should change?",
  changeParts: ["Quantity", "Delivery date", "Finish or colour", "Price", "Other"],
  changeDetails: "Details",
  changeNote: "We answer with a new version. This price stays valid until its date.",
  changeSend: "Send",
  changed: "Sent. We look at it and answer you.",
  decline: "Refuse",
  declineAsk: "Refuse this price?",
  update: "Ask for a new price",
  question: "Ask a question",
  terms: "Terms",
  notOrder: "A price is not an order. We start when your payment arrives.",
  orderOpen: "Open the order",
  fixedLine: "Quantity and price are fixed by the price you accepted.",
};

export const REQUEST_GROUPS = [["", "All"], ["action", "Needs action"], ["waiting", "Waiting"], ["closed", "Closed"]];

const GROUP = { ready: "action", expired: "action", looking: "waiting", ordered: "closed", closed: "closed" };
export const inGroup = (row, group) => !group || GROUP[row.state] === group;

const count = (n) => Number(n).toLocaleString("en-US");
const plainDay = (date, year = false) => new Date(`${date}T12:00:00`).toLocaleDateString(dateLocale(), { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });
const day = (value) => serverDate(value).toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });

export const amountLine = (row) => `${count(row.quantity)} ${row.unit}, ${row.deliver_city}`;
export const neededLine = (row) => (row.needed_by ? `Needed by ${plainDay(row.needed_by, true)}` : "");

/** What is going on with a request, in one line, and how it should look: good, warn, or plain. */
export function requestState(row) {
  switch (row.state) {
    case "ready": return { text: `${row.quotes_ready === 1 ? "1 price" : `${row.quotes_ready} prices`} ready, ${row.quotes_ready === 1 ? "valid until" : "first ends"} ${plainDay(row.first_expires)}`, tone: "good" };
    case "expired": return { text: "Price expired. Ask for a new one", tone: "warn" };
    case "ordered": return { text: "Ordered", tone: "good" };
    case "closed": return { text: `Closed${row.closed_reason ? `. ${row.closed_reason}` : ""}`, tone: "plain" };
    default: return { text: row.changes_asked ? "We look at your changes" : "We are looking for you", tone: "plain" };
  }
}

/** The steps from asking to ordering. `done` steps have a tick. */
export function progress(request) {
  const priced = request.quotes.length > 0;
  const ordered = request.state === "ordered";
  return [
    { title: "Request sent", hint: day(request.created_at), done: true },
    { title: priced ? "Price ready" : "We look for it and work out the price", hint: priced ? day(request.quotes.map((q) => q.sent_at).sort()[0]) : "We email you when it is ready", done: priced },
    { title: ordered ? "Ordered" : "Accept a price and order", hint: ordered ? "" : "The price is fixed until its date", done: ordered },
  ];
}

export const isOpen = (quote) => quote.state === "offered";
export const quoteName = (quote) => `${quote.name}${quote.version > 1 ? `, version ${quote.version}` : ""}`;

export function quoteState(quote, now = new Date()) {
  const until = plainDay(quote.valid_until, true);
  if (quote.state === "expired") return `Expired on ${until}`;
  if (quote.state === "accepted") return "Accepted";
  if (quote.state === "declined") return "You refused this price";
  if (quote.state === "passed") return "You ordered another price of this request";
  const left = Math.ceil((new Date(`${quote.valid_until}T23:59:59`) - now) / 86_400_000);
  return `Valid until ${until}${left <= 7 ? `, ${left <= 1 ? "last day" : `${left} days left`}` : ""}`;
}

const days = (n) => `${n} ${n === 1 ? "day" : "days"}`;

/** [title, text] rows below a price. */
export const terms = (quote) => [
  ["Sold by", "Alladin"],
  quote.production_days ? ["Ready", `${days(quote.production_days)} after your payment arrives`] : null,
  ["Shipping", "Not included. You choose at checkout who ships"],
  ["Import duties and taxes", "Not included"],
  ["Payment", "The full amount when you order"],
  ["Currency", "Shillings (TZS), fixed for this price"],
].filter(Boolean);

/** What is different from the version before. */
export function changes(quote) {
  const old = quote.before;
  if (!old) return [];
  return [
    Number(old.unit_price_tzs) !== Number(quote.unit_price_tzs) ? `Price for one: ${exactTzs(old.unit_price_tzs)} → ${exactTzs(quote.unit_price_tzs)}` : null,
    old.quantity !== quote.quantity ? `Quantity: ${count(old.quantity)} → ${count(quote.quantity)}` : null,
    old.production_days !== quote.production_days ? `Ready in: ${old.production_days ? days(old.production_days) : "not said"} → ${quote.production_days ? days(quote.production_days) : "not said"}` : null,
  ].filter(Boolean);
}

/** [title, text] rows to compare prices with. */
export const compareRows = (quote) => [
  ["One", exactTzs(quote.unit_price_tzs)],
  [`Total for ${count(quote.quantity)}`, exactTzs(quote.total_tzs)],
  ["Ready", quote.production_days ? days(quote.production_days) : "Ask us"],
  ["Valid until", plainDay(quote.valid_until)],
];

export const newRequest = (country = "") => ({ what: "", details: "", quantity: "", unit: "pieces", target_price: "", deliver_country: country, deliver_city: "", needed_by: "" });

export const requestKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

const number = (text) => String(text).replace(/[,\s]/g, "");

/** What is missing before it can be sent, by field. */
export function requestProblems(form) {
  const problems = {};
  if (!form.what.trim()) problems.what = "Say what you need.";
  if (!/^\d+$/.test(number(form.quantity)) || Number(number(form.quantity)) < 1) problems.quantity = "Write how many you need.";
  if (!form.unit.trim()) problems.unit = "Write pieces, sets or cartons.";
  if (form.target_price && !(Number(number(form.target_price)) > 0)) problems.target_price = "Write only the number.";
  if (!form.deliver_country) problems.deliver_country = "Choose the country.";
  if (!form.deliver_city.trim()) problems.deliver_city = "Write the city.";
  if (form.needed_by && (!/^\d{4}-\d{2}-\d{2}$/.test(form.needed_by) || Number.isNaN(Date.parse(form.needed_by)))) problems.needed_by = REQUESTS.neededWrong;
  return problems;
}

/** `files`: a browser's File, or { uri, name, type } in the app. */
export function requestData(form, { files = [], currency, product, key }) {
  const data = new FormData();
  const put = (name, value) => { if (value) data.append(name, String(value)); };
  put("client_key", key);
  put("what", form.what.trim());
  put("details", form.details.trim());
  put("quantity", number(form.quantity));
  put("unit", form.unit.trim());
  if (form.target_price) {
    put("target_price", number(form.target_price));
    put("target_currency", currency ?? "TZS");
  }
  put("deliver_country", form.deliver_country);
  put("deliver_city", form.deliver_city.trim());
  put("needed_by", form.needed_by);
  put("product_id", product);
  files.forEach((file) => data.append("photos[]", file, ...(file.uri ? [] : [file.name])));
  return data;
}

/** The server's words by field; photos count as one field. */
export function serverProblems(error) {
  return Object.fromEntries(Object.entries(error?.response?.data?.errors ?? {}).map(([field, words]) => [field.split(".")[0], Array.isArray(words) ? words[0] : words]));
}
