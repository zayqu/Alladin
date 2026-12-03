/** API / MySQL may return stock_quantity as string or number. */
export function stockQuantity(productOrQty) {
  const raw =
    productOrQty != null && typeof productOrQty === "object"
      ? productOrQty.stock_quantity
      : productOrQty;
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function isOutOfStock(productOrQty) {
  const qty = stockQuantity(productOrQty);
  if (qty === null) return false;
  return qty <= 0;
}

export function isInStock(productOrQty) {
  return !isOutOfStock(productOrQty);
}
