import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/api/http";
import toast from "react-hot-toast";
import AdminPageHeader from "@/components/AdminPageHeader.jsx";
import { formatApiErrorMessage } from "@/utils/apiError.js";

/** Search CJdropshipping by words. The words stay in the address, so going back keeps the results. */
export default function FindProductsPage() {
  const [params, setParams] = useSearchParams();
  const words = params.get("words") ?? "";
  const [text, setText] = React.useState(words);
  const [result, setResult] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(async (page) => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/v1/admin/searchSourcingProducts", { params: { words, page } });
      setResult((old) => (page > 1 && old ? { ...data, items: [...old.items, ...data.items] } : data));
    } catch (e) {
      toast.error(formatApiErrorMessage(e, "Could not search CJ"));
    } finally {
      setLoading(false);
    }
  }, [words]);

  React.useEffect(() => {
    setResult(null);
    if (words) void load(1);
  }, [words, load]);

  const search = (e) => {
    e.preventDefault();
    if (text.trim().length > 1) setParams({ words: text.trim() });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <Link to="/sourcing/providers" className="admin-icon-btn shrink-0" aria-label="Back to providers">
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </Link>
        <AdminPageHeader title="Find products on CJ" subtitle="Goods from China. Open one to see the shipping price before you add it." />
      </div>

      <form onSubmit={search} className="admin-card p-4 flex flex-wrap gap-3">
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Search CJ in English"
          placeholder="Search in English, e.g. chair cover"
          maxLength={100}
          className="admin-input min-w-0 flex-1 basis-56"
        />
        <button type="submit" disabled={loading} className="admin-btn-primary">Search</button>
      </form>

      {result?.items.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {result.items.map((item, i) => (
            <Link key={`${item.id}-${i}`} to={`/sourcing/find/${item.id}`} className="admin-tile overflow-hidden flex flex-col">
              <div className="aspect-square bg-white">
                {item.image ? <img src={item.image} alt="" loading="lazy" className="h-full w-full object-contain" /> : null}
              </div>
              <div className="p-3 space-y-1.5 text-sm">
                <p className="line-clamp-2 font-medium text-zinc-900 dark:text-zinc-100">{item.name}</p>
                <p className="font-semibold">${item.price_usd}</p>
                <p className="text-xs text-zinc-500">{item.stock.toLocaleString()} in stock</p>
                {item.product_id ? <span className="admin-badge is-good">In your shop</span> : null}
              </div>
            </Link>
          ))}
        </div>
      ) : null}

      {loading ? (
        <div className="flex h-24 items-center justify-center"><div className="admin-spinner" role="status" aria-label="Searching" /></div>
      ) : result && !result.items.length ? (
        <p className="admin-card admin-empty">CJ found nothing for these words. Try other words in English.</p>
      ) : result && result.page < result.last_page ? (
        <button type="button" onClick={() => load(result.page + 1)} className="admin-btn-outline mx-auto block">Show more</button>
      ) : null}
    </div>
  );
}
