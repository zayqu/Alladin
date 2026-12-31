/* Who ships an order, and the shipping price sent after packing. The same words on the website, app and admin. */
export const OWN_AGENT = "own_agent";

export const SHIPPING_CHOICES = [
  { value: "alladin", label: "Alladin ships it", hint: "We pack your order, then send you the shipping price. You accept it before you pay it." },
  { value: OWN_AGENT, label: "My own agent in China", hint: "Only for an agent in China: we bring the goods to them there. You pay them for shipping to your country." },
];

/** Normal or express, when Alladin ships. Empty while the admin gives no time for express: then there is nothing to choose. */
export const shippingSpeeds = (brand) => (brand?.express_time ? [
  { value: "normal", label: "Normal", hint: brand.delivery_time ? `About ${brand.delivery_time}.` : "The usual way." },
  { value: "express", label: "Express", hint: `About ${brand.express_time}. It costs more than normal shipping.` },
] : []);

/** Both times in one sentence, or nothing. */
export const deliveryText = (brand) => [
  brand?.delivery_time ? `About ${brand.delivery_time}` : "",
  brand?.express_time ? `Express: about ${brand.express_time}` : "",
].filter(Boolean).join(". ");

export const isExpress = (order) => order.shipping_speed === "express";
export const shippingLabel = (order) => (isExpress(order) ? "Express shipping" : "Shipping");

export const SHIPPING = {
  speed: "How fast?",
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
  declined: "You refused the shipping price. Message us for another price, or use your own agent.",
  paid: "Shipping is paid. We ship your order now.",
  notIncluded: "Import duties and taxes are not included unless the note says so.",
  ownAgent: "Use my own agent in China",
  ownAgentNote: "We bring the goods to them. You pay them for shipping, and you need no shipping price from us.",
  ownAgentSave: "Send it to this agent",
  ownAgentSaved: "Saved. We bring your goods to your agent.",
  failed: "Couldn’t save your answer. Check your connection and try again.",
};

/** What the customer agrees to when Alladin ships, with the delivery time from the admin. */
export function shippingConsent(brand, speed = "normal") {
  const time = speed === "express" && brand?.express_time ? brand.express_time : brand?.delivery_time;
  return `${SHIPPING.consent}${time ? ` Delivery takes about ${time}.` : ""}`;
}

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

/** The customer may still choose an own agent: nothing accepted yet, so no shipping money is on its way. */
export const canUseOwnAgent = (order, quote) => showsShippingQuote(order) && !["accepted", "paid"].includes(quote?.status);

/** The agent as the server wants it; the delivery address is the agent's. */
export const agentPayload = (form) => ({
  agent_name: form.agent_name,
  agent_phone: form.agent_phone,
  agent_mark: form.agent_mark || undefined,
  shipping_address_line1: form.agent_address,
  shipping_city: form.agent_city,
});

/** What checkout sends: with an own agent, the delivery address is the agent's. */
export function shippingPayload(form, brand) {
  if (form.shipping_by !== OWN_AGENT) {
    return {
      shipping_by: "alladin",
      shipping_speed: shippingSpeeds(brand).length ? form.shipping_speed || "normal" : undefined,
      shipping_address_line1: form.shipping_address_line1,
      shipping_city: form.shipping_city,
      shipping_region: form.shipping_region || undefined,
      shipping_country: form.shipping_country,
    };
  }
  return { shipping_by: OWN_AGENT, ...agentPayload(form) };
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

/** The word "agent" always stands next to the name: customers write any name there. */
export const agentWords = (order) => (order.agent_name ? `your agent (${order.agent_name})` : "your agent");

export const agentLines = (order) => [order.agent_name, order.agent_phone, order.agent_mark ? `Shipping mark: ${order.agent_mark}` : null].filter(Boolean);

/** What happens after the money for the products arrives. */
export function packingSteps(order) {
  if (order.shipping_by === OWN_AGENT) {
    return ["We pack your order.", `We bring it to ${agentWords(order)}${order.shipping_city ? ` in ${order.shipping_city}` : ""}. They ship it to you.`];
  }
  return [`We pack your order and send you the ${isExpress(order) ? "express " : ""}shipping price.`, `You accept and pay the shipping. Then we ship it to ${order.shipping_city || "you"}.`];
}

/** The page with the agents who work with us. */
export const AGENTS = {
  title: "Shipping agents",
  hint: "Companies that ship our orders",
  intro: "These companies ship orders for us. When Alladin ships your order, we ask them for a price and send you ours. You do not have to contact them.",
  countries: "Ships to",
  none: "No agent to show right now.",
  failed: "The agents could not be loaded. Check your connection.",
};
