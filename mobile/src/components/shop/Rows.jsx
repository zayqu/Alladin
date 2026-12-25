import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { panelStyle } from "../../theme/ui";

/** Card of tappable rows: icon, title, hint, arrow. */
export function ListRows({ rows, colors, style }) {
  return (
    <View style={[panelStyle(colors, { overflow: "hidden" }), style]}>
      {rows.map(({ icon, title, hint, onPress, danger }, i) => (
        <TouchableOpacity
          key={title}
          accessibilityRole="button"
          onPress={onPress}
          style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 60, paddingHorizontal: 16, paddingVertical: 10 }}
        >
          <Ionicons name={icon} size={20} color={danger ? colors.dangerText : colors.text} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, color: danger ? colors.dangerText : colors.text }}>{title}</Text>
            {hint ? <Text numberOfLines={1} style={{ fontSize: 13, color: colors.muted, marginTop: 1 }}>{hint}</Text> : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          {i < rows.length - 1 ? (
            <View style={{ position: "absolute", left: 50, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />
          ) : null}
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function SummaryRow({ label, value, colors, total = false, valueColor }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 16,
        paddingTop: total ? 12 : 0,
        marginTop: total ? 12 : 8,
        borderTopWidth: total ? StyleSheet.hairlineWidth : 0,
        borderTopColor: colors.borderStrong,
      }}
    >
      <Text style={{ color: total ? colors.text : colors.muted, fontSize: total ? 16 : 15, fontWeight: total ? "600" : "400" }}>{label}</Text>
      <Text style={{ color: valueColor ?? colors.text, fontSize: total ? 18 : 15, fontWeight: total ? "700" : "400", flexShrink: 1, textAlign: "right" }}>{value}</Text>
    </View>
  );
}
