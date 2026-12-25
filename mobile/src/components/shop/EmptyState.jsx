import { TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";

export default function EmptyState({ icon, title, body, action, onAction }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ alignItems: "center", marginTop: 48, paddingHorizontal: 24 }}>
      <View style={{ width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center", backgroundColor: colors.accentSoft }}>
        <Ionicons name={icon} size={38} color={colors.text} />
      </View>
      <Text style={{ color: colors.text, fontWeight: "700", fontSize: 20, marginTop: 20, textAlign: "center" }}>{title}</Text>
      {body ? <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8, fontSize: 15, lineHeight: 21 }}>{body}</Text> : null}
      {action ? (
        <TouchableOpacity onPress={onAction} style={primaryButtonStyle(colors, { marginTop: 24, alignSelf: "stretch" })}>
          <Text style={primaryButtonTextStyle(colors)}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
