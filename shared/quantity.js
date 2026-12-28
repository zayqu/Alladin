/* A number of pieces that somebody types. */
export const QUANTITY = {
  whole: (kept) => `Write a whole number, like 10. We kept ${kept}.`,
  tooFew: (min) => `The smallest number here is ${min}.`,
  tooMany: (max) => `Only ${max} can be ordered now.`,
};

/** 1,200 and 1200 are the same; 10.5, 10,5, -10 and words are no number of pieces. Null when it cannot be read. */
export function readPieces(text) {
  const plain = String(text ?? "").trim();
  if (!/^(\d{1,7}|\d{1,3}([, ]\d{3})+)$/.test(plain)) return null;
  const pieces = Number(plain.replace(/[, ]/g, ""));
  return pieces <= 1_000_000 ? pieces : null;
}

/** What a typed number becomes, and what to say when it is not what was typed. */
export function typedPieces(text, { value, min = 1, max = Infinity }) {
  const pieces = readPieces(text);
  if (pieces === null) return { value, problem: QUANTITY.whole(value) };
  if (pieces > max) return { value: Math.max(min, max), problem: QUANTITY.tooMany(max) };
  if (pieces < min) return { value: min, problem: QUANTITY.tooFew(min) };
  return { value: pieces, problem: "" };
}
