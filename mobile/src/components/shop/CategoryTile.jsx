import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import RemoteImage from "../RemoteImage";
import { categoryImageUrl } from "../../utils/catalogueMedia";
import { RADIUS } from "../../theme/ui";

/** Photo, name and how many products: the same look as a product card. */
export default function CategoryTile({ category, colors, onPress, width }) {
  const src = categoryImageUrl(category);
  const count = Number(category.product_count) || 0;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={category.name} style={{ width }}>
      <View style={{ aspectRatio: 1, borderRadius: RADIUS.md, overflow: "hidden", backgroundColor: colors.bgElevated }}>
        {src ? (
          <RemoteImage uri={src} resizeMode="contain" containerStyle={{ flex: 1 }} />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="grid-outline" size={32} color={colors.muted} />
          </View>
        )}
      </View>
      <Text style={{ marginTop: 8, color: colors.text, fontSize: 14, lineHeight: 19, fontWeight: "600" }} numberOfLines={2}>
        {category.name}
      </Text>
      {count > 0 ? <Text style={{ marginTop: 1, color: colors.muted, fontSize: 12 }}>{count} {count === 1 ? "product" : "products"}</Text> : null}
    </TouchableOpacity>
  );
}
