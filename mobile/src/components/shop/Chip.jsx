import { TouchableOpacity } from "react-native";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { RADIUS } from "../../theme/ui";

/** Small choice button: gold outline when it is the chosen one. */
export default function Chip({ label, active = false, onPress, children }) {
  const { colors } = useAppTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        minHeight: 40,
        paddingHorizontal: active ? 13 : 14,
        borderRadius: RADIUS.sm,
        borderWidth: active ? 2 : 1,
        borderColor: active ? colors.accentInk : colors.borderStrong,
        backgroundColor: colors.bgElevated,
      }}
    >
      <Text style={{ color: colors.text, fontSize: 14 }}>{label}</Text>
      {children}
    </TouchableOpacity>
  );
}
