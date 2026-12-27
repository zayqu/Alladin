/* After a bank transfer the customer sends the receipt inside the order. Only the shop can say that the money arrived. */
export const PROOF = {
  start: "I have paid",
  title: "Show us your payment",
  body: "Add a photo of the bank receipt, or paste the message from your bank. One is enough.",
  photo: "Photo or PDF of the receipt",
  addPhoto: "Add a photo of the receipt",
  changePhoto: "Choose another photo",
  message: "Message from your bank",
  messageHint: "Paste it here, or write the bank’s reference number",
  send: "Send",
  sending: "Sending…",
  cancel: "Not now",
  sentTitle: "We got your receipt",
  sentBody: "Now we look for the money in our bank account. We email you when we find it. You don’t need to do anything.",
  again: "Send a different receipt",
  rejectedTitle: "We could not find your money yet",
  failed: "Could not send. Check your connection and try again.",
  nothing: "Add a photo, or paste the message from your bank.",
};

/** A receipt is with the shop and waits for an answer. */
export const proofWaiting = (order) => order?.payment_proof?.status === "sent" && order.payment_status !== "paid" && order.order_status === "pending_payment";

/** The form for the server, or null when there is nothing to send. The file is a File on the web and { uri, name, type } in the app. */
export function proofForm(file, message) {
  const text = message.trim();
  if (!file && text.length < 4) return null;
  const form = new FormData();
  if (file) form.append("file", file, ...(file.uri ? [] : [file.name]));
  if (text) form.append("message", text);
  return form;
}

/** The words the server answered with, or the general ones. */
export const proofError = (error) => {
  const data = error?.response?.data;
  return data?.errors?.file?.[0] ?? Object.values(data?.errors ?? {})[0]?.[0] ?? (typeof data?.error === "string" ? data.error : PROOF.failed);
};
