import { deliveryText } from "./shipping.js";

/* Common questions, for everyone, also without an account. Say only what the shop really does today. */
export const HELP = {
  title: "Help",
  intro: "Short answers to common questions.",
  more: "Your question is not here?",
  questions: [
    ["How do I order?", "Open a product, choose the colours and how many pieces, then press Buy now or Add to cart. Each product says how many pieces you must order at least."],
    ["How do I pay?", "By bank transfer. After you order, you see our bank details, the exact amount and your reference. When you have sent the money, open the order, press I have paid and add the receipt. We look in our bank account and tell you when it has arrived."],
    ["Is shipping included?", "No. At checkout you choose who ships. If we ship, you get the shipping price after packing and accept it before you pay it. If you have your own agent in China, we bring the goods to your agent."],
    ["How long does delivery take?", (brand) => (deliveryText(brand) ? `${deliveryText(brand)}. Your order page shows each step. ${brand.express_time ? "You choose normal or express at checkout. To change it later, write to us before your order is packed, because express has another price." : "If you are in a hurry, write to us before your order is packed, because faster shipping has another price."} If you use your own agent, ask your agent.` : null)],
    ["Can I cancel?", "You can cancel an order yourself until it is paid: open it and press Cancel order. If you have already sent the money, write to us about that order."],
    ["Something is wrong with my order", "Open the order and press Report a problem, or write to us about that order. A photo helps."],
    ["Can you find a product for me?", "Yes, ask us. Write to us and add a photo of what you are looking for."],
    ["How do I delete my account?", "Sign in, open Account, then Profile and password, and press Delete account. It is for ever: your name, phone, email, messages, photos, reviews and wishlist are removed. Orders you already placed stay with us without your name, for our books."],
    ["How do I know it is really you?", "We only talk with you inside your account here, and our bank details are inside your order. If someone writes to you anywhere else in our name and asks for money, do not pay. Write to us here."],
  ],
};

/** The questions with their answers for this shop; one that has no answer is left out. */
export const helpQuestions = (brand) => HELP.questions.map(([question, answer]) => [question, typeof answer === "function" ? answer(brand) : answer]).filter(([, answer]) => answer);

/** The page itself is written by the owner in the admin and shows only when there is a text. */
export const RETURNS = {
  title: "Returns and refunds",
  hint: "What we accept and how to ask",
  failed: "This page could not be loaded. Check your connection.",
};

export const TERMS = {
  title: "Terms of service",
  hint: "The rules for buying here",
  failed: "This page could not be loaded. Check your connection.",
  agree: "By placing your order you agree to our",
};

/** Name, address, phone and email from Admin > General Settings; nothing while one of them is missing. */
export const businessLines = (brand) => {
  const lines = [brand?.store_name, brand?.address, brand?.phone, brand?.email];
  return lines.every(Boolean) ? lines : [];
};
