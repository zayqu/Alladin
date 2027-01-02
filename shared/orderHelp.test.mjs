import test from "node:test";
import assert from "node:assert/strict";
import { holdState, orderNext, orderTurn } from "./orderHelp.js";
import { accountNumber, copyAmount } from "./settlement.js";

const order = { order_status: "pending_payment", payment_status: "pending", payment_method: "manual_transfer", reserved_until: "2026-12-30T10:00:00+00:00" };

test("a hold ends, and says nothing once paid, cancelled or never set", () => {
  assert.equal(holdState(order, Date.parse("2026-12-29T10:00:00Z")), "kept");
  assert.equal(holdState(order, Date.parse("2026-12-31T10:00:00Z")), "ended");
  assert.equal(holdState({ ...order, payment_status: "paid" }), null);
  assert.equal(holdState({ ...order, order_status: "cancelled" }), null);
  assert.equal(holdState({ ...order, reserved_until: null }), null);
});

test("every open order says what happens next, a finished one nothing", () => {
  for (const status of ["pending_payment", "awaiting_fulfillment", "processing", "shipped"]) {
    for (const shipping_by of ["alladin", "own_agent"]) assert.ok(orderNext({ ...order, order_status: status, shipping_by }));
  }
  for (const status of ["delivered", "cancelled", "refunded"]) assert.equal(orderNext({ ...order, order_status: status }), null);
  assert.match(orderNext({ order_status: "processing" }, { status: "accepted" }), /Send the shipping money/);
});

test("the list says when the shipping waits for the customer", () => {
  const packed = { order_status: "processing", payment_status: "paid" };
  assert.match(orderTurn({ ...packed, shipping_quote: { status: "offered" } }), /accept the shipping price/);
  assert.match(orderTurn({ ...packed, shipping_quote: { status: "accepted" } }), /pay the shipping/);
  for (const status of ["paid", "expired", "declined"]) assert.equal(orderTurn({ ...packed, shipping_quote: { status } }), null);
  assert.equal(orderTurn({ ...packed, shipping_quote: null }), null);
});

test("only a certain account number can be copied, and amounts are only digits", () => {
  const bank = "Bank: Example Bank\nAccount name: Alladin 2020\nAccount number: 0150 1234 56700\nPhone: +86 131 0000 0000";
  assert.equal(accountNumber(bank), "0150123456700");
  assert.equal(accountNumber(`${bank}\nAccount number (USD): 0150 9999 99999`), null);
  assert.equal(accountNumber("Pay to 0150123456700"), null);
  assert.equal(accountNumber(null), null);
  assert.equal(copyAmount("592019.2"), "592020");
});
