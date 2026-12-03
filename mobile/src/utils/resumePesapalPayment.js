import http from "../api/http";

/** Open Pesapal checkout for a pending order. */
export async function resumePesapalPayment(orderId, { guestEmail, guestPhone } = {}) {
  const body = {};
  if (guestEmail?.trim()) body.guest_email = guestEmail.trim();
  if (guestPhone?.trim()) body.guest_phone = guestPhone.trim();

  const { data } = await http.post(`/v1/pesapal/resume/${orderId}`, body);
  return data.checkout_url || data.payment_url || null;
}
