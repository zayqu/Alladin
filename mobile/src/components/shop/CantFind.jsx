import { TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { navigateToNewRequest } from "../../navigation/getRootNavigation";
import { panelStyle, primaryButtonTextStyle, tintButtonStyle } from "../../theme/ui";
import { CHAT } from "@shared/messages.js";
import { REQUESTS } from "@shared/requests.js";

/** Asks the shop to look for something, with photos and a quantity, and gets a price. */
export default function CantFind() {
  const { colors } = useAppTheme();
  const navigation = useNavigation();
  return (
    <View style={panelStyle(colors, { marginHorizontal: 16, marginTop: 28, padding: 20 })}>
      <Ionicons name="chatbox-ellipses-outline" size={24} color={colors.text} />
      <Text style={{ color: colors.text, fontSize: 17, fontWeight: "600", marginTop: 14 }}>{CHAT.findTitle}</Text>
      <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 4 }}>{CHAT.findBody}</Text>
      <TouchableOpacity accessibilityRole="button" onPress={() => navigateToNewRequest(navigation)} style={tintButtonStyle(colors, { marginTop: 16 })}>
        <Text style={[primaryButtonTextStyle(colors), { color: colors.text }]}>{REQUESTS.ask}</Text>
      </TouchableOpacity>
    </View>
  );
}
