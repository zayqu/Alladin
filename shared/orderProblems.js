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
