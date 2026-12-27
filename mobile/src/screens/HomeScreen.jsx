import React from "react";
import { ActivityIndicator, RefreshControl, ScrollView, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../components/Text";
import { publicHttp } from "../api/http";
import { CATALOG_PAGE_SIZE, fetchCatalogPage, readCatalogSnapshot } from "../api/catalog";
import { useAppTheme } from "../hooks/useAppTheme";
import { useBanners } from "../hooks/useBanners";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import { useCurrencyStore } from "../stores/currencyStore";
import { useRecentlyViewedStore } from "../stores/recentlyViewedStore";
import CurrencyPickerModal from "../components/CurrencyPickerModal";
import BannerPlacementStrip from "../components/shop/BannerPlacementStrip";
import CantFind from "../components/shop/CantFind";
import Chip from "../components/shop/Chip";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import HomeHeroBanner from "../components/shop/HomeHeroBanner";
import ProductCard from "../components/shop/ProductCard";
import ScreenHeader from "../components/shop/ScreenHeader";
import ShopSearchBar from "../components/shop/ShopSearchBar";
import NoticeBell from "../components/shop/NoticeBell";
import WishlistHeaderButton from "../components/shop/WishlistHeaderButton";
import { BANNER_PLACEMENTS } from "../constants/bannerPlacements";
import { getRootNavigation } from "../navigation/getRootNavigation";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { navigateToProductList } from "../navigation/navigateProductList";
import { productGridCardWidth, sectionTitleStyle } from "../theme/ui";
import { asList } from "../utils/apiList";
import { COUNTRY_CODES } from "@shared/countryCodes.js";
import { HOME_SECTIONS } from "@shared/storefrontLabels.js";

const ROWS = 6;
const TIMEOUT = 20_000;

function ProductRow({ title, products, navigation, cardWidth, browseOnly, onSeeAll }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ marginTop: 24, paddingHorizontal: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <Text accessibilityRole="header" style={[sectionTitleStyle(colors), { fontSize: 20, flex: 1 }]}>{title}</Text>
        {onSeeAll ? (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`See all ${title}`} onPress={onSeeAll} style={{ paddingVertical: 8, paddingLeft: 16 }}>
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 16 }}>See all</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 16 }}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} width={cardWidth} browseOnly={browseOnly} onPress={() => navigateToProductDetail(navigation, p)} />
        ))}
      </View>
    </View>
  );
}

/** Shop page: banner, then one row of products per main category. */
export default function HomeScreen({ navigation }) {
  const { colors } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = productGridCardWidth(screenWidth);
  const scrollBottomPad = useTabScreenPadding(20);
  const stackNav = getRootNavigation(navigation);

  const { banners } = useBanners(BANNER_PLACEMENTS.HOME_HERO);
  const { banners: footerBanners } = useBanners(BANNER_PLACEMENTS.FOOTER);
  const currencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const currencyList = useCurrencyStore((s) => s.list);
  const preferredCurrencyId = useCurrencyStore((s) => s.preferredCurrencyId);
  const setSelectedCurrencyId = useCurrencyStore((s) => s.setSelectedCurrencyId);
  const getSelectedCurrency = useCurrencyStore((s) => s.getSelectedCurrency);
  const countryCode = useCurrencyStore((s) => s.country);
  const viewed = useRecentlyViewedStore((s) => s.items);
  const recentlyViewed = React.useMemo(() => viewed.filter((p) => Number(p.price) > 0).slice(0, 4), [viewed]);

  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  /** False, "offline" or "server". */
  const [loadError, setLoadError] = React.useState(false);
  const [failures, setFailures] = React.useState(0);
  const [currencyOpen, setCurrencyOpen] = React.useState(false);
  const request = React.useRef(0);

  const current = data?.currencyId === currencyId ? data : null;
  const rows = current?.rows ?? [];
  const categories = current?.categories ?? [];
  const showingSaved = Boolean(current?.saved);

  const load = React.useCallback(async () => {
    const id = ++request.current;
    const isCurrent = () => id === request.current;
    const firstPage = { page: 1, per_page: CATALOG_PAGE_SIZE, currency_id: currencyId ?? undefined };

    // Products kept from last time, so there is something to look at straight away and without internet.
    const saved = await readCatalogSnapshot(firstPage);
    if (!isCurrent()) return;
    if (saved.length) {
      setData((previous) => previous?.currencyId === currencyId ? previous : {
        currencyId, saved: true, categories: [], rows: [{ title: HOME_SECTIONS.featured, products: saved.slice(0, 8) }],
      });
    }

    try {
      const [first, response] = await Promise.all([
        fetchCatalogPage(firstPage),
        publicHttp.get("/v1/getCategoriesPublic", { timeout: TIMEOUT, params: { per_page: 100 } }),
      ]);
      const all = asList(response.data.categories);
      const main = all.filter((c) => !all.some((parent) => parent.id === c.parent_id))
        .sort((a, b) => a.sort_order - b.sort_order || b.product_count - a.product_count);
      const loaded = main.length > 1
        ? await Promise.all(main.slice(0, ROWS).map(async (category) => ({
            title: category.name,
            category,
            products: (await fetchCatalogPage({ page: 1, per_page: 4, category_id: category.id, currency_id: currencyId ?? undefined })).rows,
          })))
        : [{ title: main[0]?.name ?? HOME_SECTIONS.featured, category: main[0], products: first.rows.slice(0, 8) }];
      if (!isCurrent()) return;
      setData({ currencyId, saved: false, categories: main, rows: loaded.filter((row) => row.products.length > 0) });
      setLoadError(false);
    } catch (error) {
      if (!isCurrent()) return;
      setData((previous) => previous?.currencyId === currencyId ? { ...previous, saved: true } : previous);
      setLoadError(error.response ? "server" : "offline");
      setFailures((n) => n + 1);
    } finally {
      if (isCurrent()) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [currencyId]);

  React.useEffect(() => {
    setLoading(true);
    void load();
    return () => { request.current += 1; };
  }, [load]);

  // The connection often comes back by itself: load again without the customer having to tap.
  React.useEffect(() => {
    if (!failures) return undefined;
    const timer = setTimeout(() => void load(), 10_000);
    return () => clearTimeout(timer);
  }, [failures, load]);

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  const openCategory = (category) => navigateToProductList(navigation, { categoryId: category?.id, categorySlug: category?.slug ?? null, title: category?.name });

  const currency = getSelectedCurrency()?.code;
  const country = COUNTRY_CODES.find((c) => c.id === countryCode)?.name;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right"]}>
      <CurrencyPickerModal
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        currencies={currencyList}
        selectedId={currencyId}
        preferredId={preferredCurrencyId}
        onSelect={setSelectedCurrencyId}
      />
      <ScreenHeader title="Shop" rightSlot={(
        <View style={{ flexDirection: "row" }}>
          <NoticeBell navigation={navigation} colors={colors} />
          <WishlistHeaderButton navigation={navigation} colors={colors} />
        </View>
      )} />
      <View style={{ paddingHorizontal: 16, zIndex: 20 }}>
        <ShopSearchBar
          colors={colors}
          onSubmit={(query) => navigateToProductList(stackNav, { title: "Search results", initialSearch: query })}
          onSelectProduct={(p) => navigateToProductDetail(stackNav, p)}
        />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: scrollBottomPad }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
      >
        {currency ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Prices in ${currency}. Change currency`}
            onPress={() => setCurrencyOpen(true)}
            style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 18, paddingVertical: 14 }}
          >
            <Ionicons name="location-outline" size={20} color={colors.text} />
            <Text style={{ flex: 1, color: colors.text, fontSize: 16 }} numberOfLines={1}>{country ? `${country} · prices in ${currency}` : `Prices in ${currency}`}</Text>
            <Text style={{ color: colors.text, fontSize: 16 }}>Change</Text>
          </TouchableOpacity>
        ) : null}

        {banners.length > 0 ? <HomeHeroBanner banners={banners} colors={colors} navigation={navigation} screenWidth={screenWidth} /> : null}

        {categories.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, gap: 8 }}>
            <Chip label="All" active onPress={() => navigateToProductList(navigation)} />
            {categories.map((c) => <Chip key={c.id} label={c.name} onPress={() => openCategory(c)} />)}
          </ScrollView>
        ) : null}

        {loadError ? (
          <ConnectionNotice compact={rows.length > 0} reason={loadError} busy={refreshing} onRetry={onRefresh} style={{ marginHorizontal: 16, marginTop: 16 }} />
        ) : null}

        {loading && rows.length === 0 ? <ActivityIndicator color={colors.accent} style={{ paddingVertical: 48 }} /> : null}

        {rows.map((row) => (
          <ProductRow
            key={row.category?.id ?? row.title}
            title={row.title}
            products={row.products}
            navigation={navigation}
            cardWidth={cardWidth}
            browseOnly={showingSaved}
            onSeeAll={() => openCategory(row.category)}
          />
        ))}

        {!loading && !loadError && rows.length === 0 ? (
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 32, paddingHorizontal: 16 }}>No products listed yet.</Text>
        ) : null}

        {!loading && recentlyViewed.length > 0 ? (
          <ProductRow title={HOME_SECTIONS.recentlyViewed} products={recentlyViewed} navigation={navigation} cardWidth={cardWidth} browseOnly={showingSaved} />
        ) : null}

        <CantFind />

        {footerBanners.length > 0 ? (
          <BannerPlacementStrip banners={footerBanners} variant="compact" colors={colors} navigation={navigation} style={{ marginTop: 24 }} />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
