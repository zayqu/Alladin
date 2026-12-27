/** The "new version" message in the app. The version numbers come from Admin > General Settings. */
export const APP_UPDATE = {
  title: "A new version of Alladin is ready",
  body: "Update the app to get the latest features and fixes.",
  requiredTitle: "Please update Alladin",
  requiredBody: "This version no longer works with the shop. Update the app to continue.",
  update: "Update",
  later: "Later",
};

/** After "Later", the message stays away this long. */
export const ASK_AGAIN_MS = 3 * 24 * 60 * 60 * 1000;

/** Is version a newer than version b? "1.10.0" is newer than "1.9.2". */
export function isNewer(a, b) {
  const [x, y] = [a, b].map((v) => String(v ?? "").split(".").map((n) => Number.parseInt(n, 10) || 0));
  for (let i = 0; i < 3; i += 1) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

/**
 * What to show on this phone, or null. `store` is the newest version in this phone's app store:
 * nobody is asked to update to something the store does not have yet.
 */
export function updateFor({ installed, store, minimum, url, laterAt = 0, laterVersion = null, now = Date.now() }) {
  if (!installed || !store || !url || !isNewer(store, installed)) return null;
  if (minimum && isNewer(minimum, installed) && !isNewer(minimum, store)) return { version: store, url, required: true };
  if (laterVersion === store && now - laterAt < ASK_AGAIN_MS) return null;
  return { version: store, url, required: false };
}
