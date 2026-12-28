import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";

const BOX = 36;
const END = 28;

/** From us to the customer, with the box where the order is now. The shop has the same in web/src/components/shop/RouteLine.jsx. */
export default function RouteLine({ route, colors }) {
  const [width, setWidth] = React.useState(0);
  if (!route) return null;
  const left = Math.max(0, Math.min(width - BOX, width * route.progress - BOX / 2));
  const end = { position: "absolute", top: (BOX - END) / 2, width: END, height: END, borderRadius: END / 2, alignItems: "center", justifyContent: "center", borderWidth: 2, backgroundColor: colors.bgElevated };

  return (
    <View accessible accessibilityLabel={`From ${route.from} to ${route.to}. Now: ${route.now}.`}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 24 }}>
        {[["From", route.from], ["To", route.to]].map(([label, place], i) => (
          <View key={label} style={{ flexShrink: 1 }}>
            <Text style={{ color: colors.muted, fontSize: 14, textAlign: i ? "right" : "left" }}>{label}</Text>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600", textAlign: i ? "right" : "left" }}>{place}</Text>
          </View>
        ))}
      </View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: BOX, marginVertical: 14, justifyContent: "center" }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.border }}>
          <View style={{ height: 4, borderRadius: 2, width: `${Math.round(route.progress * 100)}%`, backgroundColor: colors.accent }} />
        </View>
        <View style={[end, { left: 0, borderColor: colors.accent }]}><Ionicons name="location-outline" size={15} color={colors.text} /></View>
        <View style={[end, { right: 0, borderColor: route.progress >= 1 ? colors.accent : colors.borderStrong }]}><Ionicons name="home-outline" size={14} color={colors.text} /></View>
        {width ? (
          <View style={{ position: "absolute", left, top: 0, width: BOX, height: BOX, borderRadius: BOX / 2, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent }}>
            <Ionicons name="cube-outline" size={20} color={colors.btnOnPrimary} />
          </View>
        ) : null}
      </View>
      <Text style={{ textAlign: "center", color: colors.text, fontSize: 16 }}><Text style={{ color: colors.muted }}>Now: </Text><Text style={{ fontWeight: "600" }}>{route.now}</Text></Text>
    </View>
  );
}
