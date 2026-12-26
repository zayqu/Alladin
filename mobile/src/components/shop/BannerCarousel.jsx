import React from "react";
import { FlatList, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text } from "../Text";
import RemoteImage from "../RemoteImage";
import { handleBannerPress } from "../../utils/bannerLink";

const GAP = 10;
const AUTO_MS = 5000;
const SCROLL_MS = 400;

function CarouselSlide({ banner, colors, navigation, width, compact }) {
  const href = banner.link_url?.trim();
  const height = compact ? 120 : Math.min(320, Math.round(width * 0.68));

  const inner = (
    <View
      style={{
        width,
        height,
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
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: compact ? 15 : 24, lineHeight: compact ? 20 : 29 }} numberOfLines={compact ? 1 : 3}>
          {banner.title || "Promotion"}
        </Text>
        {banner.subtitle?.trim() ? (
          <Text style={{ color: "rgba(255,255,255,0.9)", marginTop: compact ? 2 : 8, fontSize: compact ? 12 : 15, lineHeight: compact ? 16 : 20 }} numberOfLines={compact ? 1 : 2}>
            {banner.subtitle.trim()}
          </Text>
        ) : null}
        {banner.button_label?.trim() && href ? (
          <View
            style={{
              alignSelf: "flex-start",
              marginTop: compact ? 10 : 16,
              paddingHorizontal: compact ? 12 : 18,
              paddingVertical: compact ? 7 : 12,
              borderRadius: 10,
              backgroundColor: compact ? "rgba(255,255,255,0.2)" : colors.accent,
            }}
          >
            <Text style={{ color: compact ? "#fff" : colors.btnOnPrimary, fontWeight: "700", fontSize: compact ? 12 : 15 }}>{banner.button_label.trim()}</Text>
          </View>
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

  React.useEffect(() => {
    if (banners.length <= 1) return undefined;

    const id = setInterval(() => {
      if (pausedRef.current) return;
      advance();
    }, AUTO_MS);

    return () => clearInterval(id);
  }, [advance, banners.length]);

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
