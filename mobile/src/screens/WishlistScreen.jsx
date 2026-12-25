import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { navigateToHomeTab } from "../navigation/getRootNavigation";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import ScreenHeader from "../components/shop/ScreenHeader";
import AccountNav from "../components/shop/AccountNav";
import ProductCard from "../components/shop/ProductCard";
import { primaryButtonStyle, primaryButtonTextStyle, productGridCardWidth } from "../theme/ui";
import { useAppTheme } from "../hooks/useAppTheme";
import { useWishlistStore } from "../stores/wishlistStore";
import { WISHLIST } from "@shared/storefrontLabels.js";

function wishlistItemAsProduct(item) {
  return {
    ...item,
    primary_image: item.primary_image || item.cover_image_url || item.image_url || null,
    stock_quantity: item.stock_quantity,
  };
}

export default function WishlistScreen() {
  const navigation = useNavigation();
  const authed = useRequireAuth(navigation, { nextScreen: "Wishlist" });
  const items = useWishlistStore((s) => s.items);
  const failed = useWishlistStore((s) => s.failed);
  const busy = useWishlistStore((s) => s.loading);
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const [refreshing, setRefreshing] = React.useState(false);
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const cardWidth = productGridCardWidth(width, { gap: 12 });

  React.useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchWishlist({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }, [fetchWishlist]);

  if (!authed) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (busy && items.length === 0 && !refreshing) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <View style={{ paddingHorizontal: 16 }}>
        <ScreenHeader title="Wishlist" />
        <AccountNav navigation={navigation} />
      </View>
      <FlatList
        data={items}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
        contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
        }
        ListEmptyComponent={
          <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 24 }}>
            <Ionicons name="heart-outline" size={56} color={colors.muted} />
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 16, marginTop: 16 }}>{failed ? "Couldn’t load your wishlist. Check your connection." : WISHLIST.emptyTitle}</Text>
            <TouchableOpacity
              onPress={() => (failed ? void fetchWishlist() : navigateToHomeTab(navigation))}
              style={primaryButtonStyle(colors, { marginTop: 20, paddingHorizontal: 24 })}
            >
              <Text style={primaryButtonTextStyle(colors)}>{failed ? "Try again" : WISHLIST.browseProducts}</Text>
            </TouchableOpacity>
          </View>
        }
        initialNumToRender={8}
        windowSize={7}
        renderItem={({ item }) => (
          <ProductCard
            product={wishlistItemAsProduct(item)}
            width={cardWidth}
            onPress={() => navigateToProductDetail(navigation, item)}
          />
        )}
      />
    </SafeAreaView>
  );
}
