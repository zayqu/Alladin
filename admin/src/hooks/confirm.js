import { useConfirmDialogStore } from "@/stores/confirmDialogStore.js";

/**
 * Styled modal confirmation (replaces window.confirm).
 * @param {{ title?: string; message?: string; confirmLabel?: string; cancelLabel?: string; variant?: 'danger' | 'neutral' | 'warning' }} [options]
 * @returns {Promise<boolean>}
 */
export function confirm(options) {
  return useConfirmDialogStore.getState().requestConfirm(options);
}
