import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, useWindowDimensions } from "react-native";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import EmptyState from "../components/shop/EmptyState";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useRequireAuth } from "../navigation/useRequireAuth";
import { navigateToHomeTab } from "../navigation/getRootNavigation";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import ProductCard from "../components/shop/ProductCard";
import { productGridCardWidth } from "../theme/ui";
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
      <FlatList
        data={items}
        keyExtractor={(p) => String(p.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 32, gap: 14 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
        }
        ListEmptyComponent={
          failed ? (
            <ConnectionNotice reason={failed} onRetry={() => fetchWishlist()} style={{ marginHorizontal: 16 }} />
          ) : (
            <EmptyState icon="heart-outline" title={WISHLIST.emptyTitle} body="Tap the heart on a product to keep it here." action={WISHLIST.browseProducts} onAction={() => navigateToHomeTab(navigation)} />
          )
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
