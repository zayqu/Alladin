import assert from "node:assert/strict";
import test from "node:test";
import { ASK_AGAIN_MS, isNewer, updateFor } from "./appUpdate.js";

const url = "https://play.google.com/store/apps/details?id=x";

test("versions are compared as numbers", () => {
  assert.equal(isNewer("1.10.0", "1.9.2"), true);
  assert.equal(isNewer("1.1.0", "1.1.0"), false);
  assert.equal(isNewer("1.0.8", "1.1.0"), false);
  assert.equal(isNewer("1.1", "1.0.8"), true);
});

test("only an older app is asked, and Later is kept for three days", () => {
  assert.equal(updateFor({ installed: "1.1.0", store: "1.1.0", url }), null);
  assert.equal(updateFor({ installed: "1.1.0", store: null, url }), null);
  assert.equal(updateFor({ installed: "1.1.0", store: "1.2.0", url: "" }), null);
  assert.deepEqual(updateFor({ installed: "1.1.0", store: "1.2.0", url }), { version: "1.2.0", url, required: false });
  const later = { installed: "1.1.0", store: "1.2.0", url, laterAt: 1000, laterVersion: "1.2.0" };
  assert.equal(updateFor({ ...later, now: 2000 }), null);
  assert.ok(updateFor({ ...later, now: 1000 + ASK_AGAIN_MS }));
  assert.ok(updateFor({ ...later, store: "1.3.0", now: 2000 }));
});

test("a required update has no Later, but never asks for what the store does not have", () => {
  assert.equal(updateFor({ installed: "1.1.0", store: "1.3.0", minimum: "1.2.0", url, laterAt: Date.now(), laterVersion: "1.3.0" }).required, true);
  assert.equal(updateFor({ installed: "1.1.0", store: "1.2.0", minimum: "1.3.0", url }).required, false);
  assert.equal(updateFor({ installed: "1.1.0", store: "1.1.0", minimum: "1.3.0", url }), null);
});
