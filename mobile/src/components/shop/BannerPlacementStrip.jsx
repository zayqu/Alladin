import React from "react";
import { ScrollView, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text } from "../Text";
import RemoteImage from "../RemoteImage";
import BannerCarousel from "./BannerCarousel";
import { handleBannerPress } from "../../utils/bannerLink";

function CompactBanner({ banner, colors, navigation }) {
  const href = banner.link_url?.trim();
  const inner = (
    <View
      style={{
        width: 220,
        flexDirection: "row",
        alignItems: "center",
        borderRadius: 10,
        overflow: "hidden",
        backgroundColor: colors.bgElevated,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
      }}
    >
      {banner.image_url ? (
        <View style={{ width: 72, height: 52 }}>
          <RemoteImage uri={banner.image_url} containerStyle={{ flex: 1 }} accessibilityLabel={banner.title} />
        </View>
      ) : null}
      <View style={{ flex: 1, paddingHorizontal: 10, paddingVertical: 8 }}>
        <Text style={{ color: colors.text, fontWeight: "700", fontSize: 12 }} numberOfLines={2}>
          {banner.title || "Promotion"}
        </Text>
        {banner.button_label?.trim() && href ? (
          <Text style={{ color: colors.accent, fontSize: 10, fontWeight: "700", marginTop: 4 }}>
            {banner.button_label} →
          </Text>
        ) : null}
      </View>
    </View>
  );

  if (!href) return inner;
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={() => handleBannerPress(banner, navigation)}>
      {inner}
    </TouchableOpacity>
  );
}

export default function BannerPlacementStrip({ banners, variant = "wide", colors, navigation, screenWidth, style }) {
  if (!banners?.length) return null;

  if (variant === "wide") {
    return (
      <BannerCarousel
        banners={banners}
        colors={colors}
        navigation={navigation}
        screenWidth={screenWidth}
        style={style}
        compact
      />
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={style}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
    >
      {banners.map((b) => (
        <CompactBanner key={b.id} banner={b} colors={colors} navigation={navigation} />
      ))}
    </ScrollView>
  );
}
