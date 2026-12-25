import React from "react";
import { ActivityIndicator, Image, Platform, RefreshControl, ScrollView, TouchableOpacity, View, StyleSheet, useWindowDimensions } from "react-native";
import { Text } from "../components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { publicHttp } from "../api/http";
import { CATALOG_PAGE_SIZE, fetchCatalogPage, readCatalogSnapshot } from "../api/catalog";
import { useAppTheme } from "../hooks/useAppTheme";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { useWishlistStore } from "../stores/wishlistStore";
import { useRecentlyViewedStore } from "../stores/recentlyViewedStore";
import CurrencyPickerModal from "../components/CurrencyPickerModal";
import ProductCard from "../components/shop/ProductCard";
import CategoryTile from "../components/shop/CategoryTile";
import BrandTile from "../components/shop/BrandTile";
import HomeHeroBanner from "../components/shop/HomeHeroBanner";
import BannerPlacementStrip from "../components/shop/BannerPlacementStrip";
import { useBanners } from "../hooks/useBanners";
import { BANNER_PLACEMENTS } from "../constants/bannerPlacements";
import ShopSearchBar from "../components/shop/ShopSearchBar";
import ThemeToggleButton from "../components/shop/ThemeToggleButton";
import WishlistHeaderButton from "../components/shop/WishlistHeaderButton";
import { navigateToProductList } from "../navigation/navigateProductList";
import { getRootNavigation, navigateToBrands, navigateToTab } from "../navigation/getRootNavigation";
import { asList } from "../utils/apiList";
import { API_BASE_URL } from "../constants/config";
import { productGridCardWidth } from "../theme/ui";
import logoMark from "../../assets/icon.png";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { CATALOG_LIST, HOME_SECTIONS, SHOP_QUICK_LINKS } from "@shared/storefrontLabels.js";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";

function wishlistItemAsProduct(item) {
  return {
    ...item,
    primary_image: item.primary_image || item.cover_image_url || item.image_url || null,
    stock_quantity: item.stock_quantity,
  };
}

function ProductGrid({ products, navigation, cardWidth, browseOnly }) {
  if (!products.length) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 14, paddingHorizontal: 16 }}>
      {products.map((p) => (
        <ProductCard
          key={p.id}
          product={p}
          width={cardWidth}
          browseOnly={browseOnly}
          onPress={() => navigateToProductDetail(navigation, p)}
        />
      ))}
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const { colors, brand } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = productGridCardWidth(screenWidth);

  const { banners } = useBanners(BANNER_PLACEMENTS.HOME_HERO);
  const { banners: footerBanners } = useBanners(BANNER_PLACEMENTS.FOOTER);
  const [categories, setCategories] = React.useState([]);
  const [brands, setBrands] = React.useState([]);
  const [catalog, setCatalog] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  /** False, "offline" or "server". */
  const [loadError, setLoadError] = React.useState(false);
  const [failures, setFailures] = React.useState(0);
  const homeRequest = React.useRef(0);
  const [currencyOpen, setCurrencyOpen] = React.useState(false);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const currentCatalog = catalog?.currencyId === selectedCurrencyId ? catalog : null;
  const featured = currentCatalog?.featured.rows ?? [];
  const newArrivals = currentCatalog?.latest.rows ?? [];
  const showingSaved = currentCatalog?.featured.saved || currentCatalog?.latest.saved;
  const currencyList = useCurrencyStore((s) => s.list);
  const preferredCurrencyId = useCurrencyStore((s) => s.preferredCurrencyId);
  const setSelectedCurrencyId = useCurrencyStore((s) => s.setSelectedCurrencyId);
  const getSelectedCurrency = useCurrencyStore((s) => s.getSelectedCurrency);
  const token = useUserStore((s) => s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const viewed = useRecentlyViewedStore((s) => s.items);
  const recentlyViewed = React.useMemo(() => viewed.filter((p) => Number(p.price) > 0).slice(0, 8), [viewed]);

  const selectedLabel = getSelectedCurrency()?.code ?? getSelectedCurrency()?.name ?? "Currency";

  const savedProducts = React.useMemo(
    () => (token ? wishlistItems.map(wishlistItemAsProduct).slice(0, 8) : []),
    [token, wishlistItems]
  );

  const loadHome = React.useCallback(
    async ({ silent } = {}) => {
      const request = ++homeRequest.current;
      if (!silent) {
        setLoading(true);
        setLoadError(false);
      }
      const options = { timeout: 20_000 };
      const productParams = { page: 1, per_page: CATALOG_PAGE_SIZE, currency_id: selectedCurrencyId ?? undefined };
      const latestParams = { ...productParams, sort: "new" };
      const isCurrent = () => request === homeRequest.current;

      void publicHttp.get("/v1/getCategoriesPublic", options).then((res) => {
        if (isCurrent()) setCategories(asList(res.data.categories));
      }).catch(() => {});
      void publicHttp.get("/v1/getBrandsPublic", { ...options, params: { per_page: 24 } }).then((res) => {
        if (isCurrent()) setBrands(asList(res.data.brands));
      }).catch(() => {});

      const [savedFeatured, savedLatest] = await Promise.all([
        readCatalogSnapshot(productParams),
        readCatalogSnapshot(latestParams),
      ]);
      if (!isCurrent()) return;
      const savedSection = (rows) => ({ rows: rows.slice(0, 12), saved: rows.length > 0 });
      setCatalog((previous) => previous?.currencyId === selectedCurrencyId ? previous : {
        currencyId: selectedCurrencyId,
        featured: savedSection(savedFeatured),
        latest: savedSection(savedLatest),
      });

      const loadSection = async (section, params) => {
        try {
          const { rows } = await fetchCatalogPage(params);
          if (isCurrent()) setCatalog((previous) => ({ ...previous, [section]: { rows: rows.slice(0, 12), saved: false } }));
          return false;
        } catch (error) {
          if (isCurrent()) setCatalog((previous) => ({ ...previous, [section]: savedSection(previous[section].rows) }));
          return error.response ? "server" : "offline";
        }
      };
      const results = await Promise.all([loadSection("featured", productParams), loadSection("latest", latestParams)]);
      if (!isCurrent()) return;
      const failed = results.find(Boolean) ?? false;
      setLoadError(failed);
      if (failed) setFailures((n) => n + 1);
      setLoading(false);
    },
    [selectedCurrencyId]
  );

  React.useEffect(() => {
    void loadHome();
    return () => { homeRequest.current += 1; };
  }, [loadHome]);

  // The connection often comes back by itself: load again without the customer having to tap.
  React.useEffect(() => {
    if (!failures) return undefined;
    const timer = setTimeout(() => void loadHome({ silent: true }), 10_000);
    return () => clearTimeout(timer);
  }, [failures, loadHome]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      await loadHome({ silent: true });
    } finally {
      setRefreshing(false);
    }
  }, [loadHome]);

  const stackNav = getRootNavigation(navigation);
  const scrollBottomPad = useTabScreenPadding(20);

  const runSearch = (query) => {
    navigateToProductList(stackNav, { title: "Search results", initialSearch: query });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <CurrencyPickerModal
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        currencies={currencyList}
        selectedId={selectedCurrencyId}
        preferredId={preferredCurrencyId}
        onSelect={setSelectedCurrencyId}
      />
      <View
        style={{
          paddingHorizontal: 16,
          paddingBottom: 10,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
          <Image source={logoMark} style={{ width: 40, height: 40, borderRadius: 10 }} accessibilityIgnoresInvertColors />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text, letterSpacing: 0.5 }}>
              {(brand?.store_name || "ALLADIN").toUpperCase()}
            </Text>
            <Text style={{ color: colors.muted, marginTop: 2, fontSize: 12 }} numberOfLines={1}>
              {brand?.tagline ?? ""}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <WishlistHeaderButton navigation={navigation} colors={colors} />
          <ThemeToggleButton colors={colors} />
          <TouchableOpacity
            onPress={() => setCurrencyOpen(true)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.border,
              backgroundColor: colors.bgElevated,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>{selectedLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ flexShrink: 0 }}>
        <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
          <ShopSearchBar
            colors={colors}
            onSubmit={runSearch}
            onSelectProduct={(p) => navigateToProductDetail(stackNav, p)}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingVertical: 4,
            paddingBottom: 12,
            gap: 8,
            alignItems: "center",
          }}
          style={{ flexGrow: 0, flexShrink: 0 }}
        >
          {SHOP_QUICK_LINKS.map((link) => (
            <TouchableOpacity
              key={link.path}
              onPress={() => {
                if (link.path === "/products") {
                  stackNav.navigate("Tabs", { screen: "ShopTab" });
                  return;
                }
                if (link.path === "/brands") {
                  navigateToBrands(navigation);
                  return;
                }
                if (link.path === "/products?sort=new") {
                  navigateToProductList(stackNav, { initialSort: "new", title: HOME_SECTIONS.newArrivals });
                }
              }}
              style={{
                paddingHorizontal: 14,
                paddingVertical: Platform.OS === "android" ? 10 : 8,
                borderRadius: 999,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: colors.border,
                backgroundColor: colors.bgElevated,
              }}
            >
              <Text
                style={{
                  color: colors.text,
                  fontWeight: "700",
                  fontSize: 12,
                  lineHeight: Platform.OS === "android" ? 16 : undefined,
                }}
              >
                {link.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {showingSaved || (loadError && !featured.length && !newArrivals.length) ? (
        <View
          style={{
            marginHorizontal: 16,
            marginBottom: 12,
            padding: 14,
            borderRadius: 14,
            backgroundColor: showingSaved || loadError === "offline" ? colors.bgElevated : colors.dangerBg,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.border,
          }}
        >
          <Text accessibilityLiveRegion="polite" style={{ color: colors.text, fontWeight: "700" }}>
            {loadError === "offline" ? CATALOG_LIST.offlineTitle : showingSaved ? "Showing saved products" : CATALOG_LIST.loadErrorTitle}
          </Text>
          <Text style={{ color: colors.muted, marginTop: 6, fontSize: 13, lineHeight: 18 }}>
            {loadError === "offline"
              ? showingSaved ? CATALOG_LIST.offlineSaved : CATALOG_LIST.offlineEmpty
              : showingSaved ? "Open a product to check its current price and availability." : "Products are temporarily unavailable. Please try again."}
            {__DEV__ ? `\n\nAPI: ${API_BASE_URL}` : ""}
          </Text>
          <TouchableOpacity
            onPress={() => void loadHome()}
            style={{
              marginTop: 12,
              alignSelf: "flex-start",
              backgroundColor: colors.accent,
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: colors.btnOnPrimary, fontWeight: "700" }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: scrollBottomPad }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {loading && !featured.length && !newArrivals.length ? (
          <View style={{ paddingVertical: 40, alignItems: "center" }}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : null}

        {!loading && banners.length > 0 ? (
          <HomeHeroBanner banners={banners} colors={colors} navigation={navigation} screenWidth={screenWidth} />
        ) : null}

        {featured.length > 0 ? (
          <View style={{ marginTop: 4 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingHorizontal: 16,
                marginBottom: 10,
              }}
            >
              <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>{HOME_SECTIONS.featured}</Text>
              <TouchableOpacity onPress={() => navigateToProductList(navigation, { title: "All products" })}>
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>{HOME_SECTIONS.viewAll}</Text>
              </TouchableOpacity>
            </View>
            <ProductGrid products={featured} navigation={navigation} cardWidth={cardWidth} browseOnly={currentCatalog?.featured.saved} />
          </View>
        ) : null}

        {newArrivals.length > 0 ? (
          <View style={{ marginTop: 28 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingHorizontal: 16,
                marginBottom: 10,
              }}
            >
              <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>{HOME_SECTIONS.newArrivals}</Text>
              <TouchableOpacity
                onPress={() => navigateToProductList(navigation, { initialSort: "new", title: HOME_SECTIONS.newArrivals })}
              >
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>{HOME_SECTIONS.viewAll}</Text>
              </TouchableOpacity>
            </View>
            <ProductGrid products={newArrivals} navigation={navigation} cardWidth={cardWidth} browseOnly={currentCatalog?.latest.saved} />
          </View>
        ) : null}

        {!loading && savedProducts.length > 0 ? (
          <View style={{ marginTop: 28 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                paddingHorizontal: 16,
                marginBottom: 10,
              }}
            >
              <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>{HOME_SECTIONS.savedItems}</Text>
              <TouchableOpacity onPress={() => stackNav.navigate("Wishlist")}>
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>{HOME_SECTIONS.viewWishlist}</Text>
              </TouchableOpacity>
            </View>
            <ProductGrid products={savedProducts} navigation={navigation} cardWidth={cardWidth} browseOnly={Boolean(loadError)} />
          </View>
        ) : null}

        {!loading && recentlyViewed.length > 0 ? (
          <View style={{ marginTop: 20 }}>
            <View style={{ paddingHorizontal: 16, marginBottom: 10 }}>
              <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>{HOME_SECTIONS.recentlyViewed}</Text>
            </View>
            <ProductGrid products={recentlyViewed} navigation={navigation} cardWidth={cardWidth} browseOnly={Boolean(loadError)} />
          </View>
        ) : null}

        {!loading && !loadError && featured.length === 0 && newArrivals.length === 0 ? (
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 24, paddingHorizontal: 16 }}>
            No products listed yet.
          </Text>
        ) : null}

        {/* Compact category row */}
        {categories.length > 0 ? (
          <View style={{ marginTop: 24, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>
                {HOME_SECTIONS.categories}
              </Text>
              <TouchableOpacity onPress={() => navigateToTab(navigation, "CategoriesTab")}>
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>{HOME_SECTIONS.viewAll}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
              {categories.slice(0, 10).map((cat) => (
                <CategoryTile
                  key={cat.id}
                  category={cat}
                  colors={colors}
                  width={108}
                  onPress={() =>
                    navigateToProductList(navigation, {
                      categoryId: cat.id,
                      categorySlug: cat.slug ?? null,
                      title: cat.name,
                    })
                  }
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Compact brand row */}
        {brands.length > 0 ? (
          <View style={{ marginTop: 20, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>
                {HOME_SECTIONS.brands}
              </Text>
              <TouchableOpacity onPress={() => navigateToBrands(navigation)}>
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>{HOME_SECTIONS.viewAll}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 16 }}>
              {brands.slice(0, 12).map((b) => (
                <BrandTile
                  key={b.id}
                  brand={b}
                  colors={colors}
                  width={108}
                  onPress={() =>
                    navigateToProductList(navigation, {
                      brandId: b.id,
                      brandSlug: b.slug ?? null,
                      title: b.name,
                    })
                  }
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {footerBanners.length > 0 ? (
          <BannerPlacementStrip
            banners={footerBanners}
            variant="compact"
            colors={colors}
            navigation={navigation}
            style={{ marginTop: 24 }}
          />
        ) : null}

      </ScrollView>
    </SafeAreaView>
  );
}
