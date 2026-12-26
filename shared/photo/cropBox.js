/* The frame around the product, as fractions of the photo. The same rules on the website and in the app. */
export const FIRST_BOX = { x: 0.06, y: 0.06, w: 0.88, h: 0.88 };
const SMALLEST = 0.15;
const clamp = (v, low, high) => Math.min(Math.max(v, low), high);

/** @param {"move"|"tl"|"tr"|"bl"|"br"} grip which part is dragged; dx and dy are fractions of the photo */
export function dragBox(box, grip, dx, dy) {
  if (grip === "move") return { ...box, x: clamp(box.x + dx, 0, 1 - box.w), y: clamp(box.y + dy, 0, 1 - box.h) };
  const right = box.x + box.w;
  const bottom = box.y + box.h;
  const x = grip.endsWith("l") ? clamp(box.x + dx, 0, right - SMALLEST) : box.x;
  const y = grip.startsWith("t") ? clamp(box.y + dy, 0, bottom - SMALLEST) : box.y;
  return {
    x, y,
    w: (grip.endsWith("r") ? clamp(right + dx, box.x + SMALLEST, 1) : right) - x,
    h: (grip.startsWith("b") ? clamp(bottom + dy, box.y + SMALLEST, 1) : bottom) - y,
  };
}
