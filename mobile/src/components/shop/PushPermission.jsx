import React from "react";
import { AppState, Linking, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useToastStore } from "../../stores/toastStore";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, tintButtonStyle } from "../../theme/ui";
import { askForPush, canPush, pushState } from "../../utils/push";
import { NOTICES } from "@shared/notices.js";

/** Asks for phone notifications with the reason first. `quiet` hides it when there is nothing to ask. */
export default function PushPermission({ quiet = false, style }) {
  const { colors } = useAppTheme();
  const [state, setState] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!canPush) return undefined;
    const look = () => pushState().then(setState).catch(() => {});
    look();
    // The customer may come back from the phone's settings.
    const listener = AppState.addEventListener("change", (next) => { if (next === "active") look(); });
    return () => listener.remove();
  }, []);

  if (!canPush || state === null || (quiet && state !== "ask")) return null;
  const turnOn = async () => {
    setBusy(true);
    try {
      setState(await askForPush());
    } catch {
      useToastStore.getState().show(NOTICES.phoneFailed);
    }
    setBusy(false);
  };
  return (
    <View style={[panelStyle(colors, { padding: 16, gap: 10 }), style]}>
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600" }}>{NOTICES.phoneTitle}</Text>
      <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>{state === "on" ? NOTICES.phoneOn : state === "ask" ? NOTICES.phoneAsk : NOTICES.phoneBlocked}</Text>
      {state === "ask" ? <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => void turnOn()} style={primaryButtonStyle(colors, { opacity: busy ? 0.6 : 1 })}><Text style={primaryButtonTextStyle(colors)}>{NOTICES.phoneButton}</Text></TouchableOpacity> : null}
      {state === "blocked" ? <TouchableOpacity accessibilityRole="button" onPress={() => void Linking.openSettings().catch(() => {})} style={tintButtonStyle(colors)}><Text style={{ color: colors.text, fontWeight: "600", fontSize: 16 }}>{NOTICES.phoneSettings}</Text></TouchableOpacity> : null}
    </View>
  );
}
