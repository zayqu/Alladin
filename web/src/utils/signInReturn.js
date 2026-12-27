import { useLocation } from "react-router-dom";

/** For links to sign-in: come back to this page. */
export function useReturnHere() {
  const { pathname, search } = useLocation();
  return { from: `${pathname}${search}` };
}

/*
 * The reset link in the email opens a new tab, which knows nothing of the page the customer came from.
 * So that place is kept on the device for two hours and used once.
 */
const KEY = "alladin-after-reset";

export function keepReturn(from) {
  try {
    if (from) localStorage.setItem(KEY, JSON.stringify({ from, until: Date.now() + 7_200_000 }));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
}

export function takeReturn() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY));
    localStorage.removeItem(KEY);
    // Only a page of this shop.
    return kept?.until > Date.now() && /^\/(?!\/)/.test(kept.from) ? { from: kept.from } : undefined;
  } catch {
    return undefined;
  }
}
