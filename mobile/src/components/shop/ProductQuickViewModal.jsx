import React from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { navigateToCheckout } from "../../navigation/getRootNavigation";
import ProductCardGallery from "./ProductCardGallery";
import { useAppTheme } from "../../hooks/useAppTheme";
import ProductPrice from "./ProductPrice";
import { useCartStore } from "../../stores/cartStore";
import { useCurrencyStore } from "../../stores/currencyStore";
import { useToastStore } from "../../stores/toastStore";
import { hapticSuccess } from "../../utils/haptics";
import { isOutOfStock } from "@shared/productStock.js";
import { primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";

export default function ProductQuickViewModal({ visible, product, onClose, onOpenDetail }) {
  const navigation = useNavigation();
  const { width: windowWidth } = useWindowDimensions();
  const imageWidth = Math.min(windowWidth - 32, 400);
  const { colors } = useAppTheme();
  const addItem = useCartStore((s) => s.addItem);
  const ensureItem = useCartStore((s) => s.ensureItem);
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const [adding, setAdding] = React.useState(false);

  if (!product) return null;

  const outOfStock = isOutOfStock(product);

  const handleAdd = async (goCart) => {
    if (outOfStock) return;
    setAdding(true);
    try {
      if (!(await (goCart ? ensureItem : addItem)(product.id, 1, selectedCurrencyId))) return;
      void hapticSuccess();
      if (goCart) {
        onClose();
        navigateToCheckout(navigation);
      } else {
        useToastStore.getState().show("Added to cart");
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>

          <View style={[styles.imageWrap, { backgroundColor: colors.bgMuted ?? colors.bg, width: imageWidth, alignSelf: "center" }]}>
            <ProductCardGallery product={product} width={imageWidth} accessibilityLabel={product.name} />
          </View>

          <View style={{ padding: 16, gap: 8 }}>
            {(product.category_name || product.brand_name) ? (
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors.caption ?? colors.muted, textTransform: "uppercase" }}>
                {product.category_name || product.brand_name}
              </Text>
            ) : null}
            <Text style={{ fontSize: 17, fontWeight: "700", color: colors.text, lineHeight: 22, paddingRight: 28 }}>{product.name}</Text>
            <ProductPrice product={product} size="lg" />
            <Text style={{ fontSize: 12, fontWeight: "600", color: outOfStock ? colors.dangerText : "#16a34a" }}>
              {outOfStock ? "Out of stock" : "In stock"}
            </Text>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              <TouchableOpacity
                onPress={() => void handleAdd(false)}
                disabled={adding || outOfStock}
                style={primaryButtonStyle(colors, { flex: 1, opacity: adding || outOfStock ? 0.5 : 1 })}
              >
                {adding ? (
                  <ActivityIndicator color={colors.btnOnPrimary ?? "#fff"} size="small" />
                ) : (
                  <Text style={primaryButtonTextStyle(colors)}>{outOfStock ? "Sold out" : "Add to cart"}</Text>
                )}
              </TouchableOpacity>
              {!outOfStock ? (
                <TouchableOpacity
                  onPress={() => void handleAdd(true)}
                  disabled={adding}
                  style={[primaryButtonStyle(colors, { flex: 1, backgroundColor: colors.secondary, opacity: adding ? 0.5 : 1 })]}
                >
                  <Text style={[primaryButtonTextStyle(colors), { color: colors.onBrand }]}>Buy now</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {onOpenDetail ? (
              <TouchableOpacity
                onPress={() => {
                  onClose();
                  onOpenDetail();
                }}
                style={{ paddingVertical: 10, alignItems: "center" }}
              >
                <Text style={{ color: colors.accent, fontWeight: "700", fontSize: 13 }}>View full details →</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    maxHeight: "88%",
    overflow: "hidden",
  },
  closeBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 2,
    padding: 6,
  },
  imageWrap: {
    width: "100%",
    aspectRatio: 1,
    maxHeight: 280,
  },
});
