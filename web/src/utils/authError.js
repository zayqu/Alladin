/** User-facing message from a sign-in / sign-up API error. */
export function getAuthErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const status = error?.response?.status;
  const apiMsg = error?.response?.data?.error ?? error?.response?.data?.message;

  if (apiMsg && typeof apiMsg === "string") {
    return apiMsg;
  }

  if (status === 404) {
    return "No account found for this phone number. Create an account first.";
  }
  if (status === 401) {
    return "Incorrect password. Check your password and try again.";
  }
  if (status === 409) {
    return "This phone number is already registered.";
  }
  if (status === 422) {
    return "Please check your details and try again.";
  }
  if (status === 500) {
    return "Server error. Please try again in a moment.";
  }
  if (!error?.response) {
    return "Could not reach the server. Check your connection and try again.";
  }

  return fallback;
}

export function isPhoneAlreadyRegistered(error) {
  return error?.response?.status === 409;
}

export function isWrongPassword(error) {
  return error?.response?.status === 401;
}

export function isAccountNotFound(error) {
  return error?.response?.status === 404;
}
