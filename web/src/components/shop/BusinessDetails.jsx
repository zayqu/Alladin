import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { businessLines } from "@shared/help.js";

/** Who runs the shop, as the law asks. Plain text on purpose: talking to us happens in the messages. */
export default function BusinessDetails({ className = "" }) {
  const brand = useStoreThemeStore((s) => s.brand);
  const lines = businessLines(brand);
  if (!lines.length) return null;
  return (
    <address className={`text-sm not-italic leading-relaxed ${className}`} style={{ color: "var(--text-muted)" }}>
      {lines.map((line) => <span key={line} className="block break-words">{line}</span>)}
    </address>
  );
}
