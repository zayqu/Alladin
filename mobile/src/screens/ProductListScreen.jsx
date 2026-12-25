import React from "react";
import { ActivityIndicator, FlatList, Platform, RefreshControl, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { publicHttp } from "../api/http";
import { CATALOG_PAGE_SIZE, fetchCatalogPage, readCatalogSnapshot } from "../api/catalog";
import { useAppTheme } from "../hooks/useAppTheme";
import { useCurrencyStore } from "../stores/currencyStore";
import { asList } from "../utils/apiList";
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
  const [list, setList] = React.useState(null);
  const firstPageRequest = React.useRef(0);
  const pendingPage = React.useRef(null);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loadError, setLoadError] = React.useState(false);
  const [pageError, setPageError] = React.useState(false);
  const hasActiveFilters = !!(categoryId || categorySlug || brandId || brandSlug);
  const showBrandChips = !hasActiveFilters && !debouncedSearch.trim();

  const { colors } = useAppTheme();
  const { banners: sidebarBanners } = useBanners(BANNER_PLACEMENTS.SIDEBAR);

  React.useEffect(() => {
    if (!showBrandChips) {
      setBrands([]);
      return;
    }
    publicHttp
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
      publicHttp
        .get("/v1/getCategoriesPublic")
        .then((r) => {
          const match = asList(r.data.categories).find((c) => c.slug === categorySlug);
          if (match?.name) navigation.setOptions({ title: match.name });
        })
        .catch(() => {});
      return;
    }
    if (brandSlug) {
      publicHttp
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

  const params = React.useMemo(() => ({
    per_page: CATALOG_PAGE_SIZE,
    currency_id: selectedCurrencyId ?? undefined,
    search: debouncedSearch.trim() || undefined,
    sort: sort || undefined,
    ...(categoryId != null && categoryId !== "" ? { category_id: categoryId } : { category: categorySlug || undefined }),
    ...(brandId != null && brandId !== "" ? { brand_id: brandId } : { brand: brandSlug || undefined }),
  }), [categoryId, categorySlug, brandId, brandSlug, debouncedSearch, sort, selectedCurrencyId]);
  const filterKey = JSON.stringify(params);
  const currentList = list?.key === filterKey ? list : null;
  const rows = currentList?.rows ?? [];
  const meta = currentList?.meta;
  const showingSaved = rows.length > 0 && (currentList.saved || loadError);

  const loadFirstPage = React.useCallback(async (pull = false) => {
    const request = ++firstPageRequest.current;
    const isCurrent = () => request === firstPageRequest.current;
    const firstPage = { ...params, page: 1 };
    pendingPage.current = null;
    setRefreshing(pull);
    setLoading(!pull);
    setLoadingMore(false);
    setPageError(false);
    setLoadError(false);

    const savedRows = await readCatalogSnapshot(firstPage);
    if (!isCurrent()) return;
    if (savedRows.length) {
      setList((previous) => previous?.key === filterKey ? previous : {
        key: filterKey, rows: savedRows, meta: null, saved: true,
      });
    }

    try {
      const result = await fetchCatalogPage(firstPage);
      if (isCurrent()) setList({ key: filterKey, ...result, saved: false });
    } catch (error) {
      if (isCurrent()) {
        setList((previous) => previous?.key === filterKey ? { ...previous, saved: true } : previous);
        setLoadError(error.response ? "server" : "offline");
      }
    } finally {
      if (isCurrent()) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [filterKey, params]);

  React.useEffect(() => {
    void loadFirstPage();
    return () => { firstPageRequest.current += 1; };
  }, [loadFirstPage]);

  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label ?? "Sort";
  const searchPending = searchInput !== debouncedSearch;
  const onRefresh = () => loadFirstPage(true);

  const loadMore = async (retry = false) => {
    if (!meta || loading || refreshing || loadError || pendingPage.current !== null || (pageError && !retry)) return;
    const { current_page: currentPage, last_page: lastPage } = meta;
    if (currentPage >= lastPage) return;

    const request = firstPageRequest.current;
    pendingPage.current = request;
    setPageError(false);
    setLoadingMore(true);
    try {
      const result = await fetchCatalogPage({ ...params, page: currentPage + 1 });
      if (request === firstPageRequest.current) {
        setList((previous) => {
          const existingIds = new Set(previous.rows.map((row) => String(row.id)));
          return { ...previous, meta: result.meta, rows: [...previous.rows, ...result.rows.filter((row) => !existingIds.has(String(row.id)))] };
        });
      }
    } catch {
      if (request === firstPageRequest.current) setPageError(true);
    } finally {
      if (request === firstPageRequest.current) {
        pendingPage.current = null;
        setLoadingMore(false);
      }
    }
  };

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
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>{sortLabel}</Text>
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

      {showingSaved || loadError ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
          <View style={panelStyle(colors, { padding: 14, backgroundColor: showingSaved || loadError === "offline" ? colors.bgElevated : colors.dangerBg })}>
            <Text accessibilityLiveRegion="polite" style={{ color: colors.text, fontWeight: "700" }}>
              {loadError === "offline" ? CATALOG_LIST.offlineTitle : showingSaved ? "Showing saved products" : CATALOG_LIST.loadErrorTitle}
            </Text>
            <Text style={{ color: colors.muted, marginTop: 6 }}>
              {loadError === "offline"
                ? showingSaved ? CATALOG_LIST.offlineSaved : CATALOG_LIST.offlineEmpty
                : showingSaved ? "Open a product to check its current price and availability." : "Products are temporarily unavailable. Please try again."}
            </Text>
            <TouchableOpacity onPress={() => void onRefresh()} style={{ marginTop: 10, alignSelf: "flex-start" }}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>{CATALOG_LIST.retry}</Text>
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
          onEndReached={() => void loadMore()}
          ListEmptyComponent={!loadError && !refreshing && currentList ? (
            <View style={[panelStyle(colors), { marginTop: 32, padding: 20, alignItems: "center" }]}>
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                {CATALOG_LIST.emptyTitle}
              </Text>
              <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8, fontSize: 13 }}>
                {CATALOG_LIST.emptyBody}
              </Text>
            </View>
          ) : null}
          ListFooterComponent={
            loadingMore ? (
              <View style={{ paddingVertical: 20 }}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : pageError ? (
              <TouchableOpacity onPress={() => void loadMore(true)} style={{ alignSelf: "center", padding: 12 }}>
                <Text style={{ color: colors.text, fontWeight: "600" }}>Retry loading more products</Text>
              </TouchableOpacity>
            ) : null
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              width={cardWidth}
              browseOnly={showingSaved}
              onPress={() => navigateToProductDetail(navigation, item)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}
