import { ActivityIndicator, Image, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API_BASE_URL } from "../../constants/config";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useUserStore } from "../../stores/userStore";
import { RADIUS } from "../../theme/ui";
import { REQUESTS, requestState } from "@shared/requests.js";
import { Text } from "../Text";
import RemoteImage from "../RemoteImage";
import ConnectionNotice from "./ConnectionNotice";
import EmptyState from "./EmptyState";

const LOOK = { good: ["checkmark-circle", "success"], warn: ["alert-circle-outline", "dangerText"], plain: ["time-outline", "muted"] };

export function RequestStateLine({ row }) {
  const { colors } = useAppTheme();
  const { text, tone } = requestState(row);
  const [icon, key] = LOOK[tone];
  const color = colors[key] ?? colors.text;
  return (
    <View style={{ flexDirection: "row", gap: 6, marginTop: 5 }}>
      <Ionicons name={icon} size={16} color={color} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, color, fontSize: 14, lineHeight: 19 }}>{text}</Text>
    </View>
  );
}

/** A picture only the signed-in customer may see. */
export function PrivatePhoto({ path, size = 64, label }) {
  const { colors } = useAppTheme();
  const token = useUserStore((s) => s.token);
  const box = { width: size, height: size, borderRadius: RADIUS.sm, backgroundColor: colors.surface };
  if (!path) return <View style={[box, { alignItems: "center", justifyContent: "center" }]}><Ionicons name="cube-outline" size={size / 2.6} color={colors.muted} /></View>;
  return <Image source={{ uri: `${API_BASE_URL}/api/v1/customer/${path}`, headers: { Authorization: `Bearer ${token}` } }} accessibilityLabel={label} resizeMode="cover" style={box} />;
}

/** The photo of a price: ours of this offer, or the shop's of the product. */
export function QuotePhoto({ quote, size = 64 }) {
  if (quote.product_image && !quote.has_photo) return <RemoteImage uri={quote.product_image} containerStyle={{ width: size, height: size, borderRadius: RADIUS.sm, overflow: "hidden", backgroundColor: "#fff" }} accessibilityLabel={quote.title} />;
  return <PrivatePhoto path={quote.has_photo ? `getQuotePhoto/${quote.id}` : null} size={size} label={quote.title} />;
}

/** The whole screen while there is nothing to show. */
export function RequestProblem({ status, onRetry }) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 16, justifyContent: status === "loading" ? "center" : "flex-start" }} edges={["bottom", "left", "right"]}>
      {status === "loading" ? <ActivityIndicator color={colors.accent} /> : status === "missing" ? <EmptyState icon="pricetags-outline" title={REQUESTS.missing} /> : <ConnectionNotice title={REQUESTS.loadFailed} onRetry={onRetry} />}
    </SafeAreaView>
  );
}
