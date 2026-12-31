/** Where one order stands for a shipping agent: [words for the agent, words for the staff, badge]. */
export const AGENT_STEPS = {
  price: ["Give a price", "Asked, no answer yet", "is-wait"],
  waiting: ["Alladin compares prices", "Price given", "is-move"],
  expired: ["Your price ran out", "Price ran out", "is-stop"],
  refused: ["You said no", "Said no", "is-stop"],
  closed: ["Not needed any more", "Not chosen", ""],
  chosen: ["Chosen, wait for payment", "Chosen", "is-good"],
  collect: ["Collect the goods", "Chosen, collects the goods", "is-wait"],
  way: ["On the way", "Has the goods", "is-move"],
  done: ["Delivered", "Delivered", "is-good"],
  cancelled: ["Cancelled", "Cancelled", "is-stop"],
};

export const agentPrice = (job) => `${job.currency_code} ${Number(job.amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export const packedSize = (job) => [`${job.cartons} ${job.cartons === 1 ? "carton" : "cartons"}`, `${Number(job.weight_kg)} kg`, job.volume_m3 ? `${Number(job.volume_m3)} m³` : null].filter(Boolean).join(", ");
