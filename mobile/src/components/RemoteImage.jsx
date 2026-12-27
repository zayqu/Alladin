import React from "react";
import { ActivityIndicator, Image, PixelRatio, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../hooks/useAppTheme";
import { resolveMediaUrl } from "../utils/mediaUrl";
import { sizedPhoto } from "@shared/mediaUrl.js";

/** `width` in points: a smaller copy is loaded that is still sharp on this screen, to save mobile data. */
const photoFor = (url, width) => (width ? sizedPhoto(url, PixelRatio.getPixelSizeForLayoutSize(width)) : url);

/**
 * Remote image with loading spinner and error fallback (no extra native deps).
 */
export default function RemoteImage({ uri, containerStyle, resizeMode = "cover", accessibilityLabel, width }) {
  const { colors } = useAppTheme();
  const [loaded, setLoaded] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const resolvedUri = React.useMemo(() => (uri ? photoFor(resolveMediaUrl(uri), width) : ""), [uri, width]);

  React.useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [resolvedUri]);

  if (!resolvedUri || failed) {
    return (
      <View
        style={[styles.fallback, containerStyle, { backgroundColor: colors.surface }]}
        accessibilityLabel={accessibilityLabel ?? "No image"}
      >
        <Ionicons name="cube-outline" size={36} color={colors.muted} />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, containerStyle]}>
      {!loaded ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : null}
      <Image
        source={{ uri: resolvedUri }}
        style={[styles.img, { opacity: loaded ? 1 : 0 }]}
        resizeMode={resizeMode}
        accessibilityLabel={accessibilityLabel}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    position: "relative",
  },
  img: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
});
