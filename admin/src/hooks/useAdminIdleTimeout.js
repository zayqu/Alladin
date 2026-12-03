import React from "react";
import { ADMIN_IDLE_TIMEOUT_MS } from "@/constants/adminSession.js";
import {
  clearLastActivityAt,
  isIdleExpired,
  readLastActivityAt,
  writeLastActivityAt,
} from "@/utils/adminIdleSession.js";

const ACTIVITY_EVENTS = ["mousedown", "keydown", "click", "scroll", "touchstart", "mousemove"];
const CHECK_INTERVAL_MS = 10_000;
const ACTIVITY_WRITE_THROTTLE_MS = 15_000;

/**
 * Signs the user out when the admin panel has been idle for ADMIN_IDLE_TIMEOUT_MS.
 * Activity is tracked in localStorage so returning to a tab or refreshing the page
 * still enforces the timeout.
 */
export function useAdminIdleTimeout({ enabled, onIdle }) {
  const onIdleRef = React.useRef(onIdle);
  const lastWriteRef = React.useRef(0);
  const expiringRef = React.useRef(false);

  React.useEffect(() => {
    onIdleRef.current = onIdle;
  }, [onIdle]);

  const expireIfNeeded = React.useCallback(() => {
    if (!enabled || expiringRef.current) return false;
    const lastActivityAt = readLastActivityAt();
    if (!isIdleExpired(lastActivityAt)) return false;

    expiringRef.current = true;
    clearLastActivityAt();
    onIdleRef.current?.();
    return true;
  }, [enabled]);

  const touchActivity = React.useCallback(() => {
    if (!enabled || expiringRef.current) return;
    const now = Date.now();
    if (now - lastWriteRef.current < ACTIVITY_WRITE_THROTTLE_MS) return;
    lastWriteRef.current = now;
    writeLastActivityAt(now);
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) return undefined;

    if (expireIfNeeded()) return undefined;

    writeLastActivityAt(Date.now());
    lastWriteRef.current = Date.now();

    const onActivity = () => touchActivity();

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        expireIfNeeded();
      }
    };

    ACTIVITY_EVENTS.forEach((event) => {
      window.addEventListener(event, onActivity, { passive: true });
    });
    document.addEventListener("visibilitychange", onVisibility);

    const intervalId = window.setInterval(() => {
      expireIfNeeded();
    }, CHECK_INTERVAL_MS);

    return () => {
      ACTIVITY_EVENTS.forEach((event) => {
        window.removeEventListener(event, onActivity);
      });
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(intervalId);
    };
  }, [enabled, expireIfNeeded, touchActivity]);

  return { touchActivity, expireIfNeeded };
}

export { ADMIN_IDLE_TIMEOUT_MS };
