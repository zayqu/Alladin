import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../api/http";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToProductList } from "../navigation/navigateProductList";
import { navigateToBrands } from "../navigation/getRootNavigation";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import { asList } from "../utils/apiList";
import ScreenHeader from "../components/shop/ScreenHeader";
import ShopSearchBar from "../components/shop/ShopSearchBar";
import CategoryTile from "../components/shop/CategoryTile";
import { panelStyle } from "../theme/ui";
import BannerPlacementStrip from "../components/shop/BannerPlacementStrip";
import { useBanners } from "../hooks/useBanners";
import { BANNER_PLACEMENTS } from "../constants/bannerPlacements";
import { CATALOG_CROSS_LINKS } from "@shared/storefrontLabels.js";

export default function CategoriesScreen({ navigation }) {
  const { banners: categoryBanners } = useBanners(BANNER_PLACEMENTS.CATEGORY_BANNER);
  const [rows, setRows] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loadError, setLoadError] = React.useState(false);
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const listBottomPad = useTabScreenPadding(20);
  const tileWidth = Math.floor((width - 32 - 12) / 2);

  const load = React.useCallback(async ({ silent } = {}) => {
    if (!silent) setLoading(true);
    setLoadError(false);
    try {
      const r = await http.get("/v1/getCategoriesPublic");
      setRows(asList(r.data.categories));
    } catch {
      setRows([]);
      setLoadError(true);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await load({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  if (loading && rows.length === 0 && !loadError) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["top", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <ScreenHeader title="Shop by category" subtitle="Browse our product departments" />

      {loadError && rows.length === 0 ? (
        <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
          <View style={panelStyle(colors, { padding: 14, backgroundColor: colors.dangerBg })}>
            <Text style={{ color: colors.text, fontWeight: "700" }}>Couldn’t load categories</Text>
            <TouchableOpacity onPress={() => void load()} style={{ marginTop: 10, alignSelf: "flex-start" }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <FlatList
        data={rows}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
        contentContainerStyle={{ paddingBottom: listBottomPad, gap: 12 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            {categoryBanners.length > 0 ? (
              <BannerPlacementStrip
                banners={categoryBanners}
                variant="wide"
                colors={colors}
                navigation={navigation}
                screenWidth={width}
                style={{ marginBottom: 12 }}
              />
            ) : null}
            <View style={{ paddingHorizontal: 16 }}>
              <ShopSearchBar
                colors={colors}
                onSubmit={(query) =>
                  navigateToProductList(navigation, { title: "Search results", initialSearch: query })
                }
              />
              <TouchableOpacity
                onPress={() => navigateToBrands(navigation)}
                style={{ marginTop: 10, alignSelf: "flex-start" }}
              >
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>
                  {CATALOG_CROSS_LINKS.browseBrands}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
        }
        ListEmptyComponent={
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 24, paddingHorizontal: 16 }}>
            {loadError ? "Something went wrong while loading." : "No categories yet."}
          </Text>
        }
        renderItem={({ item }) => (
          <CategoryTile
            category={item}
            colors={colors}
            width={tileWidth}
            onPress={() =>
              navigateToProductList(navigation, {
                categoryId: item.id,
                categorySlug: item.slug ?? null,
                title: item.name,
              })
            }
          />
        )}
      />
    </SafeAreaView>
  );
}
