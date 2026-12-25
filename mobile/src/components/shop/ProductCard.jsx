import React from "react";
import { Text, TouchableOpacity, View, StyleSheet, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { navigateToCheckout, navigateToLogin } from "../../navigation/getRootNavigation";
import ProductCardGallery from "./ProductCardGallery";
import ProductQuickViewModal from "./ProductQuickViewModal";
import { useAppTheme } from "../../hooks/useAppTheme";
import ProductPrice from "./ProductPrice";
import { useCartStore } from "../../stores/cartStore";
import { useCurrencyStore } from "../../stores/currencyStore";
import { useUserStore } from "../../stores/userStore";
import { useWishlistStore } from "../../stores/wishlistStore";
import { useToastStore } from "../../stores/toastStore";
import { hapticSuccess } from "../../utils/haptics";
import http from "../../api/http";
import { canOrderMinimum, isOutOfStock, minimumOrderQuantity } from "@shared/productStock.js";
import { productGridCardWidth, imageOverlayStyle, RADIUS } from "../../theme/ui";

/**
 * Grid product card — add to cart and buy always visible when in stock.
 */
export default function ProductCard({
  product,
  onPress,
  onAdd,
  onBuy,
  adding = false,
  style,
  width,
  enableQuickView = true,
  browseOnly = false,
}) {
  const navigation = useNavigation();
  const { width: screenWidth } = useWindowDimensions();
  const { colors } = useAppTheme();
  const token = useUserStore((s) => s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const notifyWishlistToggle = useWishlistStore((s) => s.notifyToggle);
  const addItem = useCartStore((s) => s.addItem);
  const ensureItem = useCartStore((s) => s.ensureItem);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const [busy, setBusy] = React.useState(false);
  const [wishlistBusy, setWishlistBusy] = React.useState(false);
  const [quickOpen, setQuickOpen] = React.useState(false);
  const outOfStock = !canOrderMinimum(product) || isOutOfStock(product);
  const minimum = minimumOrderQuantity(product);
  const needsQuantity = minimum > 1;
  const isAdding = adding || busy;
  const wishlisted = wishlistItems.some((i) => (i.product_id ?? i.id) === product.id);
  const cardWidth = width ?? productGridCardWidth(screenWidth);
  const compactActions = cardWidth < 168;

  const runAdd = async (goCart) => {
    if (outOfStock) return;
    if (goCart && onBuy) {
      await onBuy();
      return;
    }
    if (!goCart && onAdd) {
      await onAdd();
      return;
    }
    setBusy(true);
    try {
      if (!(await (goCart ? ensureItem : addItem)(product.id, minimum, selectedCurrencyId))) return;
      if (goCart) {
        navigateToCheckout(navigation);
        return;
      }
      useToastStore.getState().show("Added to cart");
      void hapticSuccess();
    } finally {
      setBusy(false);
    }
  };

  const handleWishlist = async () => {
    if (!token) {
      navigateToLogin(navigation);
      return;
    }
    if (wishlistBusy) return;
    setWishlistBusy(true);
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
    } catch {
      useToastStore.getState().show("Could not update wishlist");
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <>
      <View
        style={[
          {
            width: cardWidth,
            backgroundColor: colors.bgElevated,
            borderRadius: RADIUS.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.border,
            overflow: "hidden",
          },
          style,
        ]}
      >
        <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
          <View style={{ aspectRatio: 1, backgroundColor: colors.bgMuted ?? colors.bg }}>
            <ProductCardGallery product={product} width={cardWidth} accessibilityLabel={product.name} />
            {!browseOnly && outOfStock ? (
              <View
                style={{
                  position: "absolute",
                  top: 8,
                  left: 8,
                  backgroundColor: colors.secondary,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: RADIUS.sm,
                }}
              >
                <Text style={{ color: colors.onBrand, fontSize: 9, fontWeight: "700", textTransform: "uppercase" }}>
                  Sold out
                </Text>
              </View>
            ) : null}
            {!browseOnly ? <TouchableOpacity
              onPress={(e) => {
                e?.stopPropagation?.();
                void handleWishlist();
              }}
              disabled={wishlistBusy}
              style={imageOverlayStyle(colors, {
                position: "absolute",
                top: 8,
                right: 8,
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
                opacity: wishlistBusy ? 0.6 : 1,
              })}
              accessibilityLabel={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Ionicons name={wishlisted ? "heart" : "heart-outline"} size={18} color={wishlisted ? "#ef4444" : colors.text} />
            </TouchableOpacity> : null}
            {enableQuickView && !browseOnly && !needsQuantity ? (
              <TouchableOpacity
                onPress={(e) => {
                  e?.stopPropagation?.();
                  setQuickOpen(true);
                }}
                style={imageOverlayStyle(colors, {
                  position: "absolute",
                  bottom: 8,
                  right: 8,
                  borderRadius: RADIUS.sm,
                  paddingHorizontal: 8,
                  paddingVertical: 5,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                })}
                accessibilityLabel={`Quick view ${product.name}`}
              >
                <Ionicons name="eye-outline" size={14} color={colors.text} />
                <Text style={{ fontSize: 10, fontWeight: "700", color: colors.text }}>Quick view</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={{ padding: 10 }}>
            {(product.category_name || product.brand_name) ? (
              <Text style={{ color: colors.caption ?? colors.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.4 }} numberOfLines={1}>
                {product.category_name || product.brand_name}
              </Text>
            ) : null}
            <Text style={{ fontWeight: "600", color: colors.text, fontSize: 13, marginTop: 4 }} numberOfLines={2}>
              {product.name}
            </Text>
            {!browseOnly ? <ProductPrice product={product} /> : null}
            {!browseOnly && needsQuantity ? <Text style={{ color: colors.muted, fontSize: 11 }}>Minimum {minimum} units</Text> : null}
          </View>
        </TouchableOpacity>
        {!browseOnly ? <View
          style={{
            flexDirection: "row",
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
          }}
        >
          <TouchableOpacity
            onPress={() => void runAdd(false)}
            disabled={isAdding || outOfStock}
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: "center",
              borderRightWidth: StyleSheet.hairlineWidth,
              borderRightColor: colors.border,
              backgroundColor: colors.bgElevated,
              opacity: outOfStock ? 0.45 : isAdding ? 0.6 : 1,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: "700", fontSize: 11 }} numberOfLines={1}>
              {outOfStock ? "Sold out" : isAdding ? "Adding…" : compactActions ? "Add" : "Add to cart"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => void runAdd(true)}
            disabled={isAdding || outOfStock}
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: "center",
              backgroundColor: colors.accent,
              opacity: outOfStock ? 0.45 : isAdding ? 0.6 : 1,
            }}
          >
            <Text style={{ color: colors.btnOnPrimary, fontWeight: "800", fontSize: 11 }} numberOfLines={1}>
              {compactActions ? "Buy" : "Buy now"}
            </Text>
          </TouchableOpacity>
        </View> : null}
      </View>

      {enableQuickView && !browseOnly && !needsQuantity ? (
        <ProductQuickViewModal
          visible={quickOpen}
          product={product}
          onClose={() => setQuickOpen(false)}
          onOpenDetail={onPress}
        />
      ) : null}
    </>
  );
}
