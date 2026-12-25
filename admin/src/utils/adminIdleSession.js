import { ADMIN_IDLE_MINUTES_KEY, ADMIN_IDLE_TIMEOUT_MS, ADMIN_LAST_ACTIVITY_KEY } from "../constants/adminSession.js";

const defaultStorage = () =>
  typeof localStorage !== "undefined" ? localStorage : null;

/** The time set in the admin, remembered so it also applies while the page is loading. */
export function idleTimeoutMs(storage = defaultStorage()) {
  const minutes = Number(storage?.getItem(ADMIN_IDLE_MINUTES_KEY));
  return minutes >= 10 ? minutes * 60_000 : ADMIN_IDLE_TIMEOUT_MS;
}

export function saveIdleMinutes(minutes, storage = defaultStorage()) {
  if (Number(minutes) >= 10) storage?.setItem(ADMIN_IDLE_MINUTES_KEY, String(minutes));
}

/** True when the session has been idle longer than the allowed timeout. */
export function isIdleExpired(
  lastActivityAt,
  now = Date.now(),
  timeoutMs = idleTimeoutMs()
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
