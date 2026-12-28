import assert from "node:assert/strict";
import test from "node:test";
import { basketOf, checkoutAttempt, reviewedBasket } from "./checkoutAttempt.js";
import { lineTzs } from "./productPriceMath.js";
import { exactTzs } from "./settlement.js";

const gold = { product_id: 1, color: "Gold", quantity: 6, price_tzs: 1000 };
const silver = { product_id: 1, color: "Silver", quantity: "4", price_tzs: 1000 };

test("the same basket keeps its key for a day, another basket gets a new one", () => {
  const basket = basketOf({ userId: 5, items: [gold, silver], coupon: "ten" });
  const first = checkoutAttempt(null, basket, 1000);
  assert.ok(first.key.length >= 8 && first.key.length <= 64);
  assert.equal(checkoutAttempt(first, basketOf({ userId: 5, items: [silver, gold], coupon: " TEN " }), 2000).key, first.key);
  assert.notEqual(checkoutAttempt(first, basketOf({ userId: 5, items: [gold], coupon: "ten" }), 2000).key, first.key);
  assert.notEqual(checkoutAttempt(first, basketOf({ userId: 6, items: [gold, silver], coupon: "ten" }), 2000).key, first.key);
  assert.notEqual(checkoutAttempt(first, basket, 1000 + 86_400_001).key, first.key);
});

test("tells the server what was on screen", () => {
  assert.deepEqual(reviewedBasket([silver], 4000), { reviewed: [{ product_id: 1, color: "Silver", quantity: 4, price_tzs: 1000 }], reviewed_total_tzs: 4000 });
});

test("a line is whole shillings times the quantity, whatever the currency on screen", () => {
  const rates = [{ code: "USD", rate_to_tzs: 2846.9 }];
  assert.equal(lineTzs(22.77, 10, "USD", rates), 648_240);
  assert.equal(lineTzs(6955, 10, "TZS", rates), 69_550);
  assert.equal(exactTzs(lineTzs(22.77, 10, "USD", rates)), "TZS 648,240");
  assert.equal(lineTzs(5, 1, "XXX", rates), null);
});
