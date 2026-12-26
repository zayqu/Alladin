import React from "react";
import { ActivityIndicator, Alert, ScrollView, Share, TouchableOpacity, View, StyleSheet, useWindowDimensions } from "react-native";
import ConnectionNotice from "../components/shop/ConnectionNotice";
import { Text, TextInput } from "../components/Text";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import RemoteImage from "../components/RemoteImage";
import ProductBreadcrumb from "../components/shop/ProductBreadcrumb";
import { SHOP_WEB_URL } from "../constants/config";
import http, { publicHttp } from "../api/http";
import { fetchCatalogPage } from "../api/catalog";
import { useCartStore } from "../stores/cartStore";
import { useCurrencyStore } from "../stores/currencyStore";
import { useUserStore } from "../stores/userStore";
import { useWishlistStore } from "../stores/wishlistStore";
import { useRecentlyViewedStore } from "../stores/recentlyViewedStore";
import ProductPrice from "../components/shop/ProductPrice";
import { formatProductPrice } from "../utils/formatProductPrice";
import { useAppTheme } from "../hooks/useAppTheme";
import { useToastStore } from "../stores/toastStore";
import { hapticSuccess } from "../utils/haptics";
import ProductCard from "../components/shop/ProductCard";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { navigateToCart, navigateToCheckout, navigateToLogin } from "../navigation/getRootNavigation";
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
} from "../theme/ui";

function normalizeImageUrl(row) {
  if (!row) return null;
  return row.url ?? row.image_url ?? row.path ?? null;
}

function PurchasePanel({ product, qty, setQty, inStock, stockQty, minimum, mixing, inCart, colors }) {
  // The box can be empty while typing; leaving it applies the minimum again.
  const [typed, setTyped] = React.useState(null);
  const fewest = mixing ? 1 : minimum;
  const limit = (n) => Math.min(stockQty ?? n, Math.max(fewest, n));

  return (
    <>
      <View style={{ marginTop: 16, padding: 14, borderRadius: RADIUS.md, backgroundColor: colors.accentSoft }}>
        <Text style={{ fontSize: 13, color: colors.muted, marginBottom: 2 }}>{minimum > 1 ? `${minimum} or more, each` : "Price"}</Text>
        <ProductPrice product={product} size="lg" />
      </View>
      {!inStock ? (
        <Text style={{ marginTop: 10, fontSize: 14, fontWeight: "600", color: colors.dangerText }}>
          {stockQty === 0 ? "Out of stock" : "Not enough stock for the minimum order"}
        </Text>
      ) : (
        <View style={{ marginTop: 18 }}>
          <Text style={{ fontSize: 14, color: colors.muted, marginBottom: 8 }}>Quantity</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <View style={qtyControlStyle(colors)}>
              <TouchableOpacity accessibilityLabel="Fewer" disabled={qty <= fewest} onPress={() => setQty(limit(qty - 1))} style={[qtyBtnStyle(), { opacity: qty <= fewest ? 0.3 : 1 }]}>
                <Ionicons name="remove" size={18} color={colors.text} />
              </TouchableOpacity>
              <TextInput
                accessibilityLabel="Quantity"
                keyboardType="number-pad"
                selectTextOnFocus
                maxLength={6}
                value={typed ?? String(qty)}
                onChangeText={(t) => {
                  const digits = t.replace(/\D/g, "");
                  setTyped(digits);
                  if (digits) setQty(limit(Number(digits)));
                }}
                onBlur={() => setTyped(null)}
                style={{ width: 56, height: 44, padding: 0, textAlign: "center", fontSize: 16, fontWeight: "600", color: colors.text }}
              />
              <TouchableOpacity accessibilityLabel="More" onPress={() => setQty(limit(qty + 1))} style={qtyBtnStyle()}>
                <Ionicons name="add" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>
            {minimum > 1 ? (
              <Text style={{ flex: 1, fontSize: 13, color: colors.muted }}>
                Minimum order {minimum}{mixing ? " in total, any mix of colours" : ""}
                {mixing && inCart > 0 && inCart < minimum ? `. You have ${inCart}, add ${minimum - inCart} more.` : ""}
              </Text>
            ) : null}
          </View>
        </View>
      )}
    </>
  );
}

/** Same product, different colours: each choice is a photo of it with the colour's name. */
function ColorPicker({ options, value, onChange, missing, colors }) {
  return (
    <View style={{ marginTop: 16 }} accessibilityRole="radiogroup">
      <Text style={{ fontSize: 14, color: colors.muted, marginBottom: 8 }}>{value ? `Colour: ${value}` : "Colour"}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {options.map(({ name, image }) => {
          const selected = name === value;
          return (
            <TouchableOpacity
              key={name}
              accessibilityRole="radio"
              accessibilityLabel={name}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(name)}
              style={{ width: 76, padding: 4, borderWidth: 2, borderRadius: RADIUS.md, borderColor: selected ? colors.accent : colors.border }}
            >
              <View style={{ aspectRatio: 1, borderRadius: RADIUS.sm, overflow: "hidden" }}>
                <RemoteImage uri={normalizeImageUrl(image)} containerStyle={{ flex: 1 }} />
              </View>
              <Text style={{ marginTop: 4, fontSize: 12, textAlign: "center", color: colors.text, fontWeight: selected ? "700" : "400" }}>{name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {missing ? (
        <Text accessibilityLiveRegion="polite" style={{ marginTop: 8, fontSize: 14, fontWeight: "600", color: colors.dangerText }}>
          Choose a colour first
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

export default function ProductDetailScreen({ route, navigation }) {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const slideWidth = Math.max(260, windowWidth - 32);
  const relatedCardWidth = productGridCardWidth(windowWidth);

  const { productId, productSlug } = route.params ?? {};
  const idOrSlug = productSlug || productId;
  const [product, setProduct] = React.useState(null);
  const [relatedProducts, setRelatedProducts] = React.useState([]);
  const [images, setImages] = React.useState([]);
  const [reviews, setReviews] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [loadAttempt, setLoadAttempt] = React.useState(0);
  const [carouselIndex, setCarouselIndex] = React.useState(0);
  const [requestedQty, setQty] = React.useState(null);
  const inCart = useCartStore((s) => unitsInCart(s.items, product?.id));
  const minimum = minimumOrderQuantity(product);
  const inStock = canOrderMinimum(product);
  const [addBusy, setAddBusy] = React.useState(false);
  const [showReviewForm, setShowReviewForm] = React.useState(false);
  const [reviewForm, setReviewForm] = React.useState({ rating: 5, title: "", body: "" });
  const [submittingReview, setSubmittingReview] = React.useState(false);

  const galleryScrollRef = React.useRef(null);
  const pageScrollRef = React.useRef(null);
  const colorTop = React.useRef(0);
  const [pickedColor, setPickedColor] = React.useState(null);
  const [colorMissing, setColorMissing] = React.useState(false);
  const colorOptions = React.useMemo(() => productColors(images), [images]);
  const color = colorOptions.length === 1 ? colorOptions[0].name : pickedColor;
  // Several colours: any number of each, starting from what the minimum order still needs.
  const mixing = colorOptions.length > 1;
  const qty = mixing ? (requestedQty ?? Math.max(1, minimum - inCart)) : Math.max(minimum, requestedQty ?? 1);
  const addItem = useCartStore((s) => s.addItem);
  const ensureItem = useCartStore((s) => s.ensureItem);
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
    setReviews([]);
    setRelatedProducts([]);
    const params = { currency_id: selectedCurrencyId ?? undefined };
    void publicHttp.get(`/v1/getProductPublic/${idOrSlug}`, { params, timeout: 20_000 })
      .then(({ data }) => {
        if (!active) return;
        const loadedProduct = data?.product;
        if (!loadedProduct) throw new Error("Invalid product response");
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
        setLoadError(gone ? false : error.response ? "server" : "offline");
        if (gone) useRecentlyViewedStore.getState().forget(idOrSlug);
      })
      .finally(() => { if (active) setLoading(false); });

    void publicHttp.get(`/v1/getProductReviews/${idOrSlug}`, { timeout: 20_000 })
      .then(({ data }) => { if (active) setReviews(data.reviews ?? []); })
      .catch(() => {});

    return () => { active = false; };
  }, [idOrSlug, loadAttempt, selectedCurrencyId, trackView]);

  React.useEffect(() => {
    setCarouselIndex(0);
    setQty(1);
    setShowReviewForm(false);
    setPickedColor(null);
    setColorMissing(false);
  }, [idOrSlug]);

  const pickColor = (name) => {
    setPickedColor(name);
    setColorMissing(false);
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
      const r = await http.get(`/v1/getProductReviews/${idOrSlug}`);
      setReviews(r.data.reviews ?? []);
      useToastStore.getState().show("Thank you. Your review will show once it is approved.");
    } catch (e) {
      Alert.alert("Review", e?.response?.data?.error ?? "Could not submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAdd = async (goCart) => {
    if (!product || !inStock || qty > (stockQuantity(product) ?? qty)) return;
    if (colorOptions.length && !color) {
      setColorMissing(true);
      pageScrollRef.current?.scrollTo({ y: Math.max(0, colorTop.current - 120), animated: true });
      return;
    }
    setAddBusy(true);
    try {
      if (!(await (goCart ? ensureItem : addItem)(product.id, qty, selectedCurrencyId, color))) return;
      if (!goCart) useToastStore.getState().show("Added to cart");
      void hapticSuccess();
      if (mixing) setQty(null);
      // Not enough for the minimum yet: the cart says how many more.
      if (goCart && unitsInCart(useCartStore.getState().items, product.id) < minimum) navigateToCart(navigation);
      else if (goCart) navigateToCheckout(navigation);
    } catch {
      Alert.alert("Cart", "Could not add to cart.");
    } finally {
      setAddBusy(false);
    }
  };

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
        <ProductBreadcrumb product={product} navigation={navigation} colors={colors} />

        <View style={{ flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 4, marginBottom: 8 }}>
          <TouchableOpacity
            onPress={() => void handleWishlist()}
            style={{ padding: 8 }}
            accessibilityLabel={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Ionicons name={wishlisted ? "heart" : "heart-outline"} size={22} color={wishlisted ? colors.sale : colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => void shareProduct()} style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: 8 }}>
            <Ionicons name="share-outline" size={20} color={colors.text} />
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>Share</Text>
          </TouchableOpacity>
        </View>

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
                  <View key={`${String(uri)}-${imgIdx}`} style={{ width: slideWidth, height: 300, backgroundColor: colors.bgMuted ?? colors.bg }}>
                    <RemoteImage uri={uri} containerStyle={{ flex: 1 }} accessibilityLabel={product.name} />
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
                        <RemoteImage uri={uri} containerStyle={{ flex: 1 }} accessibilityLabel={`Image ${i + 1}`} />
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
        <Text style={{ fontSize: 24, fontWeight: "700", color: colors.text, marginTop: 4, lineHeight: 30 }}>{product.name}</Text>

        {reviews.length > 0 ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
            <Text style={{ color: colors.accent, fontSize: 14 }}>
              {"★".repeat(Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length))}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 13 }}>
              ({reviews.length} review{reviews.length !== 1 ? "s" : ""})
            </Text>
          </View>
        ) : null}

        {colorOptions.length ? (
          <View onLayout={(e) => { colorTop.current = e.nativeEvent.layout.y; }}>
            <ColorPicker options={colorOptions} value={color} onChange={pickColor} missing={colorMissing} colors={colors} />
          </View>
        ) : null}

        {/* Purchase actions at top — before description */}
        <PurchasePanel
          product={product}
          qty={qty}
          setQty={setQty}
          inStock={inStock}
          stockQty={stockQty}
          minimum={minimum}
          mixing={mixing}
          inCart={inCart}
          colors={colors}
        />

        {product.description ? (
          <View style={{ marginTop: 24 }}>
            <Text style={sectionTitleStyle(colors, { marginBottom: 8 })}>Description</Text>
            <Text style={{ color: colors.text, lineHeight: 22, fontSize: 15 }}>{product.description}</Text>
          </View>
        ) : null}

        <View style={{ marginTop: 24 }}>
          <Text style={sectionTitleStyle(colors, { marginBottom: 10 })}>Specifications</Text>
          <Specifications colors={colors} rows={specifications} />
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 10 }}>
            Shipping, import duties and taxes are not included in this price.
          </Text>
        </View>

        <View style={[panelStyle(colors, { marginTop: 24, padding: 14 })]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ fontWeight: "600", fontSize: 17, color: colors.text }}>Reviews</Text>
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
              <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>Rating (1–5)</Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 10 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <TouchableOpacity key={n} onPress={() => setReviewForm((f) => ({ ...f, rating: n }))}>
                    <Text style={{ fontSize: 22, color: n <= reviewForm.rating ? colors.accent : colors.border }}>★</Text>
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

          {reviews.length === 0 ? (
            <Text style={{ color: colors.muted, fontSize: 13 }}>
              {token ? "No reviews yet. Be the first to review this product." : "No reviews yet. Sign in to leave the first review."}
            </Text>
          ) : (
            reviews.map((r) => (
              <View
                key={r.id}
                style={{
                  paddingVertical: 12,
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                }}
              >
                <Text style={{ fontWeight: "700", color: colors.text }}>{r.title || r.customer_name || r.user_name || "Customer"}</Text>
                <Text style={{ color: colors.accent, fontSize: 12, marginTop: 2 }}>{"★".repeat(r.rating)}</Text>
                {r.body ? <Text style={{ color: colors.muted, marginTop: 6, lineHeight: 18, fontSize: 13 }}>{r.body}</Text> : null}
              </View>
            ))
          )}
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
            <Text style={{ color: colors.muted, fontSize: 14 }}>{qty} {qty === 1 ? "piece" : "pieces"}</Text>
            <Text style={{ color: colors.text, fontSize: 17, fontWeight: "700" }}>
              {formatProductPrice(Number(product.price) * qty, product.currency_code)}
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <TouchableOpacity
              onPress={() => void handleAdd(false)}
              disabled={addBusy}
              style={tintButtonStyle(colors, { flex: 1, paddingHorizontal: 8, opacity: addBusy ? 0.5 : 1 })}
            >
              <Text numberOfLines={1} style={[primaryButtonTextStyle(colors), { color: colors.text }]}>Add to cart</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => void handleAdd(true)}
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
