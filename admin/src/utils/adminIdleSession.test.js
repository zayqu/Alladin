import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clearLastActivityAt,
  isIdleExpired,
  readLastActivityAt,
  shouldForceAdminReLogin,
  writeLastActivityAt,
} from "./adminIdleSession.js";
import { ADMIN_IDLE_TIMEOUT_MS, ADMIN_LAST_ACTIVITY_KEY } from "../constants/adminSession.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe("adminIdleSession", () => {
  it("isIdleExpired returns false within the timeout window", () => {
    const now = 1_700_000_000_000;
    const last = now - ADMIN_IDLE_TIMEOUT_MS + 1;
    assert.equal(isIdleExpired(last, now), false);
  });

  it("isIdleExpired returns true at exactly the timeout boundary", () => {
    const now = 1_700_000_000_000;
    const last = now - ADMIN_IDLE_TIMEOUT_MS;
    assert.equal(isIdleExpired(last, now), true);
  });

  it("isIdleExpired returns true when last activity is missing", () => {
    assert.equal(isIdleExpired(null), true);
    assert.equal(isIdleExpired(undefined), true);
  });

  it("read/write/clear last activity in storage", () => {
    const storage = createMemoryStorage();
    assert.equal(readLastActivityAt(storage), null);

    writeLastActivityAt(12345, storage);
    assert.equal(readLastActivityAt(storage), 12345);
    assert.equal(storage.getItem(ADMIN_LAST_ACTIVITY_KEY), "12345");

    clearLastActivityAt(storage);
    assert.equal(readLastActivityAt(storage), null);
  });

  it("shouldForceAdminReLogin uses stored timestamp", () => {
    const storage = createMemoryStorage();
    const now = 2_000_000_000_000;

    writeLastActivityAt(now - ADMIN_IDLE_TIMEOUT_MS - 1, storage);
    assert.equal(shouldForceAdminReLogin(storage, now), true);

    writeLastActivityAt(now - 60_000, storage);
    assert.equal(shouldForceAdminReLogin(storage, now), false);
  });
});
