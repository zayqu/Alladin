import test from "node:test";
import assert from "node:assert/strict";
import { NO_ANSWER_YET, toReview, withReviews, withoutReviews } from "./reviews.js";

test("a failed answer never looks like a product without reviews", () => {
  assert.equal(withoutReviews(NO_ANSWER_YET).rows, null);
  assert.equal(withReviews(NO_ANSWER_YET, "<html>", 1).rows, null);
  assert.deepEqual(withReviews(NO_ANSWER_YET, { reviews: [], total: 0, average: null }, 1).rows, []);
});

test("more reviews are added once, and a failed page keeps the ones on screen", () => {
  const first = withReviews(NO_ANSWER_YET, { reviews: [{ id: 3, rating: 5 }, { id: 2, rating: 4 }], total: 3, average: 4.3 }, 1);
  const both = withReviews(first, { reviews: [{ id: 2, rating: 4 }, { id: 1, rating: 4 }], total: 3, average: 4.3 }, 2);
  assert.deepEqual(both.rows.map((r) => r.id), [3, 2, 1]);
  assert.equal(both.average, 4.3);
  assert.equal(withoutReviews(first).rows.length, 2);
});

test("a customer is asked once for each product, and only when the goods arrived", () => {
  const items = [{ product_id: 1, product_slug: "a" }, { product_id: 1, product_slug: "a" }, { product_id: 2, product_slug: "b", reviewed: true }, { product_id: 3, product_slug: null }];
  const order = { order_status: "delivered", payment_status: "paid" };
  assert.deepEqual(toReview(order, items).map((i) => i.product_id), [1]);
  assert.deepEqual(toReview({ ...order, order_status: "shipped" }, items), []);
});
