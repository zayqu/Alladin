import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { supportLinks } from "@shared/contact.js";

/** Asks the shop to source something, on WhatsApp, where a photo can be sent. */
export default function CantFind() {
  const support = supportLinks(useStoreThemeStore((s) => s.brand.phone));
  if (!support) return null;
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-xl p-5" style={{ background: "var(--bg-elevated)" }}>
      <ChatBubbleLeftEllipsisIcon className="h-6 w-6 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="font-semibold">Can’t find what you need?</h2>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>Send us a photo or description on WhatsApp and we’ll look for it.</p>
      </div>
      <a href={`${support.whatsapp}?text=${encodeURIComponent("Hello, I am looking for this product:")}`} target="_blank" rel="noopener noreferrer" className="btn-soft w-full sm:w-auto">Send a photo</a>
    </section>
  );
}
