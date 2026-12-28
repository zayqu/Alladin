/* Photos and papers that show the goods were handed over: the same words in the shop, the app and the admin. */
import { OWN_AGENT } from "./shipping.js";

export const HANDOVER = {
  title: "Proof of handover",
  body: (order) => (order.shipping_by === OWN_AGENT ? `What we gave to ${order.agent_name || "your agent"}, and what they signed.` : "Photos and papers of your shipment."),
  photo: "Photo",
  pdf: "PDF paper",
  open: "Open",
  pdfInApp: "Open this one on our website, in your order.",
  close: "Close",
};
