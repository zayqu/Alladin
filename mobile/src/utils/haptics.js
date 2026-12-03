import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

/** Safe no-op on web / unsupported environments */
async function safe(run) {
  if (Platform.OS === "web") return;
  try {
    await run();
  } catch {
    /* iOS simulator without haptics, etc. */
  }
}

export function hapticLight() {
  return safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

export function hapticMedium() {
  return safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
}

export function hapticSuccess() {
  return safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}
