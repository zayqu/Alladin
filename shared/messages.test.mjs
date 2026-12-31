import test from "node:test";
import assert from "node:assert/strict";
import { shippingConsent, shippingPayload, shippingSpeeds } from "./shipping.js";
import { businessLines, helpQuestions } from "./help.js";
import { dayAbove, mergeMessages, previewText, refusal } from "./messages.js";

test("messages stay in order and show once", () => {
  const merged = mergeMessages([{ id: 2, body: "a" }, { id: 3, body: "b" }], [{ id: 3, body: "b" }, { id: 1, body: "old" }]);
  assert.deepEqual(merged.map((m) => m.id), [1, 2, 3]);
});

test("a day is written once", () => {
  const list = ["2026-12-26 09:00:00", "2026-12-26 10:00:00", "2026-12-27 12:00:00"].map((created_at) => ({ created_at }));
  assert.ok(dayAbove(list, 0));
  assert.equal(dayAbove(list, 1), null);
  assert.ok(dayAbove(list, 2));
});

test("a lost connection can be tried again, a refused message says why", () => {
  assert.equal(refusal({}), "");
  assert.equal(refusal({ response: { status: 503 } }), "");
  assert.equal(refusal({ response: { status: 422, data: { errors: { file: ["This file is too big."] } } } }), "This file is too big.");
});

test("the list says who wrote last", () => {
  assert.equal(previewText({ text: "Hello", mine: true }), "You: Hello");
  assert.equal(previewText({ text: null, file: "photo", mine: false }), "Photo");
});

test("business details show only when they are complete", () => {
  const all = { store_name: "Alladin", address: "Street 1, China", phone: "+86 1", email: "a@b.c" };
  assert.equal(businessLines(all).length, 4);
  assert.deepEqual(businessLines({ ...all, address: null }), []);
});

test("the delivery time shows only when the owner wrote it", () => {
  const brand = { delivery_time: "30 to 35 days after payment" };
  assert.match(shippingConsent(brand), /pay it separately\. Delivery takes about 30 to 35 days/);
  assert.doesNotMatch(shippingConsent({}), /Delivery/);
  // Express is only a choice when the owner says how long it takes.
  const form = { shipping_by: "alladin", shipping_speed: "express" };
  assert.deepEqual([shippingSpeeds(brand).length, shippingPayload(form, brand).shipping_speed], [0, undefined]);
  const fast = { ...brand, express_time: "7 days" };
  assert.deepEqual([shippingSpeeds(fast).length, shippingPayload(form, fast).shipping_speed, shippingPayload({}, fast).shipping_speed], [2, "express", "normal"]);
  assert.match(shippingConsent(fast, "express"), /about 7 days/);
  assert.equal(shippingPayload({ ...form, shipping_by: "own_agent" }, fast).shipping_speed, undefined);
  assert.equal(helpQuestions(brand).length, helpQuestions({}).length + 1);
});
