import React from "react";
import BannerCarousel from "./BannerCarousel";

export default function HomeHeroBanner({ banners, colors, navigation, screenWidth }) {
  if (!banners?.length) return null;
  return (
    <BannerCarousel
      banners={banners}
      colors={colors}
      navigation={navigation}
      screenWidth={screenWidth}
      style={{ marginTop: 8, marginBottom: 24 }}
    />
  );
}
