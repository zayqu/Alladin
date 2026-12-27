import { Platform } from "react-native";
import Constants from "expo-constants";
import { requireOptionalNativeModule } from "expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import http from "../api/http";

/**
 * Phone notifications are part of the installed app from version 1.1.0 on, not of an update sent over the internet.
 * In older apps, and in a browser, everything here quietly does nothing.
 */
export const canPush = Platform.OS !== "web" && Boolean(requireOptionalNativeModule("ExpoPushTokenManager"));
const STORAGE_KEY = "alladin_push_token";
const lib = () => require("expo-notifications");

if (canPush) {
  // Also while the app is open.
  lib().setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
}

/** "on", "ask" (never answered), "blocked" (only the phone's settings can change it) or "none" */
export async function pushState() {
  if (!canPush) return "none";
  const { granted, canAskAgain } = await lib().getPermissionsAsync();
  return granted ? "on" : canAskAgain ? "ask" : "blocked";
}

/** Tells our server which phone this is. Called again at every start, because the phone may get a new address. */
export async function registerPhone() {
  if ((await pushState()) !== "on") return false;
  if (Platform.OS === "android") await lib().setNotificationChannelAsync("default", { name: "Orders, prices and messages", importance: lib().AndroidImportance.HIGH });
  const { data: token } = await lib().getExpoPushTokenAsync({ projectId: Constants.expoConfig?.extra?.eas?.projectId });
  await http.post("/v1/customer/addPushDevice", { token, platform: Platform.OS });
  await AsyncStorage.setItem(STORAGE_KEY, token);
  return true;
}

/** The customer tapped "Turn on". */
export async function askForPush() {
  await lib().requestPermissionsAsync();
  const state = await pushState();
  if (state === "on") await registerPhone();
  return state;
}

/** Before signing out: this phone must not show the news of somebody who left. */
export async function forgetPhone() {
  if (!canPush) return;
  const token = await AsyncStorage.getItem(STORAGE_KEY);
  if (!token) return;
  await http.post("/v1/customer/removePushDevice", { token }, { timeout: 8_000 });
  await AsyncStorage.removeItem(STORAGE_KEY);
}

/** Calls `open` with the place a tapped notification leads to, also when the tap started the app. */
export function onPushTap(open) {
  if (!canPush) return () => {};
  const go = (response) => { if (response) open(response.notification.request.content.data?.target); };
  const first = lib().getLastNotificationResponse();
  if (first) {
    go(first);
    lib().clearLastNotificationResponse();
  }
  const listener = lib().addNotificationResponseReceivedListener(go);
  return () => listener.remove();
}
