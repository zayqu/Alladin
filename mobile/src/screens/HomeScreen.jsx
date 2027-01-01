import React from "react";
import { ActivityIndicator, RefreshControl, ScrollView, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Text } from "../components/Text";
import { publicHttp } from "../api/http";
import { CATALOG_PAGE_SIZE, fetchCatalogPage, readCatalogSnapshot } from "../api/catalog";
import { useAppTheme } from "../hooks/useAppTheme";
import { useBanners } from "../hooks/useBanners";
import { useTabScreenPadding } from "../hooks/useTabScreenPadding";
import { useCurrencyStore } from "../stores/currencyStore";
import { useRecentlyViewedStore } from "../stores/recentlyViewedStore";
import BannerPlacementStrip from "../components/shop/BannerPlacementStrip";
import CantFind from "../components/shop/CantFind";
import Chip from "../components/shop/Chip";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import HomeHeroBanner from "../components/shop/HomeHeroBanner";
import ProductCard from "../components/shop/ProductCard";
import ScreenHeader from "../components/shop/ScreenHeader";
import { BANNER_PLACEMENTS } from "../constants/bannerPlacements";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { navigateToProductList } from "../navigation/navigateProductList";
import { panelStyle, productGridCardWidth, sectionTitleStyle, tintButtonStyle } from "../theme/ui";
import { asList } from "../utils/apiList";
import { CATALOG_LIST, HOME_SECTIONS } from "@shared/storefrontLabels.js";
import { connectionProblem, retryDelay, wrongAnswer } from "@shared/connection.js";
import { categoryRows, mainCategories } from "../utils/homeRows";

const ROWS = 6;
const TIMEOUT = 20_000;

/** What came of it, without stopping the others. */
const settled = (promise) => promise.then((value) => ({ value }), (error) => ({ error }));
const featured = (products, category) => ({ title: category?.name ?? HOME_SECTIONS.featured, category, products: products.slice(0, 8) });

function ProductRow({ title, products, navigation, cardWidth, browseOnly, onSeeAll, onRetry }) {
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
      {onRetry ? (
        <View style={panelStyle(colors, { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 14 })}>
          <Text style={{ color: colors.muted, flex: 1, fontSize: 15 }}>{CATALOG_LIST.loadErrorTitle}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${CATALOG_LIST.retry} ${title}`} onPress={onRetry} style={tintButtonStyle(colors, { paddingVertical: 0, paddingHorizontal: 14, height: 44 })}>
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 14 }}>{CATALOG_LIST.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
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

  const { banners } = useBanners(BANNER_PLACEMENTS.HOME_HERO);
  const { banners: footerBanners } = useBanners(BANNER_PLACEMENTS.FOOTER);
  const currencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const viewed = useRecentlyViewedStore((s) => s.items);
  const recentlyViewed = React.useMemo(() => viewed.filter((p) => Number(p.price) > 0).slice(0, 4), [viewed]);

  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  /** False, "offline" or "server". */
  const [loadError, setLoadError] = React.useState(false);
  const [retryIn, setRetryIn] = React.useState(null);
  const failures = React.useRef(0);
  /** Stops what is still on its way when the page asks again. */
  const request = React.useRef(null);

  const current = data?.currencyId === currencyId ? data : null;
  const rows = current?.rows ?? [];
  const categories = current?.categories ?? [];
  const showingSaved = Boolean(current?.saved);

  const load = React.useCallback(async () => {
    request.current?.abort();
    const { signal } = request.current = new AbortController();
    const money = { currency_id: currencyId ?? undefined };
    const firstPage = { page: 1, per_page: CATALOG_PAGE_SIZE, ...money };
    setRetryIn(null);

    // Products kept from last time, so there is something to look at straight away and without internet.
    const saved = await readCatalogSnapshot(firstPage);
    if (signal.aborted) return;
    if (saved.length) {
      setData((previous) => previous?.currencyId === currencyId ? previous : { currencyId, saved: true, categories: [], rows: [featured(saved)] });
    }

    const menuAnswer = settled(publicHttp.get("/v1/getCategoriesPublic", { signal, timeout: TIMEOUT, params: { per_page: 100 } })
      .then((response) => asList(response.data.categories, null) ?? Promise.reject(wrongAnswer("Invalid category response"))));
    // The newest products are shown as soon as they are here; the categories follow.
    const first = await settled(fetchCatalogPage(firstPage, signal));
    if (signal.aborted) return;
    if (first.value) {
      setData((previous) => previous?.currencyId === currencyId && !previous.saved ? previous : { currencyId, saved: false, categories: [], rows: first.value.rows.length ? [featured(first.value.rows)] : [] });
      setLoadError(false);
      setLoading(false);
    }

    const menu = await menuAnswer;
    const main = mainCategories(menu.value ?? []);
    const shown = main.slice(0, ROWS);
    const results = main.length > 1
      ? await Promise.all(shown.map((category) => settled(fetchCatalogPage({ page: 1, per_page: 4, category_id: category.id, ...money }, signal).then((page) => page.rows))))
      : [];
    if (signal.aborted) return;

    const problem = [first, menu, ...results].find((part) => part.error)?.error;
    const something = Boolean(first.value) || results.some((part) => part.value);
    setData((previous) => {
      const before = previous?.currencyId === currencyId ? previous : null;
      if (!something) return before && { ...before, saved: true };
      if (main.length > 1) return { currencyId, saved: false, categories: main, rows: categoryRows(shown, results, before?.rows) };
      // No categories came: the newest products stay, and the categories from before too.
      if (menu.error && before?.categories.length) return before;
      const rest = first.value?.rows ?? [];
      return { currencyId, saved: false, categories: main, rows: rest.length ? [featured(rest, main[0])] : [] };
    });
    setLoadError(something ? false : connectionProblem(problem));
    setLoading(false);
    setRefreshing(false);
    failures.current = problem ? failures.current + 1 : 0;
    // The connection often comes back by itself: load again without the customer having to tap.
    if (problem) setRetryIn(retryDelay(failures.current, problem));
  }, [currencyId]);

  React.useEffect(() => {
    setLoading(true);
    void load();
    return () => request.current?.abort();
  }, [load]);

  React.useEffect(() => {
    if (retryIn === null) return undefined;
    const timer = setTimeout(() => void load(), retryIn);
    return () => clearTimeout(timer);
  }, [retryIn, load]);

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  const openCategory = (category) => navigateToProductList(navigation, { categoryId: category?.id, categorySlug: category?.slug ?? null, title: category?.name });


  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["left", "right"]}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: scrollBottomPad }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />}
      >
        <ScreenHeader title="Shop" />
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
            browseOnly={showingSaved || row.old}
            onRetry={row.failed ? onRefresh : undefined}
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
