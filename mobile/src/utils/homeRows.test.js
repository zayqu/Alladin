import test from "node:test";
import assert from "node:assert/strict";
import { categoryRows, mainCategories } from "./homeRows.js";

const chairs = { id: 1, name: "Chairs" };
const tables = { id: 2, name: "Tables" };
const lamps = { id: 3, name: "Lamps" };

test("one category that fails never hides the others", () => {
  const rows = categoryRows([chairs, tables, lamps], [{ value: [{ id: 9 }] }, { error: new Error("503") }, { value: [] }]);
  assert.deepEqual(rows.map((r) => [r.title, r.products.length, Boolean(r.failed)]), [["Chairs", 1, false], ["Tables", 0, true]]);
});

test("a row that fails on refresh keeps its products, to look at only", () => {
  const before = categoryRows([chairs, tables], [{ value: [{ id: 9 }] }, { value: [{ id: 8 }] }]);
  const rows = categoryRows([chairs, tables], [{ value: [{ id: 7 }] }, { error: new Error("timeout") }], before);
  assert.deepEqual(rows.map((r) => [r.products[0].id, Boolean(r.old)]), [[7, false], [8, true]]);
});

test("only main categories, in the order of the shop", () => {
  const all = [{ id: 1, parent_id: null, sort_order: 2, product_count: 1 }, { id: 2, parent_id: 1, sort_order: 0, product_count: 9 }, { id: 3, parent_id: null, sort_order: 1, product_count: 1 }, { id: 4, parent_id: 77, sort_order: 1, product_count: 5 }];
  assert.deepEqual(mainCategories(all).map((c) => c.id), [4, 3, 1]);
});
