import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LANGUAGES, startLanguage } from "./i18n/languages.js";
import { countrySelectLabel } from "./countryCodes.js";
import { countryChoices, countryName, dateLocale, setLanguage, translate, translateProps } from "./i18n/translate.js";

const list = (code) => JSON.parse(readFileSync(new URL(`./i18n/${code}.json`, import.meta.url), "utf8"));
const holes = (text) => (text.match(/\{\d\}/g) ?? []).sort().join();

test("each translation keeps the changing parts", () => {
  for (const { code } of LANGUAGES.filter((l) => l.code !== "en")) {
    assert.deepEqual(Object.entries(list(code)).filter(([key, said]) => !said.trim() || holes(key) !== holes(said)), [], code);
  }
});

test("the language follows the choice, then the phone, then the country", () => {
  const at = (timeZone, ...locales) => ({ timeZone, locales });
  assert.equal(startLanguage("es", at("Europe/Paris", "fr-FR")), "es");
  assert.equal(startLanguage(null, at("Africa/Dar_es_Salaam", "en-US")), "sw");
  assert.equal(startLanguage(null, at("Africa/Nairobi", "en-TZ")), "sw");
  assert.equal(startLanguage(null, at("Africa/Nairobi", "en-US")), "en");
  assert.equal(startLanguage(null, at("Africa/Kinshasa", "en-GB")), "fr");
  assert.equal(startLanguage(null, at("America/Argentina/Salta", "en-US")), "es");
  assert.equal(startLanguage(null, at("Africa/Dar_es_Salaam", "pt-BR")), "pt");
  assert.equal(startLanguage(null, at("Europe/Paris", "de-DE")), "en");
  assert.equal(startLanguage(null, at("America/New_York", "en-US")), "en");
  assert.equal(startLanguage("xx"), "en");
});

test("a sentence is translated as a whole, also with changing parts", () => {
  setLanguage("fr", list("fr"));
  assert.equal(translate("Add to cart"), list("fr")["Add to cart"]);
  assert.equal(translate("Ships to:"), `${list("fr")["Ships to"]}:`);
  assert.equal(translate("Orders (2)"), `${list("fr").Orders} (2)`);
  assert.equal(translate(" Cart "), ` ${list("fr").Cart} `);
  assert.equal(translate("Show 12 products"), list("fr")["Show {0} products"].replace("{0}", "12"));
  assert.equal(translate("We bring it to your agent (Li) in Yiwu. They ship it to you."), "Nous l’apportons à votre transitaire (Li), Yiwu. Ils vous l’expédient.");
  assert.deepEqual(translateProps({ children: ["Show ", 5, " products"] }).children, [translate("Show 5 products"), null, null]);
  const icon = { type: "svg" };
  assert.deepEqual(translateProps({ children: [icon, "Cart"] }).children, [icon, list("fr").Cart]);
  assert.equal(dateLocale(), "fr");
});

test("somebody's own words stay", () => {
  setLanguage("fr", list("fr"));
  assert.equal(translate("Ready to assemble chair"), "Ready to assemble chair");
  assert.equal(translate("Red pieces"), "Red pieces");
  assert.equal(translate("120"), "120");
  assert.equal(translate("Order from 10 pieces. Mix colours on selected designs."), "Order from 10 pieces. Mix colours on selected designs.");
  assert.equal(translate("ALL-12 · Cart"), `ALL-12 · ${list("fr").Cart}`);
  const mine = { "data-own": "1", children: "Delivered" };
  assert.equal(translateProps(mine), mine);
  setLanguage("en");
  assert.equal(translate("Cart"), "Cart");
});

test("countries have their own name in each language, and keep the English one for the server", () => {
  const countries = JSON.parse(readFileSync(new URL("./i18n/countries/fr.json", import.meta.url), "utf8"));
  setLanguage("fr", list("fr"), countries);
  assert.equal(countryName("Germany"), "Allemagne");
  assert.equal(countryName("Nowhere"), "Nowhere");
  assert.deepEqual(countryChoices(["Zambia", "Germany", "Spain"]), [
    { name: "Germany", shown: "Allemagne" }, { name: "Spain", shown: "Espagne" }, { name: "Zambia", shown: "Zambie" },
  ]);
  assert.match(countrySelectLabel("DE"), /\+49 Allemagne$/);
  setLanguage("en");
  assert.equal(countryName("Germany"), "Germany");
});
