import { productImageUrl } from "@/components/shop/ProductImageGallery.jsx";

/** Same product, different colours: each choice is a photo of it with the colour's name. */
export default function ColorPicker({ colors, value, onChange, missing = false }) {
  return (
    <fieldset aria-describedby={missing ? "color-missing" : undefined}>
      <legend className="text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
        Colour{value ? <span style={{ color: "var(--text-primary)" }}>: {value}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {colors.map(({ name, image }) => {
          const selected = name === value;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(name)}
              className="w-[4.75rem] p-1 border-2 text-center transition-colors"
              style={{
                borderRadius: "var(--radius-sm)",
                borderColor: selected ? "var(--brand-primary)" : "var(--border)",
              }}
            >
              <img
                src={productImageUrl(image)}
                alt=""
                className="w-full aspect-square object-cover"
                style={{ borderRadius: "var(--radius-sm)" }}
              />
              <span
                className={`block text-xs mt-1 leading-tight break-words ${selected ? "font-semibold" : ""}`}
                style={{ color: "var(--text-primary)" }}
              >
                {name}
              </span>
            </button>
          );
        })}
      </div>
      <p id="color-missing" role="alert" className={missing ? "text-sm mt-2 text-red-600" : "sr-only"}>
        {missing ? "Choose a colour first" : ""}
      </p>
    </fieldset>
  );
}
