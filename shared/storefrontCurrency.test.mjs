import assert from "node:assert/strict";
import test from "node:test";
import { automaticStorefrontCurrency, storefrontCurrencyId } from "./storefrontCurrency.js";

const tzs = { id: 1, code: "TZS" };
const usd = { id: 2, code: "USD" };
const cny = { id: 3, code: "CNY" };
const currencies = [tzs, usd, cny];

test("uses supported currencies from the device time zone", () => {
  assert.equal(automaticStorefrontCurrency(currencies, usd, { timeZone: "Africa/Dar_es_Salaam", locale: "en-US" }), tzs);
  assert.equal(automaticStorefrontCurrency(currencies, usd, { timeZone: "Asia/Shanghai", locale: "en-US" }), cny);
});

test("uses an explicit region to resolve an ambiguous or missing device time zone", () => {
  assert.equal(automaticStorefrontCurrency(currencies, usd, { timeZone: "Africa/Nairobi", locale: "sw-TZ" }), tzs);
  assert.equal(automaticStorefrontCurrency(currencies, usd, { timeZone: "UTC", locale: "zh-Hans-CN" }), cny);
  assert.equal(automaticStorefrontCurrency(currencies, usd, { timeZone: "Africa/Nairobi", locale: "en-KE" }), usd);
});

test("uses USD when the country or its currency is unavailable", () => {
  assert.equal(automaticStorefrontCurrency(currencies, tzs, { timeZone: "Europe/Paris", locale: "fr-FR" }), usd);
  assert.equal(automaticStorefrontCurrency([tzs, usd], tzs, { timeZone: "Asia/Shanghai" }), usd);
  assert.equal(automaticStorefrontCurrency([], usd, {}), null);
});

test("keeps a valid manual preference and restores automatic selection when cleared", () => {
  assert.equal(storefrontCurrencyId(currencies, "3", usd), 3);
  assert.equal(storefrontCurrencyId(currencies, 9, usd), 2);
  assert.equal(storefrontCurrencyId(currencies, null, usd), 2);
});
