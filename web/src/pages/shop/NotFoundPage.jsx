import { Link } from "react-router-dom";
import CantFind from "@/components/shop/CantFind.jsx";
import { usePageHead } from "@/hooks/usePageHead.js";

/** An address that leads nowhere. It says so, instead of quietly opening another page. */
export default function NotFoundPage({ title = "Page not found", body = "This page is not here. It may have moved, or the address has a typing mistake." }) {
  usePageHead(title, { noindex: true });
  return (
    <div className="mx-auto max-w-xl space-y-4 py-12 text-center">
      <h1 className="store-page-title">{title}</h1>
      <p style={{ color: "var(--text-secondary)" }}>{body}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/products" className="btn-primary">See all products</Link>
        <Link to="/categories" className="btn-outline">Categories</Link>
      </div>
      <div className="pt-6 text-left"><CantFind /></div>
    </div>
  );
}
