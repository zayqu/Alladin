import test from "node:test";
import assert from "node:assert/strict";
import { serverDate } from "./serverTime.js";

test("server times are read as UTC, with or without a zone", () => {
  for (const value of ["2026-12-27 00:06:00", "2026-12-27T00:06:00.000000Z", "2026-12-27T03:06:00+03:00"]) {
    assert.equal(serverDate(value).toISOString(), "2026-12-27T00:06:00.000Z");
  }
});
