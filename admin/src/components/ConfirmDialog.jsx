import React from "react";
import { createPortal } from "react-dom";
import {
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";
import { useConfirmDialogStore } from "@/stores/confirmDialogStore.js";

const variantStyles = {
  danger: {
    iconWrap: "bg-red-100 dark:bg-red-950/50",
    icon: "text-red-600 dark:text-red-400",
    confirm:
      "bg-red-600 text-white hover:bg-red-500 focus-visible:ring-red-500/40 shadow-sm shadow-red-900/20",
  },
  warning: {
    iconWrap: "bg-brand/10 dark:bg-brand/20",
    icon: "text-brand",
    confirm:
      "bg-brand text-neutral-950 hover:bg-brand-hover focus-visible:ring-brand/40 shadow-sm",
  },
  neutral: {
    iconWrap: "bg-zinc-100 dark:bg-zinc-800",
    icon: "text-zinc-600 dark:text-zinc-300",
    confirm:
      "bg-brand text-neutral-950 hover:bg-brand-hover focus-visible:ring-brand/40 shadow-sm",
  },
};

const ConfirmDialog = () => {
  const isOpen = useConfirmDialogStore((s) => s.isOpen);
  const title = useConfirmDialogStore((s) => s.title);
  const message = useConfirmDialogStore((s) => s.message);
  const confirmLabel = useConfirmDialogStore((s) => s.confirmLabel);
  const cancelLabel = useConfirmDialogStore((s) => s.cancelLabel);
  const variant = useConfirmDialogStore((s) => s.variant);
  const resolve = useConfirmDialogStore((s) => s.resolve);

  const cancelRef = React.useRef(null);

  React.useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        resolve(false);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    const t = window.setTimeout(() => cancelRef.current?.focus(), 0);

    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, resolve]);

  if (!isOpen) return null;

  const vs = variantStyles[variant] ?? variantStyles.danger;
  const Icon = variant === "neutral" ? InformationCircleIcon : ExclamationTriangleIcon;

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-zinc-950/60 backdrop-blur-[2px] transition-opacity"
        aria-label="Close dialog"
        onClick={() => resolve(false)}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby={message ? "confirm-dialog-desc" : undefined}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xl shadow-zinc-950/25 dark:border-zinc-700/80 dark:bg-zinc-900"
      >
        <div className="p-6 sm:p-7">
          <div className="flex gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${vs.iconWrap}`}
            >
              <Icon className={`h-7 w-7 ${vs.icon}`} aria-hidden />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <h2
                id="confirm-dialog-title"
                className="text-lg font-semibold leading-tight text-zinc-900 dark:text-zinc-50"
              >
                {title}
              </h2>
              {message ? (
                <p
                  id="confirm-dialog-desc"
                  className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400"
                >
                  {message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
            <button
              ref={cancelRef}
              type="button"
              onClick={() => resolve(false)}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 sm:w-auto"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={() => resolve(true)}
              className={`inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 sm:w-auto ${vs.confirm}`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmDialog;
