import { Link } from "react-router-dom";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { REVIEWS, toReview } from "@shared/reviews.js";

/** On an order that arrived: the products to review, and our Google page for everybody. */
export default function ReviewAsk({ order, items }) {
  const google = useStoreThemeStore((s) => s.brand.google_review_url);
  const products = toReview(order, items);
  if (!products.length) return null;
  return (
    <StorePanel title={REVIEWS.ask}>
      <p style={{ color: "var(--text-secondary)" }}>{REVIEWS.askNote}</p>
      <ul>
        {products.map((item) => (
          <li key={item.product_id} className="flex items-center justify-between gap-4 border-t py-3 first:border-t-0" style={{ borderColor: "var(--border)" }}>
            <span className="min-w-0 font-semibold" data-own="1">{item.product_name}</span>
            <Link to={`/products/${item.product_slug}?review=1`} aria-label={`${REVIEWS.write}: ${item.product_name}`} className="btn-soft shrink-0">{REVIEWS.write}</Link>
          </li>
        ))}
      </ul>
      {google ? <a href={google} target="_blank" rel="noreferrer" className="btn-outline w-full sm:w-auto">{REVIEWS.google}</a> : null}
    </StorePanel>
  );
}
