import React from "react";
import { TouchableOpacity, View, useWindowDimensions } from "react-native";
import { Text } from "../Text";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { navigateToLogin } from "../../navigation/getRootNavigation";
import ProductCardGallery from "./ProductCardGallery";
import { useAppTheme } from "../../hooks/useAppTheme";
import ProductPrice from "./ProductPrice";
import { useUserStore } from "../../stores/userStore";
import { useWishlistStore } from "../../stores/wishlistStore";
import { useToastStore } from "../../stores/toastStore";
import { hapticSuccess } from "../../utils/haptics";
import http from "../../api/http";
import { productColors } from "@shared/productColors.js";
import { canOrderMinimum, isOutOfStock, minimumOrderQuantity } from "@shared/productStock.js";
import { productGridCardWidth, imageOverlayStyle, RADIUS } from "../../theme/ui";

/** Grid product card: photo, name, price, minimum order. Quantity and buying are on the product page. */
export default function ProductCard({ product, onPress, style, width, browseOnly = false }) {
  const navigation = useNavigation();
  const { width: screenWidth } = useWindowDimensions();
  const { colors } = useAppTheme();
  const token = useUserStore((s) => s.token);
  const wishlistItems = useWishlistStore((s) => s.items);
  const notifyWishlistToggle = useWishlistStore((s) => s.notifyToggle);
  const [wishlistBusy, setWishlistBusy] = React.useState(false);
  const outOfStock = !canOrderMinimum(product) || isOutOfStock(product);
  const minimum = minimumOrderQuantity(product);
  const colorCount = productColors(product.images).length;
  const wishlisted = wishlistItems.some((i) => (i.product_id ?? i.id) === product.id);
  const cardWidth = width ?? productGridCardWidth(screenWidth);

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
    <View style={[{ width: cardWidth }, style]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={product.name}>
        <View style={{ aspectRatio: 1, borderRadius: RADIUS.md, overflow: "hidden", backgroundColor: colors.bgElevated }}>
          <ProductCardGallery product={product} width={cardWidth} accessibilityLabel={product.name} />
          {!browseOnly && outOfStock ? (
            <View
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                backgroundColor: colors.secondary,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: RADIUS.sm,
              }}
            >
              <Text style={{ color: colors.onBrand, fontSize: 11, fontWeight: "600" }}>Sold out</Text>
            </View>
          ) : null}
          {!browseOnly ? (
            <TouchableOpacity
              onPress={(e) => {
                e?.stopPropagation?.();
                void handleWishlist();
              }}
              disabled={wishlistBusy}
              hitSlop={6}
              style={imageOverlayStyle(colors, {
                position: "absolute",
                top: 8,
                right: 8,
                width: 34,
                height: 34,
                borderRadius: 17,
                alignItems: "center",
                justifyContent: "center",
                opacity: wishlistBusy ? 0.6 : 1,
              })}
              accessibilityLabel={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            >
              <Ionicons name={wishlisted ? "heart" : "heart-outline"} size={18} color={wishlisted ? colors.sale : colors.text} />
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={{ paddingTop: 8, paddingBottom: 6, gap: 2 }}>
          <Text style={{ color: colors.text, fontSize: 14, lineHeight: 19 }} numberOfLines={2}>
            {product.name}
          </Text>
          <ProductPrice product={product} />
          {colorCount > 1 ? <Text style={{ color: colors.muted, fontSize: 12 }}>{colorCount} colours</Text> : null}
          {minimum > 1 ? <Text style={{ color: colors.muted, fontSize: 12 }}>Min. order {minimum}</Text> : null}
        </View>
      </TouchableOpacity>
    </View>
  );
}
