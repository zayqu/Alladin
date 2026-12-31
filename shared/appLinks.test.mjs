import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

test("the shop allows its own Android app to open shop links", () => {
  const { android } = read("../mobile/app.json").expo;
  const [link] = read("../web/public/.well-known/assetlinks.json");
  assert.equal(link.target.package_name, android.package);
  assert.match(link.target.sha256_cert_fingerprints[0], /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  const [filter] = android.intentFilters;
  assert.equal(filter.autoVerify, true);
  // A password link belongs to the website: the app has no page for it.
  assert.ok(filter.data.every((d) => d.host === "alladinevents.com" && !d.pathPrefix.startsWith("/auth")));
});
