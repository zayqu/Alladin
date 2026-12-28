import assert from "node:assert/strict";
import test from "node:test";
import { readPieces, typedPieces } from "./quantity.js";
import { problemItems } from "./orderProblems.js";

test("only whole pieces are read, and never another number than the one typed", () => {
  for (const [text, pieces] of [["10", 10], [" 12 ", 12], ["1,200", 1200], ["12 000", 12000], ["0", 0]]) assert.equal(readPieces(text), pieces);
  for (const text of ["10.5", "10,5", "-10", "ten", "", "1e3", "99999999", "1,2000", null]) assert.equal(readPieces(text), null, String(text));
  assert.deepEqual(typedPieces("10.5", { value: 17, min: 10 }).value, 17);
  assert.match(typedPieces("10.5", { value: 17, min: 10 }).problem, /kept 17/);
  assert.deepEqual(typedPieces("4", { value: 17, min: 10 }), { value: 10, problem: "The smallest number here is 10." });
  assert.equal(typedPieces("90", { value: 17, min: 10, max: 40 }).value, 40);
  assert.deepEqual(typedPieces("25", { value: 17, min: 10, max: 40 }), { value: 25, problem: "" });
});

test("two order lines with the same name can be told apart", () => {
  const line = (id, product_name, unit_price_tzs, quantity = 10) => ({ id, product_name, unit_price_tzs, quantity });
  assert.deepEqual(problemItems([line(1, "Oval chair", 60000), line(2, "Oval chair", 70000), line(3, "Lamp", 5000)]).map((i) => i.label), ["Oval chair, 10 × TZS 60,000", "Oval chair, 10 × TZS 70,000", "Lamp"]);
  assert.deepEqual(problemItems([line(1, "Oval chair", 60000), line(2, "Oval chair", 60000)]).map((i) => i.label), ["Oval chair, 10 × TZS 60,000 (line 1)", "Oval chair, 10 × TZS 60,000 (line 2)"]);
});
