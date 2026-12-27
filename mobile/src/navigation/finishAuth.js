const AUTH_SCREENS = ["Login", "Register", "ForgotPassword"];
/** Screens that send a signed-out customer to sign-in and need them back afterwards. */
const RETURN_TO = ["Checkout", "Orders", "Wishlist", "Profile", "DeleteAccount", "AccountOrderDetail", "Messages", "Conversation", "Requests", "NewRequest", "Request", "Quote", "Notifications", "NoticeSettings"];

/** After signing in or creating an account: back to where the customer was, with no sign-in page left behind the back button. */
export function finishAuth(navigation, { next, checkoutParams } = {}) {
  const routes = navigation.getState().routes.filter((route) => !AUTH_SCREENS.includes(route.name));
  if (RETURN_TO.includes(next)) routes.push({ name: next, params: checkoutParams });
  if (routes.length === 0) routes.push({ name: "Tabs" });
  navigation.reset({ index: routes.length - 1, routes });
}
