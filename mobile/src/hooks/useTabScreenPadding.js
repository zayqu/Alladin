import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Matches `TAB_BAR_BODY_HEIGHT` in RootNavigator. */
const TAB_BAR_BODY_HEIGHT = 56;
const TAB_BAR_TOP_PAD = 6;

/**
 * Bottom padding for scrollable tab screens (clears the tab bar).
 * Set `forTabScreen: false` on stack screens that reuse tab layouts (e.g. ProductList).
 */
export function useTabScreenPadding(extra = 16, { forTabScreen = true } = {}) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 10 : 0);

  if (!forTabScreen) {
    return bottomInset + extra;
  }

  return TAB_BAR_BODY_HEIGHT + TAB_BAR_TOP_PAD + bottomInset + extra;
}
