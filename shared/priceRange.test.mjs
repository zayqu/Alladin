import test from "node:test";
import assert from "node:assert/strict";
import { cleanPriceRange, priceRangeIn } from "./productPriceMath.js";

const usd = { code: "USD", decimal_places: 2, rate_to_tzs: 2600 };
const tzs = { code: "TZS", decimal_places: 0, rate_to_tzs: 1 };

test("a budget stays the same in another currency", () => {
  assert.deepEqual(priceRangeIn({ max: "24", code: "USD" }, tzs, [usd, tzs]), { min: "", max: "62400", code: "TZS" });
  assert.deepEqual(priceRangeIn({ min: "62400", code: "TZS" }, usd, [usd, tzs]), { min: "24", max: "", code: "USD" });
  assert.deepEqual(priceRangeIn({ max: "24", code: "USD" }, usd, [usd, tzs]), { min: "", max: "24", code: "USD" });
});

test("without a rate it says the currency that was typed", () => {
  assert.deepEqual(priceRangeIn({ max: "24", code: "EUR" }, tzs, [usd, tzs]), { min: "", max: "24", code: "EUR" });
});

test("mixed up or empty limits are put right", () => {
  assert.deepEqual(cleanPriceRange("50", "20"), { min: "20", max: "50" });
  assert.deepEqual(cleanPriceRange("0", "1.2.3"), { min: "", max: "" });
});
