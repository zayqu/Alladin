import assert from "node:assert/strict";
import test from "node:test";
import { orderNext } from "./orderHelp.js";
import { orderOutcome, outcomeSteps } from "./orderOutcome.js";
import { paidInTotal, shippingText, showsShippingQuote } from "./shipping.js";

const money = (n) => `TZS ${Number(n)}`;
const paid = { order_status: "awaiting_fulfillment", payment_status: "paid", shipping_by: "alladin", total_tzs: "600000", shipping_fee_tzs: "0" };

test("a paid order without its pieces promises neither packing nor shipping, and asks for no money", () => {
  const order = { ...paid, stock_review: true };
  const outcome = orderOutcome(order);
  assert.equal(outcome.title, "Payment received");
  assert.deepEqual(outcomeSteps(order, outcome), []);
  assert.equal(showsShippingQuote(order), false);
  assert.doesNotMatch(`${outcome.body} ${orderNext(order)}`, /pack|ship|send the payment/i);
  assert.match(outcome.body, /don’t pay again/);
});

test("goods and shipping are counted together only when both are paid", () => {
  const quote = { status: "paid", amount_tzs: "50000", received_tzs: "50000" };
  assert.equal(paidInTotal(paid, quote), 650000);
  assert.equal(paidInTotal(paid, { ...quote, status: "accepted" }), null);
  assert.equal(paidInTotal({ ...paid, payment_status: "refunded" }, quote), null);
  assert.equal(shippingText(paid, { ...quote, refund: "kept" }, money), "TZS 50000, paid, not given back");
  assert.equal(shippingText(paid, { ...quote, refund: "returned" }, money), "TZS 50000, given back");
  assert.equal(showsShippingQuote({ ...paid, order_status: "delivered" }), false);
});
