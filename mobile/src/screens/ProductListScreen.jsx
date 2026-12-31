import React from "react";
import { ActivityIndicator, FlatList, Platform, RefreshControl, ScrollView, TouchableOpacity, View, useWindowDimensions } from "react-native";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import { Ionicons } from "@expo/vector-icons";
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
import WishlistHeaderButton from "../components/shop/WishlistHeaderButton";
import CantFind from "../components/shop/CantFind";
import Chip from "../components/shop/Chip";
import ShopSearchBar from "../components/shop/ShopSearchBar";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { RADIUS, panelStyle, productGridCardWidth } from "../theme/ui";
import BannerPlacementStrip from "../components/shop/BannerPlacementStrip";
import { useBanners } from "../hooks/useBanners";
import { BANNER_PLACEMENTS } from "../constants/bannerPlacements";
import { cleanPriceRange, priceRangeIn } from "@shared/productPriceMath.js";
import { PRODUCT_SORT_OPTIONS, CATALOG_LIST } from "@shared/storefrontLabels.js";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import { connectionProblem } from "@shared/connection.js";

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

  const [category, setCategory] = React.useState(null);
  const [brand, setBrand] = React.useState(null);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [color, setColor] = React.useState("");
  const [minPrice, setMinPrice] = React.useState("");
  const [maxPrice, setMaxPrice] = React.useState("");
  // The currency the limits were typed in: it stays the same when the customer looks in another currency.
  const [priceCurrency, setPriceCurrency] = React.useState("");
  const [colorOptions, setColorOptions] = React.useState([]);

  React.useEffect(() => {
    const named = title === "Category" || title === "Brand" ? undefined : title;
    setCategory(routeCategoryId || routeCategorySlug ? { id: routeCategoryId, slug: routeCategorySlug, name: named } : null);
    setBrand(routeBrandId || routeBrandSlug ? { id: routeBrandId, slug: routeBrandSlug, name: named } : null);
  }, [routeCategoryId, routeCategorySlug, routeBrandId, routeBrandSlug, title]);

  const [searchInput, setSearchInput] = React.useState(initialSearch);
  const debouncedSearch = useDebounced(searchInput, 350);
  const [sort, setSort] = React.useState(initialSort);
  const [list, setList] = React.useState(null);
  const firstPageRequest = React.useRef(0);
  const pendingPage = React.useRef(null);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [loadError, setLoadError] = React.useState(false);
  const [pageError, setPageError] = React.useState(false);
  const { colors } = useAppTheme();
  const currencies = useCurrencyStore((s) => s.list);
  const currency = useCurrencyStore((s) => s.getSelectedCurrency)();
  const currencyCode = currency?.code;
  const { banners: sidebarBanners } = useBanners(BANNER_PLACEMENTS.SIDEBAR);

  const heading = category?.name || brand?.name || (category || brand ? "" : title) || "Products";

  // Opened from a link, only the short name of the category or brand is known.
  React.useEffect(() => {
    if (category?.slug && !category.name) {
      publicHttp.get("/v1/getCategoriesPublic")
        .then((res) => setCategory((c) => asList(res.data.categories).find((x) => x.slug === c?.slug) ?? c))
        .catch(() => {});
    }
    if (brand?.slug && !brand.name) {
      publicHttp.get("/v1/getBrandsPublic", { params: { per_page: 100 } })
        .then((res) => setBrand((b) => asList(res.data.brands).find((x) => x.slug === b?.slug) ?? b))
        .catch(() => {});
    }
  }, [category, brand]);

  React.useLayoutEffect(() => {
    if (tabMode) return;
    navigation.setOptions({
      title: "",
      headerRight: () => (
        <View style={{ marginRight: 4 }}>
          <WishlistHeaderButton navigation={navigation} colors={colors} />
        </View>
      ),
    });
  }, [navigation, tabMode, colors]);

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
    color: color || undefined,
    min_price: minPrice || undefined,
    max_price: maxPrice || undefined,
    price_currency: (minPrice || maxPrice) && priceCurrency ? priceCurrency : undefined,
    ...(category?.id ? { category_id: category.id } : { category: category?.slug || undefined }),
    ...(brand?.id ? { brand_id: brand.id } : { brand: brand?.slug || undefined }),
  }), [category?.id, category?.slug, brand?.id, brand?.slug, color, minPrice, maxPrice, priceCurrency, debouncedSearch, sort, selectedCurrencyId]);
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
    if (!pull) setLoadError(false);

    const savedRows = await readCatalogSnapshot(firstPage);
    if (!isCurrent()) return;
    if (savedRows.length) {
      setList((previous) => previous?.key === filterKey ? previous : {
        key: filterKey, rows: savedRows, meta: null, saved: true,
      });
    }

    try {
      const result = await fetchCatalogPage(firstPage);
      if (isCurrent()) {
        setList({ key: filterKey, rows: result.rows, meta: result.meta, saved: false });
        setColorOptions(result.colors);
        setLoadError(false);
      }
    } catch (error) {
      if (isCurrent()) {
        setList((previous) => previous?.key === filterKey ? { ...previous, saved: true } : previous);
        setLoadError(connectionProblem(error));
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

  const money = (value) => Number(value).toLocaleString("en-US");
  const shownPrice = priceRangeIn({ min: minPrice, max: maxPrice, code: priceCurrency }, currency, currencies);
  const priceLabel = shownPrice.min && shownPrice.max ? `${money(shownPrice.min)} to ${money(shownPrice.max)}` : shownPrice.min ? `From ${money(shownPrice.min)}` : `Up to ${money(shownPrice.max)}`;
  const chosen = [
    category?.name && !routeCategoryId && !routeCategorySlug ? [category.name, () => setCategory(null)] : null,
    brand?.name && !routeBrandId && !routeBrandSlug ? [brand.name, () => setBrand(null)] : null,
    color ? [color, () => setColor("")] : null,
    minPrice || maxPrice ? [`${priceLabel} ${shownPrice.code || (currencyCode ?? "")}`.trim(), () => { setMinPrice(""); setMaxPrice(""); }] : null,
    sort ? [PRODUCT_SORT_OPTIONS.find((o) => o.value === sort)?.label ?? "Sorted", () => setSort("")] : null,
  ].filter(Boolean);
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={tabMode ? ["left", "right"] : ["bottom", "left", "right"]}>
      <ScreenHeader title={heading} />
      <CatalogueFilterModal
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        colors={colors}
        values={{ sort, color, minPrice: shownPrice.min, maxPrice: shownPrice.max, category, brand }}
        colorOptions={colorOptions}
        currencyCode={shownPrice.code || currencyCode}
        onApply={(next) => {
          setSort(next.sort);
          setColor(next.color);
          if (next.minPrice !== shownPrice.min || next.maxPrice !== shownPrice.max) {
            const range = cleanPriceRange(next.minPrice, next.maxPrice);
            setMinPrice(range.min);
            setMaxPrice(range.max);
            setPriceCurrency(shownPrice.code || currencyCode || "");
          }
          setCategory(next.category);
          setBrand(next.brand);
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
        {/* The tab has the search of the top bar. */}
        {tabMode ? null : (
          <ShopSearchBar
            colors={colors}
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmit={(q) => setSearchInput(q)}
            onSelectProduct={(p) => navigateToProductDetail(navigation, p)}
          />
        )}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: colors.muted, fontSize: 15 }}>
            {searchPending ? "Searching…" : meta ? `${meta.total} product${meta.total !== 1 ? "s" : ""}` : ""}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setFilterOpen(true)}
            style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 16, borderRadius: RADIUS.sm, backgroundColor: colors.accentSoft }}
          >
            <Ionicons name="options-outline" size={18} color={colors.text} />
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 15 }}>Sort and filter</Text>
          </TouchableOpacity>
        </View>
        {chosen.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {chosen.map(([label, clear]) => (
              <Chip key={label} active label={label} onPress={clear}>
                <Ionicons name="close" size={16} color={colors.text} accessibilityLabel="Remove" />
              </Chip>
            ))}
          </ScrollView>
        ) : null}
      </View>

      {loadError ? (
        <ConnectionNotice compact={rows.length > 0} reason={loadError} busy={refreshing} onRetry={() => onRefresh()} style={{ marginHorizontal: 16, marginBottom: 12 }} />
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
            ) : meta && meta.current_page >= meta.last_page ? <CantFind /> : null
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
