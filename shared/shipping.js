/* Who ships an order, and the shipping price sent after packing. The same words on the website, app and admin. */
export const OWN_AGENT = "own_agent";

export const SHIPPING_CHOICES = [
  { value: "alladin", label: "Alladin ships it", hint: "We pack your order, then send you the shipping price. You accept it before you pay it." },
  { value: OWN_AGENT, label: "My own agent in China", hint: "Only for an agent in China: we bring the goods to them there. You pay them for shipping to your country." },
];

export const SHIPPING = {
  question: "Who ships your order?",
  consent: "I understand that shipping is not in this total. I get the price after packing and pay it separately.",
  consentRequired: "Tick that shipping is paid separately, or choose your own agent.",
  agentTitle: "Your agent in China",
  agentName: "Agent or company name",
  agentPhone: "Agent’s phone or WeChat number",
  agentAddress: "Agent’s address in China",
  agentCity: "City in China",
  agentMark: "Shipping mark (optional)",
  agentMarkHint: "The code your agent gave you, so they know the goods are yours.",
  waiting: "We pack your order first. Then the shipping price shows here and in your email.",
  offered: "Your order is packed. This is the price to ship it.",
  accept: "Accept this price",
  refuse: "Refuse",
  accepted: "Send the shipping money to",
  acceptedNote: "Use this reference. It is different from the one for your products. We ship when the money arrives.",
  expired: "This shipping price is no longer valid. Message us for a new one.",
  declined: "You refused the shipping price. Message us for another price, or to use your own agent.",
  paid: "Shipping is paid. We ship your order now.",
  notIncluded: "Import duties and taxes are not included unless the note says so.",
  failed: "Couldn’t save your answer. Check your connection and try again.",
};

/** What the customer agrees to when Alladin ships, with the delivery time from the admin. */
export const shippingConsent = (brand) => `${SHIPPING.consent}${brand?.delivery_time ? ` Delivery takes about ${brand.delivery_time}.` : ""}`;

/** The word in a summary's "Shipping" row. `money` formats shillings for the screen. */
export function shippingText(order, quote, money) {
  if (order.shipping_by === OWN_AGENT) return "By your agent";
  if (Number(order.shipping_fee_tzs) > 0) return money(order.shipping_fee_tzs);
  if (quote?.status === "paid") return `${money(quote.amount_tzs)}, ${{ returned: "given back", kept: "paid, not given back" }[quote.refund] ?? "paid"}`;
  if (quote?.status === "accepted" || quote?.status === "offered") return `${money(quote.amount_tzs)}, separate`;
  return "Not included";
}

/** Goods and shipping together, once both are paid. Null when there is only one payment. */
export const paidInTotal = (order, quote) => (order.payment_status === "paid" && quote?.status === "paid" ? Number(order.total_tzs) + Number(quote.received_tzs ?? quote.amount_tzs) : null);

/** Shows the shipping part of an order that is paid and still going on. */
export const showsShippingQuote = (order) =>
  !order.stock_review &&
  order.shipping_by !== OWN_AGENT && !(Number(order.shipping_fee_tzs) > 0) && order.payment_status === "paid" && order.order_status !== "cancelled"
  && !["shipped", "delivered"].includes(order.order_status);

/** What checkout sends: with an own agent, the delivery address is the agent's. */
export function shippingPayload(form) {
  if (form.shipping_by !== OWN_AGENT) {
    return {
      shipping_by: "alladin",
      shipping_address_line1: form.shipping_address_line1,
      shipping_city: form.shipping_city,
      shipping_region: form.shipping_region || undefined,
      shipping_country: form.shipping_country,
    };
  }
  return {
    shipping_by: OWN_AGENT,
    agent_name: form.agent_name,
    agent_phone: form.agent_phone,
    agent_mark: form.agent_mark || undefined,
    shipping_address_line1: form.agent_address,
    shipping_city: form.agent_city,
  };
}

/** The fields for an own agent: form key, label, and the name the server uses for a problem with it. */
export const AGENT_FIELDS = [
  { key: "agent_name", label: SHIPPING.agentName, error: "agent_name" },
  { key: "agent_phone", label: SHIPPING.agentPhone, error: "agent_phone", phone: true },
  { key: "agent_address", label: SHIPPING.agentAddress, error: "shipping_address_line1" },
  { key: "agent_city", label: SHIPPING.agentCity, error: "shipping_city" },
  { key: "agent_mark", label: SHIPPING.agentMark, error: "agent_mark", optional: true, hint: SHIPPING.agentMarkHint },
];
export const EMPTY_AGENT = Object.fromEntries(AGENT_FIELDS.map((f) => [f.key, ""]));

/** The word "agent" always stands next to the name: customers write any name there. `whose` is "the" for the team. */
export const agentWords = (order, whose = "your") => `${whose} agent${order.agent_name ? ` (${order.agent_name})` : ""}`;

export const agentLines = (order) => [order.agent_name, order.agent_phone, order.agent_mark ? `Shipping mark: ${order.agent_mark}` : null].filter(Boolean);

/** What happens after the money for the products arrives. */
export function packingSteps(order) {
  if (order.shipping_by === OWN_AGENT) {
    return ["We pack your order.", `We bring it to ${agentWords(order)}${order.shipping_city ? ` in ${order.shipping_city}` : ""}. They ship it to you.`];
  }
  return ["We pack your order and send you the shipping price.", `You accept and pay the shipping. Then we ship it to ${order.shipping_city || "you"}.`];
}
