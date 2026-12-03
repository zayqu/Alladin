import React from "react";
import { CreditCardIcon } from "@heroicons/react/24/outline";
import api from "@/api/http.js";
import { useToast } from "@/hooks/toast.js";
import { ORDER_CONFIRM } from "@shared/storefrontLabels.js";

/**
 * Opens Pesapal for a pending order (checkout redirect missed or user returned later).
 */
export default function PesapalPayButton({
  orderId,
  guestEmail,
  guestPhone,
  className = "btn-primary w-full py-3 text-sm",
  label = ORDER_CONFIRM.completePesapalPayment,
}) {
  const { showToast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const handlePay = async () => {
    if (!orderId || busy) return;
    setBusy(true);
    try {
      const body = {};
      if (guestEmail?.trim()) body.guest_email = guestEmail.trim();
      if (guestPhone?.trim()) body.guest_phone = guestPhone.trim();

      const { data } = await api.post(`/api/v1/pesapal/resume/${orderId}`, body);
      const url = data.checkout_url || data.payment_url;
      if (!url) {
        showToast(ORDER_CONFIRM.resumePesapalError, "error");
        return;
      }
      window.location.href = url;
    } catch (err) {
      const msg = err?.response?.data?.error ?? ORDER_CONFIRM.resumePesapalError;
      showToast(typeof msg === "string" ? msg : ORDER_CONFIRM.resumePesapalError, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" onClick={() => void handlePay()} disabled={busy} className={className}>
      <CreditCardIcon className="w-5 h-5" />
      {busy ? "Opening Pesapal…" : label}
    </button>
  );
}
