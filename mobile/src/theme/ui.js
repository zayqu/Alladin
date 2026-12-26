import { StyleSheet } from "react-native";

export const RADIUS = { sm: 8, md: 12, lg: 16 };

/** @deprecated Prefer colors.btnOnPrimary from useAppTheme */
export const ON_PRIMARY = "#0a0a0a";

export function screenTitleStyle(colors) {
  return {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.4,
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
    borderWidth: 1,
    borderColor: colors.borderStrong ?? colors.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    color: colors.text,
    backgroundColor: colors.bgElevated,
    fontSize: 16,
    ...extra,
  };
}

export function panelStyle(colors, extra = {}) {
  return {
    backgroundColor: colors.bgElevated,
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
    fontWeight: "600",
    fontSize: 16,
  };
}

/** Second choice next to a gold button: gold tint, no border. */
export function tintButtonStyle(colors, extra = {}) {
  return primaryButtonStyle(colors, { backgroundColor: colors.accentSoft, ...extra });
}

export function sectionTitleStyle(colors, extra = {}) {
  return { fontSize: 17, lineHeight: 22, fontWeight: "600", color: colors.text, ...extra };
}

export function outlineButtonStyle(colors, extra = {}) {
  return {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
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

/** Red outline: for actions that take something away, such as cancelling an order. */
export function dangerButtonStyle(colors, extra = {}) {
  return outlineButtonStyle(colors, { borderColor: colors.dangerText, ...extra });
}

export function dangerButtonTextStyle(colors) {
  return { ...outlineButtonTextStyle(colors), color: colors.dangerText };
}

export function qtyControlStyle(colors) {
  return {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderStrong ?? colors.border,
    borderRadius: RADIUS.sm,
    backgroundColor: colors.bgElevated,
  };
}

export function qtyBtnStyle() {
  return {
    width: 44,
    height: 44,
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
export function productGridCardWidth(screenWidth, { columns = 2, padding = 16, gap = 12 } = {}) {
  const totalGap = gap * (columns - 1);
  const totalPad = padding * 2;
  return Math.floor((screenWidth - totalPad - totalGap) / columns);
}
