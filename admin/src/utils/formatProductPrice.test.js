import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { convertWithRates, formatWithRates } from "../../../shared/productPriceMath.js";

const RATES = [
  { id: 1, code: "TZS", symbol: "TZS", rate_to_tzs: 1, decimal_places: 0 },
  { id: 2, code: "USD", symbol: "$", rate_to_tzs: 2600, decimal_places: 2 },
];

const USD = RATES[1];
const TZS = RATES[0];

// \u00a0: the symbol and the number never end up on two lines.
describe("productPriceMath", () => {
  it("converts TZS product price to USD", () => {
    assert.equal(convertWithRates(26000, "TZS", USD, RATES), 10);
    assert.equal(formatWithRates(26000, "TZS", USD, RATES), "$\u00a010.00");
  });

  it("converts USD product price to TZS display", () => {
    assert.equal(formatWithRates(10, "USD", TZS, RATES), "TZS\u00a026,000");
  });

  it("returns em dash for invalid amounts", () => {
    assert.equal(formatWithRates("nope", "USD", USD, RATES), "—");
  });
});
