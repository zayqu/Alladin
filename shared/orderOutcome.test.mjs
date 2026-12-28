import test from "node:test";
import assert from "node:assert/strict";
import { orderOutcome, outcomeSteps } from "./orderOutcome.js";
import { chargeNote, exactTzs } from "./settlement.js";

const kind = (order_status, payment_status, checked) => orderOutcome({ order_status, payment_status }, checked).kind;

test("only a confirmed payment is called paid", () => {
  assert.equal(kind("awaiting_fulfillment", "paid"), "paid");
  assert.equal(kind("shipped", "paid"), "paid");
  assert.equal(kind("pending_payment", "pending"), "pending");
  assert.equal(kind("pending_payment", "failed"), "pending");
  assert.equal(kind("cancelled", "unpaid"), "cancelled");
  assert.equal(kind("cancelled", "pending"), "cancelled");
  assert.equal(kind("refunded", "refunded"), "refunded");
  assert.equal(kind("pending_payment", "pending", false), "unknown");
  assert.equal(kind(undefined, undefined, false), "unknown");
  assert.equal(kind("refunded", "refunded", false), "unknown", "a copy on the phone proves no refund");
  assert.equal(kind("cancelled", "paid", false), "unknown");
  assert.match(orderOutcome({ order_status: "pending_payment", payment_status: "failed" }).title, /did not go through/);
});

test("a receipt from the customer is never called a payment", () => {
  const order = { order_status: "pending_payment", payment_status: "pending", payment_method: "manual_transfer", payment_proof: { status: "sent" } };
  assert.equal(orderOutcome(order).kind, "pending");
  assert.match(orderOutcome(order).body, /look for the money/);
  assert.equal(orderOutcome({ ...order, payment_proof: { status: "rejected" } }).title, "Order placed");
});

test("the amount to pay is always the exact shillings", () => {
  assert.equal(exactTzs(648239.2), "TZS 648,240");
  assert.equal(chargeNote("manual_transfer", 648240, "TZS"), "");
  assert.match(chargeNote("manual_transfer", 648240, "USD"), /^You pay TZS 648,240\./);
  assert.match(chargeNote("paypal", 648240, "KES"), /US dollars/);
});

test("nobody is told to pay while we do not know, or after the hold", () => {
  const order = { order_status: "pending_payment", payment_status: "pending", payment_method: "manual_transfer", shipping_by: "alladin", reserved_until: new Date(Date.now() + 60_000).toISOString() };
  const said = (o, checked = true) => { const outcome = orderOutcome(o, checked); return [outcome.title, outcome.body, outcome.step, ...outcomeSteps(o, outcome)].join(" "); };
  assert.match(said(order), /Send the payment/);
  const ended = { ...order, reserved_until: new Date(Date.now() - 60_000).toISOString() };
  for (const text of [said(order, false), said(ended), said({ ...ended, payment_status: "failed" }), said({ ...order, payment_status: "paid", order_status: "awaiting_fulfillment" }), said({ ...order, order_status: "cancelled" })]) {
    assert.doesNotMatch(text, /Send the payment|Finish the payment|Complete payment|Try again/);
  }
  assert.match(said({ ...ended, payment_proof: { status: "sent" } }), /look for your money/);
});
