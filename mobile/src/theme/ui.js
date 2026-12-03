import { StyleSheet } from "react-native";
import { RADIUS } from "@shared/design-tokens/theme";

export { RADIUS };

/** @deprecated Prefer colors.btnOnPrimary from useAppTheme */
export const ON_PRIMARY = "#0a0a0a";

export function screenTitleStyle(colors) {
  return {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.3,
  };
}

export function screenSubtitleStyle(colors) {
  return {
    color: colors.muted,
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
  };
}

export function inputStyle(colors, extra = {}) {
  return {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong ?? colors.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.text,
    backgroundColor: colors.bgMuted ?? colors.surface,
    fontSize: 15,
    ...extra,
  };
}

export function panelStyle(colors, extra = {}) {
  return {
    backgroundColor: colors.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderRadius: RADIUS.md,
    ...extra,
  };
}

export function primaryButtonStyle(colors, extra = {}) {
  return {
    backgroundColor: colors.accent,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
    ...extra,
  };
}

export function primaryButtonTextStyle(colors) {
  return {
    color: colors?.btnOnPrimary ?? ON_PRIMARY,
    fontWeight: "700",
    fontSize: 15,
  };
}

export function outlineButtonStyle(colors, extra = {}) {
  return {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong ?? colors.border,
    backgroundColor: colors.bgElevated,
    ...extra,
  };
}

export function outlineButtonTextStyle(colors) {
  return {
    color: colors.text,
    fontWeight: "600",
    fontSize: 15,
  };
}

export function qtyControlStyle(colors) {
  return {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong ?? colors.border,
    borderRadius: RADIUS.sm,
  };
}

export function qtyBtnStyle() {
  return {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  };
}

/** Chip / pill on top of product photos (wishlist, quick view). */
export function imageOverlayStyle(colors, extra = {}) {
  return {
    backgroundColor: colors.overlayOnImage,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.overlayOnImageBorder ?? colors.border,
    ...extra,
  };
}

/** Fixed width for a 2-column product grid (padding + gap accounted for). */
export function productGridCardWidth(screenWidth, { columns = 2, padding = 16, gap = 10 } = {}) {
  const totalGap = gap * (columns - 1);
  const totalPad = padding * 2;
  return Math.floor((screenWidth - totalPad - totalGap) / columns);
}
