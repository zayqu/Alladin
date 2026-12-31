import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LANGUAGES } from "./languages.js";
import { collect } from "./words.mjs";

const words = [...collect().keys()];
for (const { code, name } of LANGUAGES.filter((l) => l.code !== "en")) {
  test(`every sentence of the shop and the app is there in ${name}`, () => {
    const list = JSON.parse(readFileSync(new URL(`./${code}.json`, import.meta.url), "utf8"));
    assert.deepEqual(words.filter((word) => !list[word]), [], "write these in the list");
    assert.deepEqual(Object.keys(list).filter((word) => !words.includes(word)), [], "nobody says these any more: remove them");
  });
}
