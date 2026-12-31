import { Platform } from "react-native";
import * as StoreReview from "expo-store-review";

/**
 * The star window of Google or Apple, after a customer wrote any review, good or bad: asking only happy customers is
 * against their rules. The phone decides itself whether it shows the window, and how often.
 */
export async function askStoreReview() {
  if (Platform.OS === "web") return;
  try {
    if (await StoreReview.hasAction()) await StoreReview.requestReview();
  } catch {
    /* never in the way of the customer */
  }
}
