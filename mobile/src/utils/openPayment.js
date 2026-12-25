import { Linking } from "react-native";
import * as WebBrowser from "expo-web-browser";

/** Opens the payment page inside the app; it closes by itself when the customer has paid or cancelled. */
export async function openPayment(url) {
  try {
    await WebBrowser.openAuthSessionAsync(url, "alladin://payment-done", { preferEphemeralSession: true });
  } catch {
    await Linking.openURL(url);
  }
}
