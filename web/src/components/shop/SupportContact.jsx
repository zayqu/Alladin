import React from "react";
import { useStoreThemeStore } from "@/stores/storeThemeStore.js";
import { supportLinks } from "@shared/contact.js";

/** WhatsApp and phone links to the support number from the admin settings; nothing when none is set. */
export default function SupportContact({ message, className = "" }) {
  const support = supportLinks(useStoreThemeStore((s) => s.brand.phone));
  if (!support) return null;
  const chat = message ? `${support.whatsapp}?text=${encodeURIComponent(message)}` : support.whatsapp;
  return (
    <p className={`flex flex-wrap gap-x-4 gap-y-1 ${className}`}>
      <a href={chat} target="_blank" rel="noopener noreferrer" className="py-1 font-semibold underline underline-offset-4">WhatsApp us</a>
      <a href={support.call} className="py-1 whitespace-nowrap">{support.number}</a>
    </p>
  );
}
