import { TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { navigateToConversation } from "../../navigation/getRootNavigation";
import { panelStyle, primaryButtonTextStyle, tintButtonStyle } from "../../theme/ui";
import { CHAT } from "@shared/messages.js";

/** Asks the shop to look for something, in the messages, where a photo can be sent. */
export default function CantFind() {
  const { colors } = useAppTheme();
  const navigation = useNavigation();
  return (
    <View style={panelStyle(colors, { marginHorizontal: 16, marginTop: 28, padding: 20 })}>
      <Ionicons name="chatbox-ellipses-outline" size={24} color={colors.text} />
      <Text style={{ color: colors.text, fontSize: 17, fontWeight: "600", marginTop: 14 }}>{CHAT.findTitle}</Text>
      <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 4 }}>{CHAT.findBody}</Text>
      <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation)} style={tintButtonStyle(colors, { marginTop: 16 })}>
        <Text style={[primaryButtonTextStyle(colors), { color: colors.text }]}>{CHAT.findAction}</Text>
      </TouchableOpacity>
    </View>
  );
}
