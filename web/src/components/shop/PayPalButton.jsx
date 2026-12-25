import React from "react";
import api from "@/api/http.js";
import { useToast } from "@/hooks/toast.js";
import { ORDER_CONFIRM } from "@shared/storefrontLabels.js";

let sdk = null;

/** PayPal's own script: it opens the payment as a small window over the shop. */
function loadPayPal(clientId) {
  if (sdk?.clientId === clientId) return sdk.promise;
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?${new URLSearchParams({ "client-id": clientId, currency: "USD", intent: "capture", components: "buttons" })}`;
    script.onload = () => (window.paypal?.Buttons ? resolve(window.paypal) : reject(new Error("PayPal did not load")));
    script.onerror = () => {
      sdk = null;
      script.remove();
      reject(new Error("PayPal did not load"));
    };
    document.head.appendChild(script);
  });
  sdk = { clientId, promise };
  return promise;
}

/**
 * canStart: is the form ready? start: saves the order, returns { orderId, paypalOrderId }, or null when it was handled another way.
 * onDone(orderId): the window closed after an order was saved. children: shown if PayPal's button cannot load.
 */
export default function PayPalButton({ clientId, canStart, start, onDone, children }) {
  const { showToast } = useToast();
  const box = React.useRef(null);
  const handlers = React.useRef({});
  const [state, setState] = React.useState("loading");

  React.useEffect(() => {
    handlers.current = { canStart, start, onDone, showToast };
  });

  React.useEffect(() => {
    let active = true;
    let buttons = null;
    let orderId = null;
    const finish = () => {
      if (orderId) handlers.current.onDone(orderId);
    };

    loadPayPal(clientId)
      .then((paypal) => {
        if (!active || !box.current) return;
        buttons = paypal.Buttons({
          fundingSource: paypal.FUNDING.PAYPAL,
          style: { height: 48, label: "pay" },
          onClick: (_, actions) => (!handlers.current.canStart || handlers.current.canStart() ? actions.resolve() : actions.reject()),
          createOrder: async () => {
            const started = await handlers.current.start();
            if (!started) throw new Error("PayPal not started");
            orderId = started.orderId;
            return started.paypalOrderId;
          },
          onApprove: async () => {
            try {
              const { data } = await api.post(`/api/v1/orders/${orderId}/paypal/capture`, {}, { timeout: 60_000 });
              if (data.payment_status !== "paid") handlers.current.showToast(ORDER_CONFIRM.payError, "error");
            } catch {
              handlers.current.showToast(ORDER_CONFIRM.payError, "error");
            }
            finish();
          },
          onCancel: finish,
          onError: finish,
        });
        if (!buttons.isEligible()) throw new Error("PayPal is not available here");
        return buttons.render(box.current).then(() => active && setState("ready"));
      })
      .catch(() => active && setState("failed"));

    return () => {
      active = false;
      void buttons?.close?.();
    };
  }, [clientId]);

  if (state === "failed") return children;
  return (
    <div aria-busy={state === "loading"}>
      {state === "loading" ? <p className="text-sm text-center py-3" style={{ color: "var(--text-muted)" }}>Loading PayPal…</p> : null}
      <div ref={box} />
    </div>
  );
}
