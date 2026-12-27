import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import { Text } from "../Text";
import RemoteImage from "../RemoteImage";
import { categoryImageUrl } from "../../utils/catalogueMedia";
import { RADIUS } from "../../theme/ui";

/** Wide card: name and number of products on the left, photo on the right. White in dark mode too, like the photos. */
export default function CategoryTile({ category, colors, onPress, width }) {
  const src = categoryImageUrl(category);
  const count = Number(category.product_count) || 0;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={category.name}
      style={{ width, height: 148, flexDirection: "row", borderRadius: RADIUS.lg, overflow: "hidden", backgroundColor: PHOTO_SURFACE.bg }}
    >
      <View style={{ flex: 1, justifyContent: "space-between", paddingVertical: 18, paddingLeft: 18 }}>
        <View>
          <Text style={{ color: PHOTO_SURFACE.text, fontSize: 21, lineHeight: 25, fontWeight: "700" }} numberOfLines={2}>
            {category.name}
          </Text>
          {count > 0 ? <Text style={{ marginTop: 3, color: PHOTO_SURFACE.muted, fontSize: 14 }}>{count} {count === 1 ? "product" : "products"}</Text> : null}
        </View>
        <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent }}>
          <Ionicons name="arrow-forward" size={18} color={colors.btnOnPrimary} />
        </View>
      </View>
      {src ? <RemoteImage uri={src} width={148} resizeMode="contain" containerStyle={{ width: 148, height: 148 }} /> : null}
    </TouchableOpacity>
  );
}
