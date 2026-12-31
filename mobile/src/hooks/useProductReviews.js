import React from "react";
import { publicHttp } from "../api/http";
import { NO_ANSWER_YET, withReviews, withoutReviews } from "@shared/reviews.js";

/** The reviews of one product, ten at a time. Use it in a component with the product as its key. */
export function useProductReviews(idOrSlug) {
  const [reviews, setReviews] = React.useState(NO_ANSWER_YET);
  const load = React.useCallback((page) => publicHttp.get(`/v1/getProductReviews/${idOrSlug}`, { ...(page > 1 ? { params: { page } } : {}), timeout: 20_000 })
    .then(({ data }) => setReviews((now) => withReviews(now, data, page)), () => setReviews(withoutReviews)), [idOrSlug]);
  React.useEffect(() => { if (idOrSlug) void load(1); }, [idOrSlug, load]);
  /** The next ten, or the first ten again after a failure. */
  const more = () => {
    setReviews((now) => ({ ...now, failed: false, busy: true }));
    return load(reviews.page + 1);
  };
  return { ...reviews, more };
}
