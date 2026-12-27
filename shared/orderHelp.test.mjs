import test from "node:test";
import assert from "node:assert/strict";
import { holdState, orderNext } from "./orderHelp.js";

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
