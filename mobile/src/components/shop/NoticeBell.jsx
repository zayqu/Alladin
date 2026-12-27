import { TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import { useUnread } from "../../hooks/useUnread";
import { navigateToStack } from "../../navigation/getRootNavigation";
import { NOTICES } from "@shared/notices.js";

/** Bell with the number of new things, messages included. Signed-out customers sign in first. */
export default function NoticeBell({ navigation, colors }) {
  const { messages, notices } = useUnread();
  const count = messages + notices;
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={count ? `${NOTICES.title}, ${count} new` : NOTICES.title} onPress={() => navigateToStack(navigation, "Notifications")} style={{ padding: 8 }}>
      <Ionicons name="notifications-outline" size={22} color={colors.text} />
      {count > 0 ? (
        <View style={{ position: "absolute", top: 3, right: 1, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent }}>
          <Text style={{ color: colors.btnOnPrimary, fontSize: 10, fontWeight: "700" }}>{count > 99 ? "99+" : count}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}
