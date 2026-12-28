import assert from "node:assert/strict";
import test from "node:test";
import { changes, inGroup, newRequest, progress, quoteState, requestData, requestProblems, requestState } from "./requests.js";

const quote = { state: "offered", name: "Q-1001", version: 2, quantity: 200, unit_price_tzs: 55000, production_days: 25, valid_until: "2027-01-10", sent_at: "2027-01-03T08:00:00Z", before: { version: 1, unit_price_tzs: 58214, production_days: 30, quantity: 200 } };

test("a request says what happens now and stands in the right group", () => {
  assert.match(requestState({ state: "ready", quotes_ready: 2, first_expires: "2027-01-10" }).text, /^2 prices ready, first ends/);
  assert.equal(requestState({ state: "looking", changes_asked: true }).text, "We look at your changes");
  assert.equal(inGroup({ state: "expired" }, "action"), true);
  assert.equal(inGroup({ state: "ordered" }, "waiting"), false);
});

test("a new version shows only what changed", () => {
  assert.deepEqual(changes(quote), ["Price for one: TZS 58,214 → TZS 55,000", "Ready in: 30 days → 25 days"]);
  assert.deepEqual(changes({ ...quote, before: null }), []);
});

test("the last days are counted", () => {
  assert.match(quoteState(quote, new Date("2027-01-08T10:00:00")), /3 days left$/);
  assert.match(quoteState(quote, new Date("2027-01-10T10:00:00")), /last day$/);
  assert.deepEqual(progress({ state: "ready", created_at: "2027-01-01T08:00:00Z", quotes: [quote] }).map((s) => s.done), [true, true, false]);
});

test("a request is checked before it is sent, and numbers may have commas", () => {
  assert.deepEqual(Object.keys(requestProblems(newRequest())), ["what", "quantity", "deliver_country", "deliver_city"]);
  const form = { ...newRequest(), what: "Chair", quantity: "1,200", target_price: "55,000", deliver_country: "Brazil", deliver_city: "Recife", needed_by: "2027-02-30x" };
  assert.deepEqual(Object.keys(requestProblems(form)), ["needed_by"]);
  const data = requestData({ ...form, needed_by: "" }, { key: "k", currency: "USD" });
  assert.deepEqual([data.get("quantity"), data.get("target_price"), data.get("target_currency"), data.get("needed_by")], ["1200", "55000", "USD", null]);
});
