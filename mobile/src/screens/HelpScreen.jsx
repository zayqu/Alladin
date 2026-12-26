import { Linking, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "../components/Text";
import { ListRows } from "../components/shop/Rows";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToOrders, navigateToPrivacyPolicy, navigateToProfile, navigateToStack } from "../navigation/getRootNavigation";
import { useStoreThemeStore } from "../stores/storeThemeStore";
import { useUserStore } from "../stores/userStore";
import { screenSubtitleStyle, screenTitleStyle } from "../theme/ui";
import { supportLinks } from "@shared/contact.js";

export default function HelpScreen({ navigation }) {
  const { colors } = useAppTheme();
  const token = useUserStore((s) => s.token);
  const support = supportLinks(useStoreThemeStore((s) => s.brand.phone));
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
        {support ? (
          <>
            <Text style={[screenSubtitleStyle(colors), { marginTop: 24 }]}>Or talk to us</Text>
            <ListRows
              colors={colors}
              style={{ marginTop: 8 }}
              rows={[
                { icon: "logo-whatsapp", title: "WhatsApp", hint: support.number, onPress: () => void Linking.openURL(support.whatsapp).catch(() => {}) },
                { icon: "call-outline", title: "Call us", hint: support.number, onPress: () => void Linking.openURL(support.call).catch(() => {}) },
              ]}
            />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
