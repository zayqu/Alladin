import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "../components/Text";
import { ListRows } from "../components/shop/Rows";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToOrders, navigateToPrivacyPolicy, navigateToProfile, navigateToStack } from "../navigation/getRootNavigation";
import { useUserStore } from "../stores/userStore";
import { screenSubtitleStyle, screenTitleStyle } from "../theme/ui";

export default function HelpScreen({ navigation }) {
  const { colors } = useAppTheme();
  const token = useUserStore((s) => s.token);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={screenTitleStyle(colors)}>What do you need help with?</Text>
        <Text style={screenSubtitleStyle(colors)}>Pick a topic and we’ll take you to the right place.</Text>
        <ListRows
          colors={colors}
          style={{ marginTop: 20 }}
          rows={[
            { icon: "cube-outline", title: "Where is my order?", hint: "Open the order to see its updates", onPress: () => navigateToOrders(navigation) },
            { icon: "alert-circle-outline", title: "Something is wrong with my order", hint: "Open the order, then Report a problem", onPress: () => navigateToOrders(navigation) },
            { icon: "card-outline", title: "I need to pay for an order", hint: "Open the order to see how to pay", onPress: () => navigateToOrders(navigation) },
            token
              ? { icon: "key-outline", title: "Change my password", hint: "In your profile", onPress: () => navigateToProfile(navigation) }
              : { icon: "key-outline", title: "I forgot my password", hint: "Get a link by email", onPress: () => navigateToStack(navigation, "ForgotPassword") },
            { icon: "document-text-outline", title: "My data and privacy", hint: "Read the privacy policy", onPress: () => navigateToPrivacyPolicy(navigation) },
          ]}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
