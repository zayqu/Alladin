import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { Ionicons } from "@expo/vector-icons";
import { useUserStore } from "../../stores/userStore";
import { useWishlistStore, selectWishlistCount } from "../../stores/wishlistStore";
import { getRootNavigation, navigateToLogin } from "../../navigation/getRootNavigation";

export default function WishlistHeaderButton({ navigation, colors }) {
  const token = useUserStore((s) => s.token);
  const count = useWishlistStore(selectWishlistCount);
  const stackNav = getRootNavigation(navigation);

  if (!token) {
    return (
      <TouchableOpacity
        onPress={() => navigateToLogin(navigation, { next: "Wishlist" })}
        style={{ padding: 8 }}
        accessibilityLabel="Sign in to view wishlist"
      >
        <Ionicons name="heart-outline" size={22} color={colors.text} />
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={() => stackNav?.navigate("Wishlist")}
      style={{ padding: 8 }}
      accessibilityLabel="Wishlist"
    >
      <View>
        <Ionicons name="heart-outline" size={22} color={colors.text} />
        {count > 0 ? (
          <View
            style={{
              position: "absolute",
              top: -4,
              right: -6,
              minWidth: 16,
              height: 16,
              borderRadius: 8,
              backgroundColor: colors.accent,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 3,
            }}
          >
            <Text style={{ color: colors.btnOnPrimary ?? "#fff", fontSize: 9, fontWeight: "800" }}>
              {count > 99 ? "99+" : count}
            </Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}
