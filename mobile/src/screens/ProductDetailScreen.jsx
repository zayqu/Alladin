import React from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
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
import { navigateToCheckout, navigateToLogin } from "../navigation/getRootNavigation";
import { canOrderMinimum, minimumOrderQuantity, stockQuantity } from "@shared/productStock.js";
import {
  panelStyle,
  primaryButtonStyle,
  primaryButtonTextStyle,
  productGridCardWidth,
  qtyBtnStyle,
  qtyControlStyle,
  inputStyle,
} from "../theme/ui";

function normalizeImageUrl(row) {
  if (!row) return null;
  return row.url ?? row.image_url ?? row.path ?? null;
}

function PurchasePanel({ product, qty, setQty, inStock, stockQty, minimum, colors }) {
  return (
    <>
      <View style={{ marginTop: 12, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }}>
        <ProductPrice product={product} size="lg" />
        <Text
          style={{
            marginTop: 8,
            fontSize: 12,
            fontWeight: "600",
            color: inStock ? "#16a34a" : colors.dangerText,
          }}
        >
          {inStock ? (stockQty === null ? "In stock" : `${stockQty} in stock`) : stockQty === 0 ? "Out of stock" : "Insufficient stock for minimum order"}
        </Text>
        {minimum > 1 ? <Text style={{ color: colors.muted, marginTop: 4 }}>Minimum order: {minimum} units</Text> : null}
      </View>

      {inStock ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: colors.text }}>Qty</Text>
          <View style={qtyControlStyle(colors)}>
            <TouchableOpacity onPress={() => setQty(Math.max(minimum, qty - 1))} style={qtyBtnStyle()}>
              <Text style={{ fontSize: 18, fontWeight: "600", color: colors.text }}>−</Text>
            </TouchableOpacity>
            <Text style={{ width: 32, textAlign: "center", fontWeight: "700", color: colors.text }}>{qty}</Text>
            <TouchableOpacity
              onPress={() => setQty(Math.min(stockQty ?? qty + 1, qty + 1))}
              style={qtyBtnStyle()}
            >
              <Text style={{ fontSize: 18, fontWeight: "600", color: colors.text }}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </>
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
  const [requestedQty, setQty] = React.useState(1);
  const minimum = minimumOrderQuantity(product);
  const qty = Math.max(minimum, requestedQty);
  const inStock = canOrderMinimum(product);
  const [addBusy, setAddBusy] = React.useState(false);
  const [showReviewForm, setShowReviewForm] = React.useState(false);
  const [reviewForm, setReviewForm] = React.useState({ rating: 5, title: "", body: "" });
  const [submittingReview, setSubmittingReview] = React.useState(false);

  const galleryScrollRef = React.useRef(null);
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
        setLoadError(error.response?.status !== 404);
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
  }, [idOrSlug]);

  const galleryUris = React.useMemo(() => {
    const fromGallery = images.map(normalizeImageUrl).filter(Boolean);
    if (fromGallery.length) return fromGallery;
    const primary = product?.primary_image;
    return primary ? [primary] : [];
  }, [images, product]);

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
    setAddBusy(true);
    try {
      if (!(await (goCart ? ensureItem : addItem)(product.id, qty, selectedCurrencyId))) return;
      if (!goCart) useToastStore.getState().show("Added to cart");
      void hapticSuccess();
      if (goCart) navigateToCheckout(navigation);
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

  if (!product) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, justifyContent: "center", padding: 24 }} edges={["bottom", "left", "right"]}>
        <Text accessibilityLiveRegion="polite" style={{ color: colors.text, textAlign: "center", marginBottom: 16 }}>
          {loadError ? "Couldn’t verify this product’s price and availability." : "Product not found."}
        </Text>
        <TouchableOpacity
          onPress={() => loadError ? setLoadAttempt((attempt) => attempt + 1) : navigation.goBack()}
          style={primaryButtonStyle(colors, { alignSelf: "center" })}
        >
          <Text style={primaryButtonTextStyle(colors)}>{loadError ? "Retry" : "Go back"}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const stockQty = stockQuantity(product);
  const stickyBottom = Math.max(insets.bottom, 8);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: inStock ? 100 + stickyBottom : 40 }}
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
            <Ionicons name={wishlisted ? "heart" : "heart-outline"} size={22} color={wishlisted ? "#ef4444" : colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => void shareProduct()} style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: 8 }}>
            <Ionicons name="share-outline" size={20} color={colors.accent} />
            <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 13 }}>Share</Text>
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

        {product.brand_name ? (
          <Text style={{ fontSize: 11, fontWeight: "600", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.5 }}>
            {product.brand_name}
          </Text>
        ) : null}
        <Text style={{ fontSize: 22, fontWeight: "700", color: colors.text, marginTop: 6, lineHeight: 28 }}>{product.name}</Text>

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

        {/* Purchase actions at top — before description */}
        <PurchasePanel
          product={product}
          qty={qty}
          setQty={setQty}
          inStock={inStock}
          stockQty={stockQty}
          minimum={minimum}
          colors={colors}
        />

        {product.description ? (
          <View style={{ marginTop: 20 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
              Description
            </Text>
            <Text style={{ color: colors.text, lineHeight: 22, fontSize: 14 }}>{product.description}</Text>
          </View>
        ) : null}

        <View style={[panelStyle(colors, { marginTop: 24, padding: 14 })]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>Reviews</Text>
            {token ? (
              <TouchableOpacity onPress={() => setShowReviewForm((v) => !v)}>
                <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 13 }}>
                  {showReviewForm ? "Cancel" : "Write a review"}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => navigateToLogin(navigation)}>
                <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 13 }}>Sign in to review</Text>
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
            <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginBottom: 12 }}>You may also like</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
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
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: stickyBottom,
            backgroundColor: colors.bgElevated,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <View style={{ minWidth: 72 }}>
            <ProductPrice product={product} />
          </View>
          <TouchableOpacity
            onPress={() => void handleAdd(false)}
            disabled={addBusy}
            style={primaryButtonStyle(colors, { flex: 1, paddingVertical: 12, paddingHorizontal: 6, opacity: addBusy ? 0.5 : 1 })}
          >
            <Text numberOfLines={1} style={[primaryButtonTextStyle(colors), { fontSize: 13 }]}>{addBusy ? "Adding…" : "Add to cart"}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void handleAdd(true)}
            disabled={addBusy}
            style={[primaryButtonStyle(colors, { flex: 1, paddingVertical: 12, opacity: addBusy ? 0.5 : 1, backgroundColor: colors.secondary })]}
          >
            <Text style={[primaryButtonTextStyle(colors), { fontSize: 13, color: colors.onBrand }]}>Buy now</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => void handleWishlist()} style={{ padding: 10 }}>
            <Ionicons name={wishlisted ? "heart" : "heart-outline"} size={22} color={wishlisted ? "#ef4444" : colors.accent} />
          </TouchableOpacity>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
