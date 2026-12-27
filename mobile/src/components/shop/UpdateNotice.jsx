import { Linking, Modal, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, tintButtonStyle } from "../../theme/ui";
import { APP_UPDATE } from "@shared/appUpdate.js";

/** Says that a newer app is in the store. A required update has no "Later". */
export default function UpdateNotice({ colors, update, onLater }) {
  const { required, url } = update;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={required ? () => {} : onLater}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 20 }}>
        <View style={panelStyle(colors, { padding: 20 })}>
          <Text accessibilityRole="header" style={{ color: colors.text, fontWeight: "700", fontSize: 20 }}>{required ? APP_UPDATE.requiredTitle : APP_UPDATE.title}</Text>
          <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 8 }}>{required ? APP_UPDATE.requiredBody : APP_UPDATE.body}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => void Linking.openURL(url).catch(() => {})} style={primaryButtonStyle(colors, { marginTop: 20, minHeight: 50 })}>
            <Text style={primaryButtonTextStyle(colors)}>{APP_UPDATE.update}</Text>
          </TouchableOpacity>
          {required ? null : (
            <TouchableOpacity accessibilityRole="button" onPress={onLater} style={tintButtonStyle(colors, { marginTop: 10, minHeight: 50 })}>
              <Text style={{ color: colors.text, fontWeight: "600", fontSize: 16 }}>{APP_UPDATE.later}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}
