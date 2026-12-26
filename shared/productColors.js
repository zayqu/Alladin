/** A product's colours come from the colour names put on its photos in the admin. */
export function productColors(images) {
  const seen = new Map();
  for (const image of images ?? []) {
    const name = image?.color?.trim();
    if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), { name, image });
  }
  return [...seen.values()];
}

/** Photos of the chosen colour, then the ones that show no particular colour. */
export function imagesForColor(images, color) {
  if (!color) return images ?? [];
  const is = (image, name) => (image?.color ?? "").trim().toLowerCase() === name;
  return [...images.filter((i) => is(i, color.toLowerCase())), ...images.filter((i) => is(i, ""))];
}

/** Units of a product in the cart, all its colours together: the minimum order counts them all. */
export function unitsInCart(items, productId) {
  return items.reduce((sum, i) => (String(i.product_id) === String(productId) ? sum + (Number(i.quantity) || 0) : sum), 0);
}

export function isCartLine(item, productId, color) {
  return String(item.product_id) === String(productId) && (item.color ?? "") === (color ?? "");
}
