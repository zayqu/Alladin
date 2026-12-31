/** Reviews of a product, the same words and rules in the shop and the app. */
export const REVIEWS = {
  loading: "Loading reviews…",
  failed: "We could not load the reviews.",
  retry: "Try again",
  none: "No reviews yet. Be the first to review this product.",
  noneSignedOut: "No reviews yet. Sign in to leave the first review.",
  ask: "How was your order?",
  askNote: "Tell other customers what you think, good or bad.",
  write: "Write a review",
  google: "Review our shop on Google",
  more: "Show more reviews",
  thanks: "Thank you. Your review will show once it is approved.",
  notSent: "We could not send your review. What you wrote is still here.",
};

/** `rows` is null until the server has answered: only a real answer may say that there are none. */
export const NO_ANSWER_YET = { rows: null, total: 0, average: null, page: 0, failed: false, busy: true };

export function withReviews(now, data, page) {
  if (!Array.isArray(data?.reviews)) return withoutReviews(now);
  const before = page > 1 ? now.rows ?? [] : [];
  const rows = [...before, ...data.reviews.filter((r) => !before.some((b) => b.id === r.id))];
  return {
    rows, page, failed: false, busy: false,
    total: data.total ?? rows.length,
    average: data.average ?? (rows.length ? rows.reduce((sum, r) => sum + r.rating, 0) / rows.length : null),
  };
}

/** A failed try keeps what was there. */
export const withoutReviews = (now) => ({ ...now, failed: true, busy: false });

/** The products of an arrived order that this customer can still review, each once. */
export const toReview = (order, items) => (order.order_status === "delivered" && order.payment_status === "paid"
  ? items.filter((item, i) => item.product_slug && !item.reviewed && items.findIndex((other) => other.product_id === item.product_id) === i) : []);

export const reviewCount = (n) => `${n} ${n === 1 ? "review" : "reviews"}`;
