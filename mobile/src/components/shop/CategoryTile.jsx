import React from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { categoryImageUrl } from "../../utils/catalogueMedia";

const TILE_WIDTH = 108;
const MEDIA_SIZE = 56;

export default function CategoryTile({ category, colors, onPress, width = TILE_WIDTH }) {
  const initialSrc = categoryImageUrl(category);
  const [src, setSrc] = React.useState(initialSrc);

  React.useEffect(() => {
    setSrc(initialSrc);
  }, [initialSrc]);

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        width,
        height: 116,
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 8,
        backgroundColor: colors.bgElevated,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: "center",
        justifyContent: "flex-start",
      }}
    >
      <View
        style={{
          width: MEDIA_SIZE,
          height: MEDIA_SIZE,
          borderRadius: 6,
          marginBottom: 8,
          backgroundColor: colors.bgMuted ?? colors.surface,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {src ? (
          <Image
            source={{ uri: src }}
            style={{ width: "72%", height: "72%" }}
            resizeMode="contain"
            onError={() => setSrc(null)}
          />
        ) : (
          <View
            style={{
              width: "100%",
              height: "100%",
              borderRadius: MEDIA_SIZE / 2,
              backgroundColor: `${colors.accent}22`,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 16 }}>
              {(category.name || "?").charAt(0)}
            </Text>
          </View>
        )}
      </View>
      <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12, textAlign: "center", minHeight: 30 }} numberOfLines={2}>
        {category.name}
      </Text>
    </TouchableOpacity>
  );
}
