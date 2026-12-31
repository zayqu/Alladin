/**
 * Writes the country names in every language of ours: `node shared/i18n/countries.mjs`. The names come from Unicode (in Node),
 * so nobody translates 250 countries by hand. Needed again only for a new language or a new country.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { COUNTRY_CODES } from "../countryCodes.js";
import { LANGUAGES } from "./languages.js";

const php = readFileSync(new URL("../../api/config/delivery.php", import.meta.url), "utf8");
const names = new Map(COUNTRY_CODES.map(({ id, name }) => [name, id]));
for (const [, id, , name] of php.matchAll(/'([A-Z]{2})' => (['"])(.+?)\2,/g)) names.set(name.replace(/\\'/g, "'"), id);

for (const { code } of LANGUAGES.filter((l) => l.code !== "en")) {
  const said = new Intl.DisplayNames([code], { type: "region", fallback: "none" });
  const list = Object.fromEntries([...names].map(([name, id]) => [name, said.of(id)]).filter(([name, own]) => own && own !== name).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(new URL(`./countries/${code}.json`, import.meta.url), `${JSON.stringify(list, null, 1)}\n`);
  console.log(code, Object.keys(list).length, "of", names.size);
}
