import React from "react";
import { useToast } from "@/hooks/toast.js";
import { COPY, accountNumber } from "@shared/settlement.js";

/** A value for the customer's bank, with a button that copies it. */
export default function CopyValue({ value, label, children }) {
  const { showToast } = useToast();
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => setDone(false), 2000);
    return () => clearTimeout(timer);
  }, [done]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
    } catch {
      showToast(COPY.failed, "error");
    }
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0 break-words">{children}</div>
      <button type="button" onClick={() => void copy()} aria-label={label} className="btn-outline shrink-0 text-sm">{done ? COPY.done : COPY.button}</button>
      <span role="status" className="sr-only">{done ? COPY.done : ""}</span>
    </div>
  );
}

/** What else the bank asks for: the account number, when it is certain, and the reference. */
export function BankValues({ instructions, reference }) {
  const account = accountNumber(instructions);
  return (
    <>
      {account ? <CopyValue value={account} label={COPY.account}><p className="text-sm">Account number: <strong className="block break-all text-base select-all">{account}</strong></p></CopyValue> : null}
      <CopyValue value={reference} label={COPY.reference}><p className="text-sm">Reference: <strong className="block break-all text-base select-all">{reference}</strong></p></CopyValue>
    </>
  );
}
