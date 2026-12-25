import React from "react";
import { Image, ScrollView, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text } from "../Text";
import { brandLogoUrl } from "../../utils/catalogueMedia";
import { sameId } from "../../utils/sameId";

export default function BrandChipRow({ brands, colors, activeBrandId, activeBrandSlug, onSelectAll, onSelectBrand }) {
  if (!brands?.length) return null;

  const isAll = !activeBrandId && !activeBrandSlug;

  return (
    <View style={{ marginBottom: 4 }}>
      <Text style={{ fontSize: 11, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
        Brands
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
        <TouchableOpacity
          onPress={onSelectAll}
          style={[
            chipStyle(colors),
            isAll && { borderColor: colors.accent, backgroundColor: colors.accentSoft ?? `${colors.accent}18` },
          ]}
        >
          <Text style={{ color: isAll ? colors.accent : colors.text, fontWeight: "700", fontSize: 12 }}>All</Text>
        </TouchableOpacity>
        {brands.slice(0, 16).map((b) => {
          const active = sameId(activeBrandId, b.id) || activeBrandSlug === b.slug;
          const logo = brandLogoUrl(b);
          return (
            <TouchableOpacity
              key={b.id}
              onPress={() => onSelectBrand(b)}
              style={[
                chipStyle(colors),
                { flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 12 },
                active && { borderColor: colors.accent, backgroundColor: colors.accentSoft ?? `${colors.accent}18` },
              ]}
            >
              {logo ? (
                <Image source={{ uri: logo }} style={{ width: 20, height: 20 }} resizeMode="contain" />
              ) : (
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.accentSoft ?? `${colors.accent}22`, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ fontSize: 10, fontWeight: "800", color: colors.accent }}>{(b.name || "?").charAt(0)}</Text>
                </View>
              )}
              <Text style={{ color: active ? colors.accent : colors.text, fontWeight: "600", fontSize: 12 }} numberOfLines={1}>
                {b.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

function chipStyle(colors) {
  return {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
  };
}
