import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { COUNTRY_CODES } from "@shared/countryCodes.js";
import api from "@/api/http";
import toast from "react-hot-toast";
import AdminPageHeader from "@/components/AdminPageHeader.jsx";
import PermissionGate from "@/components/PermissionGate.jsx";
import { useCurrencyStore } from "@/stores/currencyStore.js";
import { asList } from "@/utils/apiList.js";
import { formatApiErrorMessage } from "@/utils/apiError.js";
import { convertWithRates } from "@shared/productPriceMath.js";

const usd = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** One CJ product: its options, the real cost with shipping, and "Add to shop" as a draft. */
export default function FoundProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currencies = useCurrencyStore((s) => s.list);
  const fetchCurrencies = useCurrencyStore((s) => s.fetchCurrencies);
  const [product, setProduct] = React.useState(null);
  const [categories, setCategories] = React.useState([]);
  const [optionId, setOptionId] = React.useState("");
  const [quantity, setQuantity] = React.useState("20");
  const [country, setCountry] = React.useState("");
  const [quote, setQuote] = React.useState(null);
  const [asking, setAsking] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({ name: "", description: "", category_id: "", price: "", currency_code: "USD", minimum_order_quantity: "1", stock_quantity: "" });
  const setField = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  React.useEffect(() => {
    void fetchCurrencies();
    api.get("/api/v1/admin/getCategories", { params: { per_page: 500 } })
      .then(({ data }) => setCategories(asList(data.categories)))
      .catch((e) => toast.error(formatApiErrorMessage(e, "Could not load categories")));
    api.get("/api/v1/admin/getSourcingProduct", { params: { id } })
      .then(({ data }) => {
        setProduct(data.product);
        setOptionId(data.product.options[0]?.id ?? "");
        setForm((f) => ({ ...f, name: data.product.name.slice(0, 191), description: data.product.description }));
      })
      .catch((e) => {
        toast.error(formatApiErrorMessage(e, "Could not open this product"));
        navigate("/sourcing/find");
      });
  }, [id, navigate, fetchCurrencies]);

  if (!product) return <div className="flex h-64 items-center justify-center"><div className="admin-spinner" role="status" aria-label="Loading" /></div>;

  const option = product.options.find((o) => o.id === optionId);
  const pieces = Math.max(1, Math.floor(Number(quantity)) || 1);
  // A quote counts only for the option, number and country it was asked for.
  const current = quote && quote.key === `${optionId}|${pieces}|${country}` ? quote : null;
  const cheapest = current?.routes[0];
  const costEach = cheapest && option?.price_usd > 0 ? option.price_usd + cheapest.price_usd / pieces : null;
  const usdRate = currencies.find((c) => c.code === "USD" && Number(c.rate_to_tzs) > 0) ?? null;
  // Without a dollar rate nothing can be compared with a price in dollars, so no profit is shown.
  const priceUsd = Number(form.price) > 0 && usdRate ? convertWithRates(Number(form.price), form.currency_code, usdRate, currencies) : null;
  const profit = costEach !== null && priceUsd ? priceUsd - costEach : null;

  const askShipping = async (e) => {
    e.preventDefault();
    setAsking(true);
    try {
      const { data } = await api.get("/api/v1/admin/getSourcingShipping", { params: { option: optionId, quantity: pieces, country } });
      setQuote({ key: `${optionId}|${pieces}|${country}`, routes: data.routes });
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not get the shipping price"));
    } finally {
      setAsking(false);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post("/api/v1/admin/addSourcingProduct", {
        ...form, id, option: optionId,
        quote: cheapest ? { quantity: pieces, country, route: cheapest.name, price_usd: cheapest.price_usd } : null,
      }, { timeout: 240000 });
      toast.success(`Saved as a draft with ${data.photos} ${data.photos === 1 ? "photo" : "photos"}`);
      navigate(`/catalogue/products/edit/${data.product_id}`);
    } catch (err) {
      toast.error(formatApiErrorMessage(err, "Could not add this product"));
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-start gap-4">
        <button type="button" onClick={() => navigate(-1)} className="admin-icon-btn shrink-0" aria-label="Back to the results">
          <ArrowLeftIcon className="w-5 h-5" aria-hidden />
        </button>
        <AdminPageHeader title={product.name} subtitle={`CJ number ${product.sku ?? id}`} />
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1" tabIndex={0} role="group" aria-label="Photos">
        {product.images.map((url) => <img key={url} src={url} alt="" loading="lazy" className="h-40 w-40 shrink-0 rounded-xl bg-white object-contain" />)}
      </div>

      <form onSubmit={askShipping} className="admin-card p-5 space-y-4">
        <h2 className="admin-section-title">1. What it really costs you</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block">
            <span className="admin-label">Option</span>
            <select value={optionId} onChange={(e) => setOptionId(e.target.value)} className="admin-input w-full">
              {product.options.map((o) => <option key={o.id} value={o.id}>{o.name}, {o.price_usd > 0 ? usd(o.price_usd) : "price unknown"}</option>)}
            </select>
            {option?.image ? <img src={option.image} alt={`Photo of ${option.name}`} className="mt-2 h-24 w-24 rounded-xl bg-white object-contain" /> : null}
          </label>
          <label className="block">
            <span className="admin-label">Pieces</span>
            <input type="number" min={1} max={10000} required value={quantity} onChange={(e) => setQuantity(e.target.value)} className="admin-input w-full" />
          </label>
          <label className="block">
            <span className="admin-label">Send to</span>
            <select required value={country} onChange={(e) => setCountry(e.target.value)} className="admin-input w-full">
              <option value="">Choose a country</option>
              {COUNTRY_CODES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
        <button type="submit" disabled={asking || !optionId} className="admin-btn-primary">{asking ? "Asking CJ…" : "Get shipping price"}</button>
        <div role="status" className="space-y-3 text-sm">
          {current && !cheapest ? <p className="font-medium text-red-600 dark:text-red-400">CJ cannot send this to the country you chose. This is not free shipping.</p> : null}
          {option && !(option.price_usd > 0) ? <p className="font-medium text-red-600 dark:text-red-400">CJ gives no price for this option, so the cost is unknown.</p> : null}
          {costEach !== null ? (
            <>
              <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                <dt>Goods, {pieces} × {usd(option.price_usd)}</dt><dd className="text-right">{usd(option.price_usd * pieces)}</dd>
                <dt>Shipping, {cheapest.name}, {cheapest.days} days</dt><dd className="text-right">{usd(cheapest.price_usd)}</dd>
                <dt className="font-semibold">Cost for one piece</dt><dd className="text-right font-semibold">{usd(costEach)}</dd>
              </dl>
              <p className="text-zinc-500">Import tax is not included.</p>
              {current.routes.length > 1 ? (
                <details>
                  <summary className="cursor-pointer">Other ways to send it</summary>
                  <ul className="mt-2 space-y-1">{current.routes.slice(1).map((r) => <li key={r.name}>{r.name}: {usd(r.price_usd)}, {r.days} days</li>)}</ul>
                </details>
              ) : null}
            </>
          ) : null}
        </div>
      </form>

      {product.product_id ? (
        <div className="admin-card p-5 flex flex-wrap items-center justify-between gap-3">
          <p>This product is already in your shop.</p>
          <button type="button" onClick={() => navigate(`/catalogue/products/edit/${product.product_id}`)} className="admin-btn-outline">Open it</button>
        </div>
      ) : (
        <PermissionGate submenu="cat-products" action="add">
          <form onSubmit={add} className="admin-card p-5 space-y-4">
            <h2 className="admin-section-title">2. Add to shop</h2>
            <label className="block">
              <span className="admin-label">Name customers see</span>
              <input name="name" required maxLength={191} value={form.name} onChange={setField} className="admin-input w-full" />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="admin-label">Category</span>
                <select name="category_id" required value={form.category_id} onChange={setField} className="admin-input w-full">
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <label className="block min-w-0">
                  <span className="admin-label">Your price for one piece</span>
                  <input name="price" type="number" step="any" min="0.01" required value={form.price} onChange={setField} className="admin-input w-full" />
                </label>
                <label className="block">
                  <span className="admin-label">Currency</span>
                  <select name="currency_code" value={form.currency_code} onChange={setField} className="admin-input">
                    {currencies.map((c) => <option key={c.id} value={c.code}>{c.code}</option>)}
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="admin-label">Smallest order, in pieces</span>
                <input name="minimum_order_quantity" type="number" min={1} step={1} required value={form.minimum_order_quantity} onChange={setField} className="admin-input w-full" />
              </label>
              <label className="block">
                <span className="admin-label">Pieces you want to offer</span>
                <input name="stock_quantity" type="number" min={0} step={1} required value={form.stock_quantity} onChange={setField} className="admin-input w-full" />
              </label>
            </div>
            <p role="status" className={`text-sm ${profit !== null && profit <= 0 ? "font-medium text-red-600 dark:text-red-400" : "text-zinc-600 dark:text-zinc-300"}`}>
              {profit === null
                ? costEach !== null && Number(form.price) > 0
                  ? "There is no exchange rate for this price, so what you earn is unknown. Check the rates in Settings, Currencies."
                  : "Get the shipping price above and fill in your price to see what you earn."
                : profit > 0
                  ? `You earn about ${usd(profit)} on each piece if you pay the shipping, before import tax.`
                  : `You lose about ${usd(-profit)} on each piece if you pay the shipping.`}
            </p>
            {cheapest && Number(form.minimum_order_quantity) > 0 && Number(form.minimum_order_quantity) < pieces ? (
              <p role="status" className="text-sm font-medium text-red-600 dark:text-red-400">
                This cost is for {pieces} pieces, but a customer can order {form.minimum_order_quantity}. Ask for the shipping price of {form.minimum_order_quantity}, or raise the smallest order.
              </p>
            ) : null}
            {product.options.length > 1 ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-300">Only {option?.name ?? "one option"} is added, not the other {product.options.length - 1}. Check that every photo shows it before you publish.</p>
            ) : null}
            <label className="block">
              <span className="admin-label">Description</span>
              <textarea name="description" rows={8} maxLength={10000} value={form.description} onChange={setField} className="admin-input w-full" />
            </label>
            <button type="submit" disabled={saving || !optionId} className="admin-btn-primary">{saving ? "Copying photos…" : "Add to shop as draft"}</button>
            <p className="text-sm text-zinc-500">Customers do not see a draft. Nothing is ordered at CJ.</p>
          </form>
        </PermissionGate>
      )}
    </div>
  );
}
