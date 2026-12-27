import React from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

/** For a window over the page: focus moves in and stays in, Escape closes it, and focus returns to where it was. */
export function useModalFocus(open, onClose) {
  const ref = React.useRef(null);
  const close = React.useRef(onClose);
  React.useEffect(() => {
    close.current = onClose;
  });

  React.useEffect(() => {
    const box = ref.current;
    if (!open || !box) return undefined;
    const before = document.activeElement;
    box.focus();
    const onKey = (event) => {
      if (event.key === "Escape") close.current?.();
      if (event.key !== "Tab") return;
      const all = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!all.length) return;
      const [first, last] = [all[0], all[all.length - 1]];
      const at = document.activeElement;
      if (event.shiftKey ? at === first || at === box : at === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    box.addEventListener("keydown", onKey);
    return () => {
      box.removeEventListener("keydown", onKey);
      if (before?.isConnected) before.focus();
    };
  }, [open]);

  return ref;
}
