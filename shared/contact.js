/** WhatsApp and call links for the shop's support number (set in Admin > General Settings). */
export function supportLinks(phone) {
  const number = String(phone ?? "").trim();
  const digits = number.replace(/\D/g, "").replace(/^00/, "");
  if (digits.length < 7) return null;
  return { number, whatsapp: `https://wa.me/${digits}`, call: `tel:+${digits}` };
}
