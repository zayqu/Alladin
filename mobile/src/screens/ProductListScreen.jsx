import React from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../api/http";
import { useAppTheme } from "../hooks/useAppTheme";
import { useCurrencyStore } from "../stores/currencyStore";
import { asList, paginatorMeta } from "../utils/apiList";
import ProductCard from "../components/shop/ProductCard";
import CatalogueFilterModal from "../components/shop/CatalogueFilterModal";
import ScreenHeader from "../components/shop/ScreenHeader";
import BrandChipRow from "../components/shop/BrandChipRow";
import ShopSearchBar from "../components/shop/ShopSearchBar";
import WishlistHeaderButton from "../components/shop/WishlistHeaderButton";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { panelStyle, productGridCardWidth } from "../theme/ui";
import BannerPlacementStrip from "../components/shop/BannerPlacementStrip";
import { useBanners } from "../hooks/useBanners";
import { BANNER_PLACEMENTS } from "../constants/bannerPlacements";
import { PRODUCT_SORT_OPTIONS, CATALOG_LIST } from "@shared/storefrontLabels.js";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";

const SORT_OPTIONS = PRODUCT_SORT_OPTIONS;

function useDebounced(value, ms) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function ProductListScreen({ route, navigation }) {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = productGridCardWidth(screenWidth, { gap: 12 });
  const { categoryId: routeCategoryId, categorySlug: routeCategorySlug, brandId: routeBrandId, brandSlug: routeBrandSlug, title, initialSort = "", initialSearch = "", tabMode = false } = route.params ?? {};
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const listBottomPad = useTabScreenPadding(tabMode ? 20 : 24, { forTabScreen: tabMode });

  const [activeCategoryId, setActiveCategoryId] = React.useState(routeCategoryId ?? null);
  const [activeCategorySlug, setActiveCategorySlug] = React.useState(routeCategorySlug ?? null);
  const [activeBrandId, setActiveBrandId] = React.useState(routeBrandId ?? null);
  const [activeBrandSlug, setActiveBrandSlug] = React.useState(routeBrandSlug ?? null);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [brands, setBrands] = React.useState([]);

  React.useEffect(() => {
    setActiveCategoryId(routeCategoryId ?? null);
    setActiveCategorySlug(routeCategorySlug ?? null);
    setActiveBrandId(routeBrandId ?? null);
    setActiveBrandSlug(routeBrandSlug ?? null);
  }, [routeCategoryId, routeCategorySlug, routeBrandId, routeBrandSlug]);

  const categoryId = activeCategoryId;
  const categorySlug = activeCategorySlug;
  const brandId = activeBrandId;
  const brandSlug = activeBrandSlug;

  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const debouncedSearch = useDebounced(searchInput, 350);
  const [sort, setSort] = React.useState(initialSort);
  const [sortMenuOpen, setSortMenuOpen] = React.useState(false);
  const [rows, setRows] = React.useState([]);
  const [meta, setMeta] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loadError, setLoadError] = React.useState(false);
  const hasActiveFilters = !!(categoryId || categorySlug || brandId || brandSlug);
  const showBrandChips = !hasActiveFilters && !debouncedSearch.trim();

  const { colors } = useAppTheme();
  const { banners: sidebarBanners } = useBanners(BANNER_PLACEMENTS.SIDEBAR);

  React.useEffect(() => {
    if (!showBrandChips) {
      setBrands([]);
      return;
    }
    http
      .get("/v1/getBrandsPublic", { params: { per_page: 24 } })
      .then((r) => setBrands(asList(r.data.brands)))
      .catch(() => setBrands([]));
  }, [showBrandChips]);

  React.useLayoutEffect(() => {
    if (tabMode) return;
    if (title) navigation.setOptions({ title });
    navigation.setOptions({
      headerRight: () => (
        <View style={{ marginRight: 4 }}>
          <WishlistHeaderButton navigation={navigation} colors={colors} />
        </View>
      ),
    });
  }, [navigation, title, tabMode, colors]);

  React.useEffect(() => {
    const genericTitle = !title || title === "Category" || title === "Brand";
    if (!genericTitle || tabMode) return;
    if (categorySlug) {
      http
        .get("/v1/getCategoriesPublic")
        .then((r) => {
          const match = asList(r.data.categories).find((c) => c.slug === categorySlug);
          if (match?.name) navigation.setOptions({ title: match.name });
        })
        .catch(() => {});
      return;
    }
    if (brandSlug) {
      http
        .get("/v1/getBrandsPublic", { params: { per_page: 100 } })
        .then((r) => {
          const match = asList(r.data.brands).find((b) => b.slug === brandSlug);
          if (match?.name) navigation.setOptions({ title: match.name });
        })
        .catch(() => {});
    }
  }, [navigation, title, categorySlug, brandSlug, tabMode]);

  React.useEffect(() => {
    setSort(initialSort ?? "");
  }, [initialSort]);

  React.useEffect(() => {
    if (initialSearch) setSearchInput(initialSearch);
  }, [initialSearch]);

  const filterKey = React.useMemo(
    () =>
      JSON.stringify({
        categoryId: categoryId ?? null,
        categorySlug: categorySlug ?? null,
        brandId: brandId ?? null,
        brandSlug: brandSlug ?? null,
        debouncedSearch,
        sort,
        selectedCurrencyId,
      }),
    [categoryId, categorySlug, brandId, brandSlug, debouncedSearch, sort, selectedCurrencyId]
  );

  const fetchPage = React.useCallback(
    async (nextPage, append) => {
      const params = {
        page: nextPage,
        per_page: 20,
        currency_id: selectedCurrencyId ?? undefined,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (sort) params.sort = sort;
      if (categoryId != null && categoryId !== "") {
        params.category_id = categoryId;
      } else if (categorySlug) {
        params.category = categorySlug;
      }
      if (brandId != null && brandId !== "") {
        params.brand_id = brandId;
      } else if (brandSlug) {
        params.brand = brandSlug;
      }

      const r = await http.get("/v1/getProductsPublic", { params });
      const raw = r.data.products;
      const list = asList(raw);
      const m = paginatorMeta(raw);
      setMeta(m);
      if (append) {
        setRows((prev) => [...prev, ...list]);
      } else {
        setRows(list);
      }
    },
    [categoryId, categorySlug, brandId, brandSlug, debouncedSearch, sort, selectedCurrencyId]
  );

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      setLoadError(false);
      try {
        await fetchPage(1, false);
      } catch {
        if (!cancelled) {
          setRows([]);
          setMeta(null);
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filterKey, fetchPage]);

  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label ?? "Sort";
  const searchPending = searchInput !== debouncedSearch;

  const onLoadMore = () => {
    if (!meta || loading || loadingMore) return;
    const { current_page: cur, last_page: last } = meta;
    if (cur >= last) return;
    setLoadingMore(true);
    void fetchPage(cur + 1, true).finally(() => setLoadingMore(false));
  };

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    setLoadError(false);
    try {
      await fetchPage(1, false);
    } catch {
      setRows([]);
      setMeta(null);
      setLoadError(true);
    } finally {
      setRefreshing(false);
    }
  }, [fetchPage]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={tabMode ? ["top", "left", "right"] : ["bottom", "left", "right"]}>
      {tabMode ? (
        <ScreenHeader
          title="Shop"
          subtitle="Browse all products"
          rightSlot={<WishlistHeaderButton navigation={navigation} colors={colors} />}
        />
      ) : null}
      <CatalogueFilterModal
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        colors={colors}
        categoryId={categoryId}
        categorySlug={categorySlug}
        brandId={brandId}
        brandSlug={brandSlug}
        onApply={({ categoryId: cId, categorySlug: cSlug, brandId: bId, brandSlug: bSlug }) => {
          setActiveCategoryId(cId);
          setActiveCategorySlug(cSlug);
          setActiveBrandId(bId);
          setActiveBrandSlug(bSlug);
        }}
      />
      {sidebarBanners.length > 0 ? (
        <BannerPlacementStrip
          banners={sidebarBanners}
          variant="wide"
          colors={colors}
          navigation={navigation}
          screenWidth={screenWidth}
          style={{ marginBottom: 8 }}
        />
      ) : null}

      <View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, gap: 10 }}>
        <ShopSearchBar
          colors={colors}
          value={searchInput}
          onChangeText={setSearchInput}
          onSubmit={(q) => setSearchInput(q)}
          onSelectProduct={(p) => navigateToProductDetail(navigation, p)}
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <TouchableOpacity
            onPress={() => setFilterOpen(true)}
            style={panelStyle(colors, { paddingHorizontal: 14, paddingVertical: 9, borderColor: hasActiveFilters ? colors.accent : colors.border })}
          >
            <Text style={{ color: hasActiveFilters ? colors.accent : colors.text, fontWeight: "700", fontSize: 13 }}>
              Filters{hasActiveFilters ? " •" : ""}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSortMenuOpen((o) => !o)}
            style={panelStyle(colors, { paddingHorizontal: 14, paddingVertical: 9 })}
          >
            <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 13 }}>{sortLabel}</Text>
          </TouchableOpacity>
          {meta && !searchPending ? (
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {meta.total} product{meta.total !== 1 ? "s" : ""}
            </Text>
          ) : null}
          {searchPending ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={{ color: colors.muted, fontSize: 12 }}>Searching…</Text>
            </View>
          ) : null}
        </View>
        {sortMenuOpen ? (
          <View style={panelStyle(colors, { overflow: "hidden" })}>
            {SORT_OPTIONS.map((o, idx) => (
              <TouchableOpacity
                key={o.value || "default"}
                onPress={() => {
                  setSort(o.value);
                  setSortMenuOpen(false);
                }}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderBottomWidth: idx < SORT_OPTIONS.length - 1 ? 1 : 0,
                  borderBottomColor: colors.border,
                  backgroundColor: sort === o.value ? colors.bgMuted ?? colors.surface : "transparent",
                }}
              >
                <Text style={{ color: colors.text, fontWeight: sort === o.value ? "700" : "500" }}>{o.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
        {showBrandChips && brands.length > 0 ? (
          <BrandChipRow
            brands={brands}
            colors={colors}
            activeBrandId={brandId}
            activeBrandSlug={brandSlug}
            onSelectAll={() => {
              setActiveBrandId(null);
              setActiveBrandSlug(null);
            }}
            onSelectBrand={(b) => {
              setActiveBrandId(b.id);
              setActiveBrandSlug(b.slug ?? null);
            }}
          />
        ) : null}
      </View>

      {loadError ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
          <View style={panelStyle(colors, { padding: 14, backgroundColor: colors.dangerBg })}>
            <Text style={{ color: colors.text, fontWeight: "700" }}>{CATALOG_LIST.loadErrorTitle}</Text>
            <TouchableOpacity onPress={() => void onRefresh()} style={{ marginTop: 10, alignSelf: "flex-start" }}>
              <Text style={{ color: colors.accent, fontWeight: "700" }}>{CATALOG_LIST.retry}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {loading && rows.length === 0 && !refreshing ? (
        <View style={{ flex: 1, justifyContent: "center" }}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
          contentContainerStyle={{ paddingBottom: listBottomPad, gap: 12 }}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={9}
          removeClippedSubviews={Platform.OS === "android"}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListHeaderComponent={
            loading && rows.length > 0 && !refreshing ? (
              <View style={{ paddingVertical: 10, alignItems: "center", width: "100%" }}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : null
          }
          onEndReachedThreshold={0.35}
          onEndReached={onLoadMore}
          ListEmptyComponent={
            <View style={[panelStyle(colors), { marginTop: 32, padding: 20, alignItems: "center" }]}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                {loadError ? CATALOG_LIST.loadErrorTitle : CATALOG_LIST.emptyTitle}
              </Text>
              <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8, fontSize: 13 }}>
                {loadError ? CATALOG_LIST.loadErrorBody : CATALOG_LIST.emptyBody}
              </Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={{ paddingVertical: 20 }}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              width={cardWidth}
              onPress={() => navigateToProductDetail(navigation, item)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
