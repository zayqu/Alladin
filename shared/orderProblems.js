import { exactTzs } from "./settlement.js";

export const PROBLEM_REASONS = ["Damaged", "Missing pieces", "Wrong item", "Not as described", "No longer needed", "Something else"];

/** Something can only be wrong with goods that are on their way or have arrived. */
export const canReportProblem = (order) => ["shipped", "delivered"].includes(order?.order_status);

const STATUS = {
  pending: "We are looking at it",
  approved: "Accepted",
  rejected: "Not accepted",
  completed: "Solved",
};

export const problemStatusLabel = (status) => STATUS[status] ?? STATUS.pending;

/** The lines of an order to choose from. Lines with the same name also say how many and at what price, so two different chairs are never mixed up. */
export function problemItems(items) {
  const count = (list, value) => list.filter((v) => v === value).length;
  const names = items.map((i) => i.product_name);
  const long = items.map((i) => `${i.product_name}, ${i.quantity} × ${exactTzs(i.unit_price_tzs)}`);
  return items.map((item, n) => ({ ...item, label: count(names, names[n]) === 1 ? names[n] : count(long, long[n]) === 1 ? long[n] : `${long[n]} (line ${n + 1})` }));
}
