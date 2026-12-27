/**
 * The first page arrives with the answers it needs (see web/public/page.php and api StorefrontPage), so the shop
 * does not have to ask for them one by one. Each is used once, and only right after loading: later it asks again.
 */
const answers = (() => {
  try {
    return JSON.parse(document.getElementById("page-data")?.textContent ?? "{}");
  } catch {
    return {};
  }
})();
const FRESH_MS = 60_000;

/** The same key the server writes: the address with its parameters in order. */
export function answerKey(url, params = {}) {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join("&");
  return query ? `${url}?${query}` : url;
}

export function takeAnswer(url, params) {
  const key = answerKey(url, params);
  const answer = answers[key];
  delete answers[key];
  return performance.now() < FRESH_MS ? answer : undefined;
}
