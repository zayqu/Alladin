import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { navigateToHomeTab } from "../../navigation/getRootNavigation";
import { navigateToProductList } from "../../navigation/navigateProductList";

export default function ProductBreadcrumb({ product, navigation, colors }) {
  if (!product) return null;

  const segments = [
    {
      label: "Home",
      onPress: () => navigateToHomeTab(navigation),
    },
    {
      label: "Shop",
      onPress: () => navigateToProductList(navigation, { title: "Products" }),
    },
  ];

  if (product.category_name) {
    segments.push({
      label: product.category_name,
      onPress: () =>
        navigateToProductList(navigation, {
          categorySlug: product.category_slug ?? null,
          categoryId: product.category_id ?? null,
          title: product.category_name,
        }),
    });
  }

  return (
    <View
      style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}
      accessibilityRole="header"
      accessibilityLabel="Breadcrumb"
    >
      {segments.map((seg, i) => (
        <React.Fragment key={seg.label}>
          {i > 0 ? <Text style={{ color: colors.muted, marginHorizontal: 4 }}>/</Text> : null}
          <TouchableOpacity onPress={seg.onPress}>
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }}>{seg.label}</Text>
          </TouchableOpacity>
        </React.Fragment>
      ))}
      <Text style={{ color: colors.muted, marginHorizontal: 4 }}>/</Text>
      <Text style={{ color: colors.text, fontSize: 13, flexShrink: 1 }} numberOfLines={1}>
        {product.name}
      </Text>
    </View>
  );
}
