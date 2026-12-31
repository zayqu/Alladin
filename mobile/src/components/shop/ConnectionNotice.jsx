import React from "react";
import { ActivityIndicator, Image, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, tintButtonStyle } from "../../theme/ui";
import { internetWorks } from "../../utils/internetWorks";
import { PROBLEM_WORDS } from "@shared/connection.js";
import { CATALOG_LIST } from "@shared/storefrontLabels.js";
import lamp from "../../../assets/offline-lamp.png";

/**
 * Shown when the shop can't be reached. `compact` sits above saved products; otherwise it fills the empty space.
 * `reason` comes from connectionProblem() in shared/connection.js. No answer does not prove
 * that the internet is off, so nobody is told that it is: when other places answer, the problem is ours.
 * `title` and `body` replace the words about products. While `onRetry` is busy the button cannot be pressed again.
 */
export default function ConnectionNotice({ reason = "offline", compact = false, busy: loading = false, onRetry, style, title: givenTitle, body: givenBody }) {
  const { colors } = useAppTheme();
  const [trying, setTrying] = React.useState(false);
  const busy = loading || trying;
  const retry = async () => {
    setTrying(true);
    try {
      await onRetry();
    } finally {
      setTrying(false);
    }
  };
  /** null while checking. */
  const [internet, setInternet] = React.useState(null);
  React.useEffect(() => {
    if (busy) return undefined;
    let current = true;
    void internetWorks().then((works) => { if (current) setInternet(works); });
    return () => { current = false; };
  }, [busy]);

  const known = PROBLEM_WORDS[reason];
  const [problem, advice] = known ?? (reason === "server" || internet
    ? [CATALOG_LIST.unreachableTitle, CATALOG_LIST.unreachableBody]
    : internet === false
      ? [CATALOG_LIST.offlineTitle, CATALOG_LIST.offlineEmpty]
      : [CATALOG_LIST.loadErrorTitle, CATALOG_LIST.loadErrorBody]);
  const title = givenTitle ?? problem;
  // "Check your connection" from the page would be wrong when the shop did answer.
  const body = known && !compact ? advice : givenBody;

  if (compact) {
    return (
      <View style={[panelStyle(colors, { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 12 }), style]}>
        <Image source={lamp} style={{ width: 56, height: 42 }} accessibilityIgnoresInvertColors />
        <View style={{ flex: 1 }}>
          <Text accessibilityLiveRegion="polite" style={{ color: colors.text, fontWeight: "600", fontSize: 15 }}>{title}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 17, marginTop: 1 }}>{body ?? CATALOG_LIST.offlineSaved}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={busy}
          onPress={() => void retry()}
          style={tintButtonStyle(colors, { paddingVertical: 0, paddingHorizontal: 14, height: 40, minWidth: 84 })}
        >
          {busy ? <ActivityIndicator size="small" color={colors.text} /> : <Text style={{ color: colors.text, fontWeight: "600", fontSize: 14 }}>{CATALOG_LIST.retry}</Text>}
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[panelStyle(colors, { alignItems: "center", paddingHorizontal: 24, paddingTop: 32, paddingBottom: 28 }), style]}>
      <Image source={lamp} style={{ width: 160, height: 120 }} accessibilityIgnoresInvertColors />
      <Text accessibilityLiveRegion="polite" style={{ color: colors.text, fontWeight: "700", fontSize: 20, marginTop: 20, textAlign: "center" }}>{title}</Text>
      <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 8, textAlign: "center" }}>
        {body ?? advice}
      </Text>
      <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => void retry()} style={primaryButtonStyle(colors, { marginTop: 24, alignSelf: "stretch", minHeight: 50 })}>
        {busy ? <ActivityIndicator color={colors.btnOnPrimary} /> : <Text style={primaryButtonTextStyle(colors)}>{CATALOG_LIST.retry}</Text>}
      </TouchableOpacity>
    </View>
  );
}
