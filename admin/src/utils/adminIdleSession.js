import { ADMIN_IDLE_TIMEOUT_MS, ADMIN_LAST_ACTIVITY_KEY } from "../constants/adminSession.js";

const defaultStorage = () =>
  typeof localStorage !== "undefined" ? localStorage : null;

/** True when the session has been idle longer than the allowed timeout. */
export function isIdleExpired(
  lastActivityAt,
  now = Date.now(),
  timeoutMs = ADMIN_IDLE_TIMEOUT_MS
) {
  if (lastActivityAt == null || !Number.isFinite(lastActivityAt)) {
    return true;
  }
  return now - lastActivityAt >= timeoutMs;
}

export function readLastActivityAt(storage = defaultStorage()) {
  if (!storage) return null;
  const raw = storage.getItem(ADMIN_LAST_ACTIVITY_KEY);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function writeLastActivityAt(at = Date.now(), storage = defaultStorage()) {
  if (!storage) return;
  storage.setItem(ADMIN_LAST_ACTIVITY_KEY, String(at));
}

export function clearLastActivityAt(storage = defaultStorage()) {
  if (!storage) return;
  storage.removeItem(ADMIN_LAST_ACTIVITY_KEY);
}

/** Returns true when the stored activity timestamp is past the idle limit. */
export function shouldForceAdminReLogin(storage = defaultStorage(), now = Date.now()) {
  return isIdleExpired(readLastActivityAt(storage), now);
}
