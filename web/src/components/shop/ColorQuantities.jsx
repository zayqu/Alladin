import QuantityStepper from "@/components/shop/QuantityStepper.jsx";
import { productImageUrl } from "@/components/shop/ProductImageGallery.jsx";
import { photoSources } from "@shared/mediaUrl.js";

/** One order, several colours: each colour has its own number. Its photo opens that colour in the gallery. */
export default function ColorQuantities({ colors, quantities, max = Infinity, shown, onShow, onChange, onProblem, missing = false }) {
  const total = colors.reduce((sum, { name }) => sum + (quantities[name] ?? 0), 0);
  return (
    <fieldset className="min-w-0" aria-describedby="color-missing">
      <legend className="mb-2" style={{ color: "var(--text-secondary)" }}>How many of each colour?</legend>
      <div className="store-group">
        {colors.map(({ name, image }) => {
          const count = quantities[name] ?? 0;
          return (
            <div key={name} className="store-group__row flex-wrap !py-2.5">
              <button type="button" onClick={() => onShow(name)} aria-pressed={shown === name} aria-label={`Show ${name}`} className="flex min-w-0 flex-1 basis-32 items-center gap-3 text-left">
                <img {...photoSources(productImageUrl(image), "56px")} alt="" className="h-14 w-14 shrink-0 border-2 bg-white object-contain" style={{ borderRadius: "var(--radius-sm)", borderColor: shown === name ? "var(--brand-ink)" : "var(--border)" }} />
                <span className="min-w-0 break-words font-medium">{name}</span>
              </button>
              <QuantityStepper label={`Quantity, ${name}`} value={count} min={0} max={max - total + count} onChange={(n) => onChange(name, n)} onProblem={onProblem} />
            </div>
          );
        })}
      </div>
      <p id="color-missing" role="alert" className={missing ? "mt-2 text-sm text-red-600 dark:text-red-400" : "sr-only"}>{missing ? "Set how many you want of at least one colour" : ""}</p>
    </fieldset>
  );
}
