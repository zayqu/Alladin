import React from "react";
import BannerCarousel from "@/components/shop/BannerCarousel.jsx";

export default function HomeHeroBanners({ banners }) {
  if (!banners?.length) return null;
  return <BannerCarousel banners={banners} className="-mx-4 sm:mx-0 px-4 sm:px-0" />;
}
