/* Each part of the Shop page loads by itself: what came is shown, what failed keeps what was there or says so. */

/** The main categories, in the order the shop wants them. */
export const mainCategories = (all) => all.filter((c) => !all.some((parent) => parent.id === c.parent_id))
  .sort((a, b) => a.sort_order - b.sort_order || b.product_count - a.product_count);

/**
 * One row per category. `results` are { value } or { error }, in the same order; `before` are the rows on screen now.
 * A row that failed shows the products from before, which can be looked at but not bought, or none with `failed`.
 */
export function categoryRows(categories, results, before = []) {
  return categories.map((category, i) => {
    const row = { title: category.name, category };
    if (results[i].value) return { ...row, products: results[i].value };
    const old = before.find((r) => r.category?.id === category.id && r.products?.length);
    return old ? { ...row, products: old.products, old: true } : { ...row, products: [], failed: true };
  }).filter((row) => row.failed || row.products.length > 0);
}
