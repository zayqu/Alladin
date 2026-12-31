import React from "react";
import { DocumentTextIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import PrivatePhoto from "@/components/shop/PrivatePhoto.jsx";
import StorePanel from "@/components/shop/StorePanel.jsx";
import { useToast } from "@/hooks/toast.js";
import { HANDOVER } from "@shared/handover.js";

/** What the shop saved about the handover of this order. Only its customer can open it. */
export default function HandoverFiles({ order, files }) {
  const { showToast } = useToast();
  if (!files?.length) return null;

  const openPdf = async (id) => {
    try {
      const { data } = await api.get(`/api/v1/customer/getHandoverFile/${id}`, { responseType: "blob", timeout: 60_000 });
      const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(data), download: `${order.order_number}-${id}.pdf` });
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    } catch {
      showToast("Couldn’t open this file. Try again.", "error");
    }
  };

  return (
    <StorePanel title={HANDOVER.title}>
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{HANDOVER.body(order)}</p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {files.map((file) => (
          <li key={file.id} className="min-w-0">
            {file.file === "pdf" ? (
              <button type="button" onClick={() => void openPdf(file.id)} className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg font-semibold" style={{ background: "var(--bg-muted)" }}><DocumentTextIcon className="h-8 w-8" aria-hidden />{HANDOVER.pdf}</button>
            ) : <PrivatePhoto path={`getHandoverFile/${file.id}`} alt={file.note || HANDOVER.photo} className="aspect-square w-full" opens />}
            {file.note ? <p className="mt-1.5 break-words text-sm" data-own="1">{file.note}</p> : null}
          </li>
        ))}
      </ul>
    </StorePanel>
  );
}
