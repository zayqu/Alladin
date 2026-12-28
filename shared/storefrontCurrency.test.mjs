import assert from "node:assert/strict";
import test from "node:test";
import { automaticStorefrontCurrency, storefrontCountry, storefrontCurrencyId } from "./storefrontCurrency.js";

const [tzs, usd, cny, kes] = ["TZS", "USD", "CNY", "KES"].map((code, i) => ({ id: i + 1, code }));
const all = [tzs, usd, cny, kes];
const local = (country, currency) => ({ country, currency });

test("shows the currency of the visitor's country", () => {
  assert.equal(automaticStorefrontCurrency(all, usd, local("CN", "CNY"), { timeZone: "Asia/Shanghai", locale: "en-US" }), cny);
  assert.equal(automaticStorefrontCurrency(all, usd, local("TZ", "TZS"), { timeZone: "Africa/Dar_es_Salaam", locale: "en-US" }), tzs);
});

test("does not guess the country in a time zone that several countries share", () => {
  assert.equal(automaticStorefrontCurrency(all, usd, local("KE", "KES"), { timeZone: "Africa/Nairobi", locale: "en-US" }), usd);
  assert.equal(automaticStorefrontCurrency(all, usd, local("KE", "KES"), { timeZone: "Africa/Nairobi", locale: "en-KE" }), kes);
  assert.equal(storefrontCountry(local("KE", "KES"), { timeZone: "Africa/Nairobi", locale: "en-GB" }), null);
});

test("uses dollars when the currency is not offered or the country is unknown", () => {
  assert.equal(automaticStorefrontCurrency(all, tzs, local("IR", "IRR"), { timeZone: "Asia/Tehran", locale: "fa-IR" }), usd);
  assert.equal(automaticStorefrontCurrency(all, tzs, null, { timeZone: "UTC" }), usd);
  assert.equal(automaticStorefrontCurrency([], usd, null, {}), null);
  assert.equal(storefrontCountry(null, { timeZone: "UTC", locale: "pt-BR" }), "BR");
});

test("keeps a valid manual preference and restores automatic selection when cleared", () => {
  assert.equal(storefrontCurrencyId(all, "3", usd), 3);
  assert.equal(storefrontCurrencyId(all, 9, usd), 2);
  assert.equal(storefrontCurrencyId(all, null, usd), 2);
});
