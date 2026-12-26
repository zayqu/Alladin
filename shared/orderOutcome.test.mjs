import test from "node:test";
import assert from "node:assert/strict";
import { orderOutcome } from "./orderOutcome.js";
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
});

test("the amount to pay is always the exact shillings", () => {
  assert.equal(exactTzs(648239.2), "TZS 648,240");
  assert.equal(chargeNote("manual_transfer", 648240, "TZS"), "");
  assert.match(chargeNote("manual_transfer", 648240, "USD"), /^You pay TZS 648,240\./);
  assert.match(chargeNote("paypal", 648240, "KES"), /US dollars/);
});
