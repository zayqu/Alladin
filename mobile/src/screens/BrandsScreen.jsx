import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import http from "../api/http";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToProductList } from "../navigation/navigateProductList";
import { navigateToTab } from "../navigation/getRootNavigation";
import { asList } from "../utils/apiList";
import ScreenHeader from "../components/shop/ScreenHeader";
import ShopSearchBar from "../components/shop/ShopSearchBar";
import BrandTile from "../components/shop/BrandTile";
import { CATALOG_CROSS_LINKS } from "@shared/storefrontLabels.js";

export default function BrandsScreen({ navigation }) {
  const [rows, setRows] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loadError, setLoadError] = React.useState(false);
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const tileWidth = Math.floor((width - 32 - 20) / 3);

  const load = React.useCallback(async ({ silent } = {}) => {
    if (!silent) setLoading(true);
    setLoadError(false);
    try {
      const r = await http.get("/v1/getBrandsPublic", { params: { per_page: 100 } });
      setRows(asList(r.data.brands));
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

  if (loading && rows.length === 0 && !loadError) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["top", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <ScreenHeader title="Brands" subtitle="Shop by manufacturer" />
      {loadError && rows.length === 0 ? (
        <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
          <View style={{ padding: 14, borderRadius: 12, backgroundColor: colors.dangerBg }}>
            <Text style={{ color: colors.text, fontWeight: "700" }}>Could not load brands</Text>
            <TouchableOpacity onPress={() => void load()} style={{ marginTop: 10, alignSelf: "flex-start" }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
      <FlatList
        data={rows}
        keyExtractor={(b) => String(b.id)}
        numColumns={3}
        columnWrapperStyle={{ gap: 10, paddingHorizontal: 16 }}
        contentContainerStyle={{ paddingBottom: 24, gap: 10 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
            <ShopSearchBar
              colors={colors}
              onSubmit={(query) =>
                navigateToProductList(navigation, { title: "Search results", initialSearch: query })
              }
            />
            <TouchableOpacity
              onPress={() => navigateToTab(navigation, "CategoriesTab")}
              style={{ marginTop: 10, alignSelf: "flex-start" }}
            >
              <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>
                {CATALOG_CROSS_LINKS.browseCategories}
              </Text>
            </TouchableOpacity>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await load({ silent: true });
              } finally {
                setRefreshing(false);
              }
            }}
            tintColor={colors.accent}
          />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 24 }}>
              <Ionicons name="pricetag-outline" size={48} color={colors.muted} />
              <Text style={{ color: colors.muted, textAlign: "center", marginTop: 12 }}>
                {loadError ? "Something went wrong while loading." : "No brands yet."}
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <BrandTile
            brand={item}
            colors={colors}
            width={tileWidth}
            onPress={() =>
              navigateToProductList(navigation, {
                brandId: item.id,
                brandSlug: item.slug ?? null,
                title: item.name,
              })
            }
          />
        )}
      />
    </SafeAreaView>
  );
}
