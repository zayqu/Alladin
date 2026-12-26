import { Linking, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useStoreThemeStore } from "../../stores/storeThemeStore";
import { panelStyle, primaryButtonTextStyle, tintButtonStyle } from "../../theme/ui";
import { supportLinks } from "@shared/contact.js";

/** Asks the shop to source something, on WhatsApp, where a photo can be sent. */
export default function CantFind() {
  const { colors } = useAppTheme();
  const support = supportLinks(useStoreThemeStore((s) => s.brand.phone));
  if (!support) return null;
  return (
    <View style={panelStyle(colors, { marginHorizontal: 16, marginTop: 28, padding: 20 })}>
      <Ionicons name="chatbox-ellipses-outline" size={24} color={colors.text} />
      <Text style={{ color: colors.text, fontSize: 17, fontWeight: "600", marginTop: 14 }}>Can’t find what you need?</Text>
      <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 4 }}>
        Send us a photo or description on WhatsApp and we’ll look for it.
      </Text>
      <TouchableOpacity
        accessibilityRole="link"
        onPress={() => void Linking.openURL(`${support.whatsapp}?text=${encodeURIComponent("Hello, I am looking for this product:")}`)}
        style={tintButtonStyle(colors, { marginTop: 16 })}
      >
        <Text style={[primaryButtonTextStyle(colors), { color: colors.text }]}>Send a photo</Text>
      </TouchableOpacity>
    </View>
  );
}
