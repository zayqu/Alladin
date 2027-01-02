import React from "react";
import { Keyboard, ActivityIndicator, Alert, ScrollView, Share, TouchableOpacity, View, StyleSheet, useWindowDimensions } from "react-native";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import { Text, TextInput } from "../components/Text";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { readPieces, typedPieces } from "@shared/quantity.js";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import RemoteImage from "../components/RemoteImage";
import { SHOP_WEB_URL } from "../constants/config";
import http, { publicHttp } from "../api/http";
import { fetchCatalogPage } from "../api/catalog";
import { useCartStore } from "../stores/cartStore";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { useWishlistStore } from "../stores/wishlistStore";
import { useRecentlyViewedStore } from "../stores/recentlyViewedStore";
import ProductPrice from "../components/shop/ProductPrice";
import { formatLinePrice, formatProductPrice } from "../utils/formatProductPrice";
import { CHAT } from "@shared/messages.js";
import { REQUESTS } from "@shared/requests.js";
import { connectionProblem, wrongAnswer } from "@shared/connection.js";
import { REVIEWS, reviewCount } from "@shared/reviews.js";
import { deliveryText } from "@shared/shipping.js";
import { serverDate } from "@shared/serverTime.js";
import { askStoreReview } from "../utils/askStoreReview";
import { useProductReviews } from "../hooks/useProductReviews";
import { BUY_NOW, quantityHelp } from "@shared/storefrontLabels.js";
import { useAppTheme } from "../hooks/useAppTheme";
import { useToastStore } from "../stores/toastStore";
import { hapticSuccess } from "../utils/haptics";
import ProductCard from "../components/shop/ProductCard";
import { useStoreThemeStore } from "../stores/storeThemeStore";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { navigateToCheckout, navigateToConversation, navigateToLogin, navigateToNewRequest } from "../navigation/getRootNavigation";
import { imagesForColor, productColors, unitsInCart } from "@shared/productColors.js";
import { canOrderMinimum, minimumOrderQuantity, stockQuantity } from "@shared/productStock.js";
import {
  panelStyle,
  primaryButtonStyle,
  primaryButtonTextStyle,
  productGridCardWidth,
  qtyBtnStyle,
  qtyControlStyle,
  inputStyle,
  sectionTitleStyle,
  tintButtonStyle,
  RADIUS,
  outlineButtonStyle,
  outlineButtonTextStyle,
} from "../theme/ui";
import { dateLocale } from "@shared/i18n/translate.js";

function normalizeImageUrl(row) {
  if (!row) return null;
  return row.url ?? row.image_url ?? row.path ?? null;
}

/** Minus, a number that can be typed, plus. The box can be empty while typing; leaving it puts the number back. */
function Stepper({ value, min, max, onChange, onProblem, label = "Quantity", colors }) {
  const [typed, setTyped] = React.useState(null);
  const limit = (n) => Math.min(max ?? n, Math.max(min, n));
  const step = (n) => {
    setTyped(null);
    onProblem("");
    onChange(limit(n));
  };
  return (
    <View style={qtyControlStyle(colors)}>
      <TouchableOpacity accessibilityLabel={`Fewer, ${label}`} disabled={value <= min} onPress={() => step(value - 1)} style={[qtyBtnStyle(), { opacity: value <= min ? 0.3 : 1 }]}>
        <Ionicons name="remove" size={18} color={colors.text} />
      </TouchableOpacity>
      <TextInput
        accessibilityLabel={label}
        keyboardType="number-pad"
        selectTextOnFocus
        maxLength={9}
        value={typed ?? String(value)}
        onChangeText={(t) => {
          setTyped(t);
          const pieces = readPieces(t);
          if (pieces !== null) onChange(limit(pieces));
          onProblem(t.trim() ? typedPieces(t, { value, min, max }).problem : "");
        }}
        onBlur={() => {
          const { problem } = typed?.trim() ? typedPieces(typed, { value, min, max }) : {};
          if (problem) useToastStore.getState().show(problem);
          setTyped(null);
        }}
        style={{ width: 56, height: 44, padding: 0, textAlign: "center", fontSize: 16, fontWeight: "600", color: colors.text }}
      />
      <TouchableOpacity accessibilityLabel={`More, ${label}`} onPress={() => step(value + 1)} style={qtyBtnStyle()}>
        <Ionicons name="add" size={18} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}

/** One order, several colours: each colour has its own number. Its photo opens that colour in the gallery. */
function ColorQuantities({ options, quantities, total, max, shown, onShow, onChange, onProblem, missing, colors }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontSize: 14, color: colors.muted, marginBottom: 8 }}>How many of each colour?</Text>
      <View style={panelStyle(colors, { paddingHorizontal: 12 })}>
        {options.map(({ name, image }, i) => {
          const count = quantities[name] ?? 0;
          return (
            <View key={name} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.border }}>
              <TouchableOpacity onPress={() => onShow(name)} accessibilityRole="button" accessibilityLabel={`Show ${name}`} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={{ width: 52, height: 52, borderRadius: RADIUS.sm, overflow: "hidden", borderWidth: 2, borderColor: shown === name ? colors.accentInk : colors.border }}>
                  <RemoteImage uri={normalizeImageUrl(image)} width={64} resizeMode="contain" containerStyle={{ flex: 1 }} />
                </View>
                <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: colors.text }}>{name}</Text>
              </TouchableOpacity>
              <Stepper label={`Quantity, ${name}`} value={count} min={0} max={max === null ? undefined : max - total + count} onChange={(n) => onChange(name, n)} onProblem={onProblem} colors={colors} />
            </View>
          );
        })}
      </View>
      {missing ? (
        <Text accessibilityLiveRegion="polite" style={{ marginTop: 8, fontSize: 14, fontWeight: "600", color: colors.dangerText }}>
          Set how many you want of at least one colour
        </Text>
      ) : null}
    </View>
  );
}

function Specifications({ rows, colors }) {
  return (
    <View style={panelStyle(colors, { paddingHorizontal: 14 })}>
      {rows.map(([label, value], i) => (
        <View
          key={label}
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            gap: 16,
            paddingVertical: 13,
            borderTopWidth: i ? StyleSheet.hairlineWidth : 0,
            borderTopColor: colors.border,
          }}
        >
          <Text style={{ color: colors.muted, fontSize: 14 }}>{label}</Text>
          <Text style={{ color: colors.text, fontSize: 14, flexShrink: 1, textAlign: "right" }}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

/** Every product starts fresh: no number, colour, photo, review or half-written text stays behind from the one before. */
export default function ProductDetailScreen(props) {
  const { productId, productSlug } = props.route.params ?? {};
  return <ProductDetail key={String(productSlug || productId)} {...props} />;
}

function Stars({ rating, colors, size = 14 }) {
  const n = Math.round(rating);
  return <Text accessibilityLabel={`${n} of 5 stars`} style={{ color: colors.accentInk, fontSize: size }}>{"★".repeat(n)}<Text style={{ color: colors.border, fontSize: size }}>{"★".repeat(5 - n)}</Text></Text>;
}

function MoreReviews({ label, busy, onPress, colors }) {
  return (
    <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={() => void onPress()} style={outlineButtonStyle(colors, { opacity: busy ? 0.5 : 1 })}>
      <Text style={outlineButtonTextStyle(colors)}>{label}</Text>
    </TouchableOpacity>
  );
}

function ProductDetail({ route, navigation }) {
  const delivery = deliveryText(useStoreThemeStore((s) => s.brand));
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const slideWidth = Math.max(260, windowWidth - 32);
  const relatedCardWidth = productGridCardWidth(windowWidth);

  const { productId, productSlug, review: asked } = route.params ?? {};
  const idOrSlug = productSlug || productId;
  const [product, setProduct] = React.useState(null);
  const [relatedProducts, setRelatedProducts] = React.useState([]);
  const [images, setImages] = React.useState([]);
  const reviews = useProductReviews(idOrSlug);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [loadAttempt, setLoadAttempt] = React.useState(0);
  const [carouselIndex, setCarouselIndex] = React.useState(0);
  const [requestedQty, setQty] = React.useState(null);
  const inCart = useCartStore((s) => unitsInCart(s.items, product?.id));
  const minimum = minimumOrderQuantity(product);
  const inStock = canOrderMinimum(product);
  const [addBusy, setAddBusy] = React.useState(false);
  const [showReviewForm, setShowReviewForm] = React.useState(Boolean(asked));
  const [reviewForm, setReviewForm] = React.useState({ rating: 5, title: "", body: "" });
  const [submittingReview, setSubmittingReview] = React.useState(false);

  const galleryScrollRef = React.useRef(null);
  const pageScrollRef = React.useRef(null);
  const colorTop = React.useRef(0);
  const shownReview = React.useRef(false);
  const [pickedColor, setPickedColor] = React.useState(null);
  const [quantities, setQuantities] = React.useState({});
  const [colorMissing, setColorMissing] = React.useState(false);
  /** What is wrong with the number just typed. The first press on a button only says so. */
  const [quantityProblem, setQuantityProblem] = React.useState("");
  const colorOptions = React.useMemo(() => productColors(images), [images]);
  // Several colours: any number of each in one go.
  const mixing = colorOptions.length > 1;
  const color = mixing ? pickedColor : (colorOptions[0]?.name ?? null);
  const lines = mixing
    ? colorOptions.map(({ name }) => ({ color: name, quantity: quantities[name] ?? 0 })).filter((line) => line.quantity > 0)
    : [{ color, quantity: Math.max(minimum, requestedQty ?? 1) }];
  const qty = lines.reduce((sum, line) => sum + line.quantity, 0);
  const help = quantityHelp({ chosen: qty, inCart, minimum, anyColor: mixing });
  const addItem = useCartStore((s) => s.addItem);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const token = useUserStore((s) => s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const notifyWishlistToggle = useWishlistStore((s) => s.notifyToggle);
  const trackView = useRecentlyViewedStore((s) => s.trackView);
  const { colors } = useAppTheme();

  const wishlisted = React.useMemo(
    () => product && wishlistItems.some((i) => (i.product_id ?? i.id) === product.id),
    [product, wishlistItems]
  );

  const shareProduct = async () => {
    if (!product) return;
    const slug = product.slug ?? productSlug ?? productId;
    const url = slug ? `${SHOP_WEB_URL}/products/${slug}` : SHOP_WEB_URL;
    try {
      await Share.share({
        message: `${product.name} — ${formatProductPrice(product.price, product.currency_code)}\n${url}`,
        url,
      });
    } catch {
      /* user dismissed */
    }
  };

  React.useEffect(() => {
    if (!idOrSlug) {
      setProduct(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError(false);
    setRelatedProducts([]);
    const params = { currency_id: selectedCurrencyId ?? undefined };
    void publicHttp.get(`/v1/getProductPublic/${idOrSlug}`, { params, timeout: 20_000 })
      .then(({ data }) => {
        if (!active) return;
        const loadedProduct = data?.product;
        if (!loadedProduct) throw wrongAnswer("Invalid product response");
        setProduct(loadedProduct);
        setImages(data.images ?? []);
        trackView(loadedProduct);

        if (loadedProduct.category_id) {
          void fetchCatalogPage({ ...params, category_id: loadedProduct.category_id, per_page: 9 })
            .then(({ rows }) => {
              if (active) setRelatedProducts(rows.filter((row) => row.id !== loadedProduct.id).slice(0, 8));
            })
            .catch(() => {});
        }
      })
      .catch((error) => {
        if (!active) return;
        setProduct(null);
        setImages([]);
        const gone = error.response?.status === 404;
        setLoadError(gone ? false : connectionProblem(error));
        if (gone) useRecentlyViewedStore.getState().forget(idOrSlug);
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [idOrSlug, loadAttempt, selectedCurrencyId, trackView]);

  const setColorQuantity = (name, quantity) => {
    setQuantities((previous) => ({ ...previous, [name]: quantity }));
    setColorMissing(false);
    if (name !== color) showColor(name);
  };

  const showColor = (name) => {
    setPickedColor(name);
    setCarouselIndex(0);
    galleryScrollRef.current?.scrollTo({ x: 0, animated: false });
  };

  const galleryUris = React.useMemo(() => {
    const fromGallery = imagesForColor(images, color).map(normalizeImageUrl).filter(Boolean);
    if (fromGallery.length) return fromGallery;
    const primary = product?.primary_image;
    return primary ? [primary] : [];
  }, [images, product, color]);

  const handleWishlist = async () => {
    if (!product) return;
    if (!token) {
      navigateToLogin(navigation);
      return;
    }
    try {
      if (wishlisted) {
        await http.delete(`/v1/customer/removeFromWishlist/${product.id}`);
        notifyWishlistToggle(product.id, false);
        useToastStore.getState().show("Removed from wishlist");
      } else {
        await http.post("/v1/customer/addToWishlist", { product_id: product.id });
        notifyWishlistToggle(product.id, true);
        useToastStore.getState().show("Saved to wishlist");
        void hapticSuccess();
      }
    } catch (e) {
      const msg = e?.response?.data?.error ?? e?.response?.data?.message ?? "Could not update wishlist";
      Alert.alert("Wishlist", typeof msg === "string" ? msg : "Could not update wishlist");
    }
  };

  const submitReview = async () => {
    if (!product) return;
    if (!token) {
      navigateToLogin(navigation);
      return;
    }
    setSubmittingReview(true);
    try {
      await http.post("/v1/customer/addReview", {
        product_id: product.id,
        ...reviewForm,
      });
      setShowReviewForm(false);
      setReviewForm({ rating: 5, title: "", body: "" });
      useToastStore.getState().show(REVIEWS.thanks);
      void askStoreReview();
    } catch (e) {
      Alert.alert("Review", e?.response?.data?.error ?? REVIEWS.notSent);
    } finally {
      setSubmittingReview(false);
    }
  };

  const showColorChoice = () => pageScrollRef.current?.scrollTo({ y: Math.max(0, colorTop.current - 120), animated: true });
  const needsColor = () => {
    if (qty > 0) return false;
    setColorMissing(true);
    showColorChoice();
    return true;
  };

  const numberWasWrong = () => {
    if (!quantityProblem) return false;
    Keyboard.dismiss();
    useToastStore.getState().show(`${quantityProblem} Check the number, then press again.`);
    setQuantityProblem("");
    return true;
  };

  const handleAdd = async () => {
    if (numberWasWrong()) return;
    if (!product || !inStock || qty > (stockQuantity(product) ?? qty) || needsColor()) return;
    setAddBusy(true);
    try {
      for (const line of lines) {
        if (!(await addItem(product.id, line.quantity, selectedCurrencyId, line.color))) return;
        if (mixing) setQuantities((previous) => ({ ...previous, [line.color]: 0 }));
      }
      useToastStore.getState().show("Added to cart");
      void hapticSuccess();
    } catch {
      Alert.alert("Cart", "Could not add to cart.");
    } finally {
      setAddBusy(false);
    }
  };

  /** Only what is chosen here goes to checkout. The cart is not used and not changed. */
  const handleBuyNow = () => {
    if (numberWasWrong()) return;
    if (!product || !inStock || qty > (stockQuantity(product) ?? qty) || needsColor()) return;
    if (qty < minimum) {
      useToastStore.getState().show(BUY_NOW.tooFew(minimum, qty));
      showColorChoice();
      return;
    }
    navigateToCheckout(navigation, { buyNow: lines.map((line) => ({ product_id: product.id, color: line.color ?? undefined, quantity: line.quantity })) });
  };

  const headerActions = React.useRef({});
  headerActions.current = { handleWishlist, shareProduct };
  const ready = !!product;
  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: "",
      headerRight: ready ? () => (
        <View style={{ flexDirection: "row", marginRight: 4 }}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Share" onPress={() => void headerActions.current.shareProduct()} style={{ padding: 10 }}>
            <Ionicons name="share-outline" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={wishlisted ? "Remove from wishlist" : "Add to wishlist"} onPress={() => void headerActions.current.handleWishlist()} style={{ padding: 10 }}>
            <Ionicons name={wishlisted ? "heart" : "heart-outline"} size={22} color={wishlisted ? colors.sale : colors.text} />
          </TouchableOpacity>
        </View>
      ) : undefined,
    });
  }, [navigation, ready, wishlisted, colors.text, colors.sale]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center" }} edges={["bottom", "left", "right"]}>
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (!product && loadError) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", padding: 16 }} edges={["bottom", "left", "right"]}>
        <ConnectionNotice reason={loadError} onRetry={() => setLoadAttempt((attempt) => attempt + 1)} />
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", padding: 24 }} edges={["bottom", "left", "right"]}>
        <Text accessibilityLiveRegion="polite" style={{ color: colors.text, textAlign: "center", marginBottom: 16 }}>
          Product not found.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={primaryButtonStyle(colors, { alignSelf: "center" })}
        >
          <Text style={primaryButtonTextStyle(colors)}>Go back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const stockQty = stockQuantity(product);
  const specifications = [
    ["Reference", product.sku],
    ["Category", product.category_name],
    ["Brand", product.brand_name],
    ["Minimum order", `${minimum} ${minimum === 1 ? "piece" : "pieces"}`],
    ["Delivery", delivery],
    ["Availability", inStock ? (stockQty === null ? "In stock" : `${stockQty} in stock`) : "Out of stock"],
  ].filter(([, value]) => value);
  const stickyBottom = Math.max(insets.bottom, 8);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView
        ref={pageScrollRef}
        contentContainerStyle={{ padding: 16, paddingBottom: inStock ? 136 + stickyBottom : 40 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={panelStyle(colors, { overflow: "hidden", alignSelf: "center", width: slideWidth, marginBottom: 16 })}>
          {galleryUris.length > 0 ? (
            <>
              <ScrollView
                ref={galleryScrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                onMomentumScrollEnd={(e) => {
                  const x = e.nativeEvent.contentOffset.x;
                  const idx = Math.round(x / slideWidth);
                  setCarouselIndex(Math.min(Math.max(0, idx), galleryUris.length - 1));
                }}
              >
                {galleryUris.map((uri, imgIdx) => (
                  <View key={`${String(uri)}-${imgIdx}`} style={{ width: slideWidth, height: Math.min(slideWidth, 440, Math.round(windowHeight * 0.45)), backgroundColor: PHOTO_SURFACE.bg }}>
                    <RemoteImage uri={uri} resizeMode="contain" containerStyle={{ flex: 1 }} accessibilityLabel={product.name} />
                  </View>
                ))}
              </ScrollView>
              {galleryUris.length > 1 ? (
                <>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 10, gap: 8 }}>
                    {galleryUris.map((uri, i) => (
                      <TouchableOpacity
                        key={`thumb-${String(uri)}-${i}`}
                        onPress={() => {
                          setCarouselIndex(i);
                          galleryScrollRef.current?.scrollTo({ x: i * slideWidth, animated: true });
                        }}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 6,
                          overflow: "hidden",
                          borderWidth: 2,
                          borderColor: i === carouselIndex ? colors.accent : colors.border,
                        }}
                      >
                        <RemoteImage uri={uri} width={72} resizeMode="contain" containerStyle={{ flex: 1 }} accessibilityLabel={`Image ${i + 1}`} />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                  <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, paddingBottom: 10 }}>
                    {galleryUris.map((_, i) => (
                      <View
                        key={`dot-${String(i)}`}
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: i === carouselIndex ? colors.accent : colors.border,
                        }}
                      />
                    ))}
                  </View>
                </>
              ) : null}
            </>
          ) : (
            <View style={{ height: 240, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name="cube-outline" size={64} color={colors.muted} />
            </View>
          )}
        </View>

        {product.brand_name || product.category_name ? (
          <Text style={{ fontSize: 13, color: colors.muted }}>{product.brand_name || product.category_name}</Text>
        ) : null}
        <Text style={{ fontSize: 24, fontWeight: "700", color: colors.text, marginTop: 4, lineHeight: 30 }} data-own="1">{product.name}</Text>

        {reviews.total > 0 ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
            <Stars rating={reviews.average} colors={colors} />
            <Text style={{ color: colors.muted, fontSize: 13 }}>{reviews.average.toFixed(1)}, {reviewCount(reviews.total)}</Text>
          </View>
        ) : null}

        <View style={{ marginTop: 16, padding: 14, borderRadius: RADIUS.md, backgroundColor: colors.accentSoft }}>
          <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 2 }}>{minimum > 1 ? `${minimum} or more, each` : "Price"}</Text>
          <ProductPrice product={product} size="lg" />
        </View>
        {minimum > 1 ? (
          <Text style={{ marginTop: 8, fontSize: 13, color: colors.muted }}>
            Minimum order {minimum} pieces{mixing ? " in total. Mix the colours as you like." : "."}
          </Text>
        ) : null}

        {colorOptions.length === 1 ? <Text style={{ marginTop: 14, fontSize: 15, color: colors.text }}>Colour: {color}</Text> : null}

        {!inStock ? (
          <Text style={{ marginTop: 10, fontSize: 14, fontWeight: "600", color: colors.dangerText }}>
            {stockQty === 0 ? "Out of stock" : "Not enough stock for the minimum order"}
          </Text>
        ) : mixing ? (
          <View onLayout={(e) => { colorTop.current = e.nativeEvent.layout.y; }}>
            <ColorQuantities options={colorOptions} quantities={quantities} total={qty} max={stockQty} shown={color} onShow={showColor} onChange={setColorQuantity} onProblem={setQuantityProblem} missing={colorMissing} colors={colors} />
          </View>
        ) : (
          <View style={{ marginTop: 18, alignItems: "flex-start" }}>
            <Text style={{ fontSize: 14, color: colors.muted, marginBottom: 8 }}>Quantity</Text>
            <Stepper value={qty} min={minimum} max={stockQty ?? undefined} onChange={setQty} onProblem={setQuantityProblem} colors={colors} />
          </View>
        )}

        {product.description ? (
          <View style={{ marginTop: 24 }}>
            <Text style={sectionTitleStyle(colors, { marginBottom: 8 })}>Description</Text>
            <Text style={{ color: colors.text, lineHeight: 22, fontSize: 15 }} data-own="1">{product.description}</Text>
          </View>
        ) : null}

        <View style={{ marginTop: 24 }}>
          <Text style={sectionTitleStyle(colors, { marginBottom: 10 })}>Specifications</Text>
          <Specifications colors={colors} rows={specifications} />
          <TouchableOpacity accessibilityRole="button" onPress={() => navigateToNewRequest(navigation, { product: product.id, name: product.name })} style={tintButtonStyle(colors, { marginTop: 16 })}>
            <Text style={outlineButtonTextStyle(colors)}>{REQUESTS.askProduct}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={() => navigateToConversation(navigation, { product: product.id })} style={outlineButtonStyle(colors, { marginTop: 10 })}>
            <Text style={outlineButtonTextStyle(colors)}>{CHAT.about}</Text>
          </TouchableOpacity>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 10 }}>
            Shipping, import duties and taxes are not included in this price.
          </Text>
        </View>

        <View
          // From an order: the form is open and in view.
          onLayout={(e) => { if (asked && !shownReview.current) { shownReview.current = true; pageScrollRef.current?.scrollTo({ y: e.nativeEvent.layout.y - 12, animated: false }); } }}
          style={panelStyle(colors, { marginTop: 24, padding: 14 })}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ fontWeight: "600", fontSize: 17, color: colors.text }}>{reviews.rows ? `Reviews (${reviews.total})` : "Reviews"}</Text>
            {token ? (
              <TouchableOpacity onPress={() => setShowReviewForm((v) => !v)}>
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>
                  {showReviewForm ? "Cancel" : "Write a review"}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => navigateToLogin(navigation)}>
                <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>Sign in to review</Text>
              </TouchableOpacity>
            )}
          </View>

          {showReviewForm ? (
            <View style={{ marginBottom: 16 }}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>Rating</Text>
              <View style={{ flexDirection: "row", marginLeft: -10, marginBottom: 6 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <TouchableOpacity key={n} accessibilityRole="button" accessibilityLabel={`${n} of 5 stars`} accessibilityState={{ selected: n === reviewForm.rating }} onPress={() => setReviewForm((f) => ({ ...f, rating: n }))} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontSize: 26, color: n <= reviewForm.rating ? colors.accentInk : colors.border }}>★</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                value={reviewForm.title}
                onChangeText={(t) => setReviewForm((f) => ({ ...f, title: t }))}
                placeholder="Title (optional)"
                placeholderTextColor={colors.muted}
                style={inputStyle(colors, { marginBottom: 10 })}
              />
              <TextInput
                value={reviewForm.body}
                onChangeText={(t) => setReviewForm((f) => ({ ...f, body: t }))}
                placeholder="Your review"
                placeholderTextColor={colors.muted}
                multiline
                style={inputStyle(colors, { minHeight: 80, textAlignVertical: "top" })}
              />
              <TouchableOpacity
                onPress={() => void submitReview()}
                disabled={submittingReview || !reviewForm.body.trim()}
                style={primaryButtonStyle(colors, { marginTop: 12, opacity: submittingReview || !reviewForm.body.trim() ? 0.5 : 1 })}
              >
                <Text style={primaryButtonTextStyle(colors)}>{submittingReview ? "Submitting…" : "Submit review"}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {!reviews.rows ? (
            <View accessibilityLiveRegion="polite" style={{ gap: 10, alignItems: "flex-start" }}>
              <Text style={{ color: colors.muted, fontSize: 14 }}>{reviews.failed ? REVIEWS.failed : REVIEWS.loading}</Text>
              {reviews.failed ? <MoreReviews label={REVIEWS.retry} onPress={reviews.more} colors={colors} /> : null}
            </View>
          ) : reviews.rows.length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 14 }}>{token ? REVIEWS.none : REVIEWS.noneSignedOut}</Text>
          ) : (
            reviews.rows.map((r) => (
              <View key={r.id} style={{ paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                  <Text style={{ flex: 1, fontWeight: "600", fontSize: 14, color: colors.text }}>{r.customer_name || "Customer"}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13 }}>{serverDate(r.created_at).toLocaleDateString(dateLocale())}</Text>
                </View>
                <Stars rating={r.rating} colors={colors} size={13} />
                {r.title ? <Text style={{ fontWeight: "600", fontSize: 14, color: colors.text, marginTop: 6 }} data-own="1">{r.title}</Text> : null}
                {r.body ? <Text style={{ color: colors.muted, marginTop: 4, lineHeight: 20, fontSize: 14 }} data-own="1">{r.body}</Text> : null}
              </View>
            ))
          )}
          {reviews.rows && reviews.rows.length < reviews.total ? (
            <View style={{ gap: 8, marginTop: 8 }}>
              {reviews.failed ? <Text accessibilityLiveRegion="polite" style={{ color: colors.muted, fontSize: 14 }}>{REVIEWS.failed}</Text> : null}
              <MoreReviews label={reviews.busy ? REVIEWS.loading : reviews.failed ? REVIEWS.retry : REVIEWS.more} busy={reviews.busy} onPress={reviews.more} colors={colors} />
            </View>
          ) : null}
        </View>

        {relatedProducts.length > 0 ? (
          <View style={{ marginTop: 24 }}>
            <Text style={{ fontWeight: "700", fontSize: 20, color: colors.text, marginBottom: 12 }}>You may also like</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 14 }}>
              {relatedProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  width={relatedCardWidth}
                  onPress={() => navigateToProductDetail(navigation, p)}
                />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Sticky purchase bar */}
      {inStock ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            paddingHorizontal: 16,
            paddingTop: 10,
            paddingBottom: stickyBottom,
            backgroundColor: colors.tabBarBg,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: colors.muted, fontSize: 14 }}>
              {qty} {qty === 1 ? "piece" : "pieces"}{mixing && inCart > 0 ? `, ${inCart} in your cart` : ""}{help ? `\n${help}` : ""}
            </Text>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: "700" }}>
              {formatLinePrice(product.price, qty, product.currency_code)}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void handleAdd()}
              disabled={addBusy}
              style={tintButtonStyle(colors, { flex: 1, paddingHorizontal: 8, opacity: addBusy ? 0.5 : 1 })}
            >
              <Text numberOfLines={1} style={[primaryButtonTextStyle(colors), { color: colors.text }]}>Add to cart</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleBuyNow}
              disabled={addBusy}
              style={primaryButtonStyle(colors, { flex: 1, paddingHorizontal: 8, opacity: addBusy ? 0.5 : 1 })}
            >
              <Text numberOfLines={1} style={primaryButtonTextStyle(colors)}>Buy now</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
