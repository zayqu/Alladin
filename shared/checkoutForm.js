// What the customer typed at checkout, kept while they go back to the cart.
// Memory only, per account: nothing personal is written to the device.
let saved = null;

export const saveCheckoutForm = (userId, form) => {
  saved = { userId, form };
};

export const readCheckoutForm = (userId) => (saved && userId != null && saved.userId === userId ? saved.form : null);

export const clearCheckoutForm = () => {
  saved = null;
};
