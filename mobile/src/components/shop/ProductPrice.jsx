import React from "react";
import { View, StyleSheet } from "react-native";
import { Text } from "../Text";
import { formatProductPrice, convertProductAmount } from "../../utils/formatProductPrice.js";
import { useAppTheme } from "../../hooks/useAppTheme.js";

export default function ProductPrice({ product, size = "md", showSale = true }) {
  const { colors } = useAppTheme();
  const currencyCode = product?.currency_code ?? "TZS";
  const selling = formatProductPrice(product?.price, currencyCode);
  const originalCurrency = product?.original_price_currency || currencyCode;
  const hasOriginal =
    showSale &&
    product?.original_price != null &&
    Number(product.original_price) > 0 &&
    convertProductAmount(product.original_price, originalCurrency) >
      convertProductAmount(product.price, currencyCode);

  const priceStyle = [
    styles.price,
    size === "lg" && styles.priceLg,
    { color: colors.text },
  ];

  if (!hasOriginal) {
    return <Text style={priceStyle}>{selling}</Text>;
  }

  return (
    <View style={styles.row}>
      <Text style={[styles.original, { color: colors.muted }]}>
        {formatProductPrice(product.original_price, originalCurrency)}
      </Text>
      <Text style={priceStyle}>{selling}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  original: { fontSize: 13, textDecorationLine: "line-through" },
  price: { fontSize: 15, fontWeight: "700" },
  priceLg: { fontSize: 24, fontWeight: "700" },
});
