import React from "react";
import { ScrollView, View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import RemoteImage from "../RemoteImage";
import { useAppTheme } from "../../hooks/useAppTheme";

function normalizeImageUrl(row) {
  if (!row) return null;
  if (typeof row === "string") return row;
  return row.url ?? row.image_url ?? row.path ?? null;
}

export function productGalleryUris(product) {
  const fromImages = (product?.images ?? []).map(normalizeImageUrl).filter(Boolean);
  if (fromImages.length) return fromImages;
  if (product?.primary_image) return [product.primary_image];
  return [];
}

/** Compact swipeable gallery for product grid cards. */
export default function ProductCardGallery({ product, width, accessibilityLabel }) {
  const { colors } = useAppTheme();
  const galleryUris = React.useMemo(() => productGalleryUris(product), [product]);
  const [index, setIndex] = React.useState(0);
  const scrollRef = React.useRef(null);
  const galleryKey = galleryUris.join("|");

  React.useEffect(() => {
    setIndex(0);
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [galleryKey]);

  if (!galleryUris.length) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bgMuted ?? colors.bg }}>
        <Ionicons name="cube-outline" size={40} color={colors.muted} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        onMomentumScrollEnd={(e) => {
          const x = e.nativeEvent.contentOffset.x;
          const idx = width > 0 ? Math.round(x / width) : 0;
          setIndex(Math.min(Math.max(0, idx), galleryUris.length - 1));
        }}
      >
        {galleryUris.map((uri, i) => (
          <View key={`${uri}-${i}`} style={{ width, aspectRatio: 1, backgroundColor: PHOTO_SURFACE.bg }}>
            <RemoteImage uri={uri} width={200} resizeMode="contain" containerStyle={{ flex: 1 }} accessibilityLabel={accessibilityLabel} />
          </View>
        ))}
      </ScrollView>
      {galleryUris.length > 1 ? (
        <View
          pointerEvents="none"
          style={{
            ...StyleSheet.absoluteFillObject,
            top: undefined,
            height: 20,
            bottom: 6,
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "flex-end",
            gap: 4,
          }}
        >
          {galleryUris.map((_, i) => (
            <View
              key={`dot-${i}`}
              style={{
                width: i === index ? 6 : 5,
                height: i === index ? 6 : 5,
                borderRadius: 3,
                backgroundColor: i === index ? colors.accent : colors.border,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
