/**
 * Why a page could not be loaded, from the error of the request:
 * offline (no answer came), busy (too many tries), missing (the server does not know this part), server (any other error).
 */
export function connectionProblem(error) {
  const status = error?.response?.status;
  if (error?.wrongAnswer) return "server";
  if (!status) return "offline";
  if (status === 429) return "busy";
  return status === 404 || status === 405 ? "missing" : "server";
}

/** The server did answer, but with something we cannot read. That is never the internet. */
export const wrongAnswer = (message) => Object.assign(new Error(message), { wrongAnswer: true });

/** Milliseconds until the next try by itself: longer after each failure, never all phones at once, and as long as the server asks. */
export function retryDelay(failures, error, chance = Math.random()) {
  const asked = Number(error?.response?.headers?.["retry-after"]);
  const wait = Math.min(300_000, 10_000 * 2 ** Math.min(failures - 1, 8));
  return Math.round(Math.max(wait, Number.isFinite(asked) ? Math.min(asked, 3600) * 1000 : 0) * (1 + chance * 0.3));
}

/** Words that count more than what the page itself says about the error. */
export const PROBLEM_WORDS = {
  busy: ["Too many tries", "Please wait a minute, then try again."],
  missing: ["This part does not work right now", "Your app and our shop do not have the same version. Update the app if there is a new one, or try again later."],
};
