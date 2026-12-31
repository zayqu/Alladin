import React from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../components/Text";
import { ListRows } from "../components/shop/Rows";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToConversation, navigateToOrders, navigateToPrivacyPolicy, navigateToProfile, navigateToStack } from "../navigation/getRootNavigation";
import { useUserStore } from "../stores/userStore";
import { panelStyle, screenSubtitleStyle, screenTitleStyle, sectionTitleStyle } from "../theme/ui";
import { useStoreThemeStore } from "../stores/storeThemeStore";
import { AGENTS } from "@shared/shipping.js";
import { HELP, RETURNS, TERMS, businessLines, helpQuestions } from "@shared/help.js";
import { CHAT } from "@shared/messages.js";

export default function HelpScreen({ navigation }) {
  const { colors } = useAppTheme();
  const token = useUserStore((s) => s.token);
  const brand = useStoreThemeStore((s) => s.brand);
  const hasReturns = brand.has_returns_policy;
  const business = businessLines(brand);
  const [open, setOpen] = React.useState(null);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={screenTitleStyle(colors)}>What do you need help with?</Text>
        <Text style={screenSubtitleStyle(colors)}>{HELP.intro}</Text>
        <View style={panelStyle(colors, { marginTop: 20, paddingHorizontal: 16 })}>
          {helpQuestions(brand).map(([question, answer], n) => (
            <View key={question} style={{ borderTopWidth: n ? 1 : 0, borderTopColor: colors.border }}>
              <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: open === n }} onPress={() => setOpen(open === n ? null : n)} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 12 }}>
                <Text style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: "600" }}>{question}</Text>
                <Ionicons name={open === n ? "chevron-up" : "chevron-down"} size={18} color={colors.muted} />
              </TouchableOpacity>
              {open === n ? <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 22, paddingBottom: 16 }}>{answer}</Text> : null}
            </View>
          ))}
        </View>

        <Text style={sectionTitleStyle(colors, { marginTop: 28 })}>{HELP.more}</Text>
        <ListRows
          colors={colors}
          style={{ marginTop: 10 }}
          rows={[
            { icon: "chatbubble-ellipses-outline", title: CHAT.start, hint: token ? "We answer in your messages" : "Sign in first", onPress: () => navigateToConversation(navigation) },
            { icon: "cube-outline", title: "My orders", hint: "Updates, payment and problems", onPress: () => navigateToOrders(navigation) },
            token
              ? { icon: "key-outline", title: "Change my password", hint: "In your profile", onPress: () => navigateToProfile(navigation) }
              : { icon: "key-outline", title: "I forgot my password", hint: "Get a link by email", onPress: () => navigateToStack(navigation, "ForgotPassword") },
            ...(hasReturns ? [{ icon: "return-down-back-outline", title: RETURNS.title, hint: RETURNS.hint, onPress: () => navigateToStack(navigation, "ReturnsPolicy") }] : []),
            ...(brand.has_shipping_agents ? [{ icon: "boat-outline", title: AGENTS.title, hint: AGENTS.hint, onPress: () => navigateToStack(navigation, "ShippingAgents") }] : []),
            ...(brand.has_terms ? [{ icon: "reader-outline", title: TERMS.title, hint: TERMS.hint, onPress: () => navigateToStack(navigation, "Terms") }] : []),
            { icon: "document-text-outline", title: "My data and privacy", hint: "Read the privacy policy", onPress: () => navigateToPrivacyPolicy(navigation) },
          ]}
        />
        {business.length ? <Text selectable style={{ color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 24 }}>{business.join("\n")}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
