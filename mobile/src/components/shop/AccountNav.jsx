import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { useRoute } from "@react-navigation/native";
import { useAppTheme } from "../../hooks/useAppTheme";

const LINKS = [
  { screen: "Orders", label: "My Orders", activeRoutes: ["Orders", "AccountOrderDetail"] },
  { screen: "Wishlist", label: "Wishlist", activeRoutes: ["Wishlist"] },
  { screen: "Profile", label: "Profile", activeRoutes: ["Profile"] },
];

export default function AccountNav({ navigation }) {
  const route = useRoute();
  const { colors } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
        marginBottom: 16,
      }}
      accessibilityRole="tablist"
    >
      {LINKS.map((link) => {
        const active = link.activeRoutes.includes(route.name);
        return (
          <TouchableOpacity
            key={link.screen}
            onPress={() => {
              if (route.name !== link.screen) navigation.navigate(link.screen);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 12,
              marginBottom: -StyleSheet.hairlineWidth,
              borderBottomWidth: 2,
              borderBottomColor: active ? colors.accent : "transparent",
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontWeight: "700",
                color: active ? colors.accent : colors.muted,
              }}
            >
              {link.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
