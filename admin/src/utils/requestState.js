/** A price request in the words of the team: [label, badge look]. */
export const REQUEST_STATE = {
  looking: ["To answer", "is-wait"],
  ready: ["Price sent", "is-move"],
  expired: ["Price expired", "is-stop"],
  ordered: ["Ordered", "is-good"],
  closed: ["Closed", ""],
};
export const QUOTE_STATE = {
  offered: ["Waits for the customer", "is-move"],
  accepted: ["Accepted", "is-good"],
  declined: ["Refused", "is-stop"],
  passed: ["Another one ordered", ""],
  expired: ["Expired", "is-stop"],
};
