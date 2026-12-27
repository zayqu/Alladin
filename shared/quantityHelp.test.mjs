import test from "node:test";
import assert from "node:assert/strict";
import { quantityHelp } from "./storefrontLabels.js";

test("the next step for 0, 9, 10 and mixed pieces", () => {
  assert.equal(quantityHelp({ chosen: 0, minimum: 10, anyColor: true }), "Choose at least 10 pieces, any colour");
  assert.equal(quantityHelp({ chosen: 9, minimum: 10, anyColor: true }), "Add 1 more to order, any colour");
  assert.equal(quantityHelp({ chosen: 10, minimum: 10 }), "");
  assert.equal(quantityHelp({ chosen: 4, inCart: 6, minimum: 10 }), "Enough together with your cart. Buy now alone needs 6 more");
  assert.equal(quantityHelp({ chosen: 2, inCart: 5, minimum: 10 }), "Add 3 more to order");
  assert.equal(quantityHelp({ chosen: 0, inCart: 10, minimum: 10 }), "");
});
