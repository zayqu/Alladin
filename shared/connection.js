/**
 * Why a page could not be loaded, from the error of the request:
 * offline (no answer came), busy (too many tries), missing (the server does not know this part), server (any other error).
 */
export function connectionProblem(error) {
  const status = error?.response?.status;
  if (!status) return "offline";
  if (status === 429) return "busy";
  return status === 404 || status === 405 ? "missing" : "server";
}

/** Words that count more than what the page itself says about the error. */
export const PROBLEM_WORDS = {
  busy: ["Too many tries", "Please wait a minute, then try again."],
  missing: ["This part does not work right now", "Your app and our shop do not have the same version. Update the app if there is a new one, or try again later."],
};
