import React from "react";
import { AccessibilityInfo, FlatList, Image, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text } from "../Text";
import RemoteImage from "../RemoteImage";
import { handleBannerPress } from "../../utils/bannerLink";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";

const GAP = 10;
const AUTO_MS = 5000;
const SCROLL_MS = 400;

/** The words sit on a solid area and never on the photo, so both can always be seen. */
function HeroSlide({ banner, colors, width }) {
  const uri = resolveMediaUrl(banner.image_url);
  const [whole, setWhole] = React.useState(true);
  React.useEffect(() => {
    if (uri) Image.getSize(uri, (w, h) => setWhole(w < h * 1.25), () => {});
  }, [uri]);

  return (
    <View style={{ width, minHeight: 200, borderRadius: 14, overflow: "hidden", flexDirection: "row", backgroundColor: "#1a1712" }}>
      <View style={{ flex: 1.3, padding: 16, justifyContent: "center", alignItems: "flex-start" }}>
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 20, lineHeight: 25 }}>{banner.title || "Promotion"}</Text>
        {banner.subtitle?.trim() ? (
          <Text style={{ color: "rgba(255,255,255,0.85)", marginTop: 8, fontSize: 13, lineHeight: 18 }} numberOfLines={5}>{banner.subtitle.trim()}</Text>
        ) : null}
        {banner.button_label?.trim() && banner.link_url?.trim() ? (
          <View style={primaryButtonStyle(colors, { marginTop: 14, paddingVertical: 10, paddingHorizontal: 16 })}>
            <Text style={[primaryButtonTextStyle(colors), { fontSize: 15 }]}>{banner.button_label.trim()}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, padding: whole ? 6 : 0, backgroundColor: PHOTO_SURFACE.bg }}>
        {uri ? <RemoteImage uri={uri} resizeMode={whole ? "contain" : "cover"} containerStyle={{ flex: 1, backgroundColor: PHOTO_SURFACE.bg }} accessibilityLabel={banner.title} /> : null}
      </View>
    </View>
  );
}

function StripSlide({ banner, colors, width }) {
  const href = banner.link_url?.trim();

  return (
    <View
      style={{
        width,
        height: 120,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: colors.bgMuted ?? colors.bg,
      }}
    >
      {banner.image_url ? (
        <RemoteImage uri={banner.image_url} containerStyle={{ ...StyleSheet.absoluteFillObject }} accessibilityLabel={banner.title} />
      ) : null}
      <View
        style={{
          ...StyleSheet.absoluteFillObject,
          backgroundColor: "rgba(0,0,0,0.45)",
          justifyContent: "center",
          paddingHorizontal: 20,
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15, lineHeight: 20 }} numberOfLines={1}>
          {banner.title || "Promotion"}
        </Text>
        {banner.subtitle?.trim() ? (
          <Text style={{ color: "rgba(255,255,255,0.9)", marginTop: 2, fontSize: 12, lineHeight: 16 }} numberOfLines={1}>
            {banner.subtitle.trim()}
          </Text>
        ) : null}
        {banner.button_label?.trim() && href ? (
          <View
            style={{
              alignSelf: "flex-start",
              marginTop: 10,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 10,
              backgroundColor: "rgba(255,255,255,0.2)",
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>{banner.button_label.trim()}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function CarouselSlide({ banner, colors, navigation, width, compact }) {
  const inner = compact ? <StripSlide banner={banner} colors={colors} width={width} /> : <HeroSlide banner={banner} colors={colors} width={width} />;
  if (!banner.link_url?.trim()) return inner;
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={() => handleBannerPress(banner, navigation)}>
      {inner}
    </TouchableOpacity>
  );
}

export default function BannerCarousel({ banners, colors, navigation, screenWidth, style, compact = false }) {
  const listRef = React.useRef(null);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const pausedRef = React.useRef(false);
  const indexRef = React.useRef(0);
  const resetTimerRef = React.useRef(null);

  const slideWidth = screenWidth - 32;
  const stride = slideWidth + GAP;
  const loopData = banners.length > 1 ? [...banners, ...banners] : banners;

  const advance = React.useCallback(() => {
    if (banners.length <= 1) return;

    const next = indexRef.current + 1;
    listRef.current?.scrollToOffset({ offset: next * stride, animated: true });
    indexRef.current = next;
    setActiveIndex(next % banners.length);

    if (next >= banners.length) {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
        indexRef.current = 0;
        setActiveIndex(0);
      }, SCROLL_MS);
    }
  }, [banners.length, stride]);

  // People who turned moving screens off move the banners themselves.
  const [still, setStill] = React.useState(false);
  React.useEffect(() => { void AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {}); }, []);

  React.useEffect(() => {
    if (banners.length <= 1 || still) return undefined;

    const id = setInterval(() => {
      if (pausedRef.current) return;
      advance();
    }, AUTO_MS);

    return () => clearInterval(id);
  }, [advance, still, banners.length]);

  React.useEffect(
    () => () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    },
    []
  );

  if (!banners?.length) return null;

  return (
    <View style={style}>
      <FlatList
        ref={listRef}
        data={loopData}
        keyExtractor={(item, i) => `${item.id}-${i}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={stride}
        snapToAlignment="start"
        disableIntervalMomentum
        scrollEnabled={banners.length > 1}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        onScrollBeginDrag={() => {
          pausedRef.current = true;
        }}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / stride);
          const normalized = idx % banners.length;
          indexRef.current = idx;
          setActiveIndex(normalized);

          if (idx >= banners.length) {
            if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
            resetTimerRef.current = setTimeout(() => {
              listRef.current?.scrollToOffset({ offset: normalized * stride, animated: false });
              indexRef.current = normalized;
            }, 0);
          }

          pausedRef.current = false;
        }}
        getItemLayout={(_, index) => ({
          length: stride,
          offset: stride * index,
          index,
        })}
        renderItem={({ item }) => (
          <CarouselSlide
            banner={item}
            colors={colors}
            navigation={navigation}
            width={slideWidth}
            compact={compact}
          />
        )}
      />

      {banners.length > 1 ? (
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 10 }}>
          {banners.map((b, i) => (
            <TouchableOpacity
              key={b.id}
              onPress={() => {
                listRef.current?.scrollToOffset({ offset: i * stride, animated: true });
                indexRef.current = i;
                setActiveIndex(i);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              accessibilityRole="button"
              accessibilityLabel={`Go to banner ${i + 1}`}
            >
              <View
                style={{
                  width: i === activeIndex ? 18 : 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: i === activeIndex ? colors.accent : colors.border,
                }}
              />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}
