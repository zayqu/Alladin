import React from "react";
import { CheckIcon } from "@heroicons/react/24/outline";

function Choices({ title, options, value, onPick }) {
  if (options.length === 0) return null;
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{title}</legend>
      <div className="store-group max-h-80 overflow-y-auto">
        {options.map((o) => {
          const on = String(o.value) === String(value);
          return (
            <button key={o.value} type="button" aria-pressed={on} onClick={() => onPick(on ? "" : o.value)} className="store-group__row" style={o.child ? { paddingLeft: "2rem" } : undefined}>
              {o.label}
              {on && <CheckIcon className="h-5 w-5 shrink-0" aria-hidden />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Category, brand, colour and price. A group with nothing to choose is not shown. */
export default function CatalogueFilters({ categories, brands, colors, values, currencyCode, onCategory, onBrand, onColor, onPrice, onClear, active }) {
  const [price, setPrice] = React.useState({ min: values.min, max: values.max });
  React.useEffect(() => setPrice({ min: values.min, max: values.max }), [values.min, values.max]);
  const field = (key, label, hint) => (
    <label className="min-w-0 flex-1 text-sm" style={{ color: "var(--text-secondary)" }}>
      {label}
      <input inputMode="decimal" value={price[key]} placeholder={hint} onChange={(e) => setPrice((p) => ({ ...p, [key]: e.target.value.replace(/[^\d.]/g, "") }))}
        onBlur={() => onPrice(price)} className="store-input mt-1 w-full" />
    </label>
  );
  const main = categories.filter((c) => !categories.some((p) => p.id === c.parent_id));
  const tree = main.flatMap((c) => [c, ...categories.filter((s) => s.parent_id === c.id)]);
  return (
    <div className="space-y-6">
      <Choices title="Category" value={values.category} onPick={onCategory}
        options={tree.map((c) => ({ value: c.slug ?? c.id, label: c.name, child: !main.includes(c) }))} />
      <Choices title="Brand" value={values.brand} onPick={onBrand} options={brands.map((b) => ({ value: b.slug ?? b.id, label: b.name }))} />
      <Choices title="Colour" value={values.color} onPick={onColor} options={colors.map((c) => ({ value: c, label: c }))} />
      <form onSubmit={(e) => { e.preventDefault(); onPrice(price); }}>
        <p className="mb-2 font-semibold">Price per piece{currencyCode ? ` (${currencyCode})` : ""}</p>
        <div className="flex gap-2">{field("min", "Min", "0")}{field("max", "Max", "Any")}</div>
        <button type="submit" className="sr-only">Apply price</button>
      </form>
      {active > 0 && <button type="button" onClick={onClear} className="w-full py-3 font-semibold">Clear filters</button>}
    </div>
  );
}
