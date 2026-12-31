import { Linking, TouchableOpacity, View } from "react-native";
import { Text } from "../Text";
import { getRootNavigation } from "../../navigation/getRootNavigation";
import { useStoreThemeStore } from "../../stores/storeThemeStore";
import { outlineButtonStyle, outlineButtonTextStyle, panelStyle, sectionTitleStyle, tintButtonStyle } from "../../theme/ui";
import { REVIEWS, toReview } from "@shared/reviews.js";

/** On an order that arrived: the products to review, and our Google page for everybody. */
export default function ReviewAsk({ order, items, colors, navigation }) {
  const google = useStoreThemeStore((s) => s.brand.google_review_url);
  const products = toReview(order, items);
  if (!products.length) return null;
  return (
    <View style={panelStyle(colors, { padding: 16, marginTop: 20, gap: 12 })}>
      <Text style={sectionTitleStyle(colors)}>{REVIEWS.ask}</Text>
      <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>{REVIEWS.askNote}</Text>
      {products.map((item) => (
        <View key={item.product_id} style={{ gap: 8 }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: "600" }} data-own="1">{item.product_name}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${REVIEWS.write}: ${item.product_name}`} onPress={() => getRootNavigation(navigation)?.navigate("ProductDetail", { productSlug: item.product_slug, review: true })} style={tintButtonStyle(colors)}>
            <Text style={outlineButtonTextStyle(colors)}>{REVIEWS.write}</Text>
          </TouchableOpacity>
        </View>
      ))}
      {google ? <TouchableOpacity accessibilityRole="link" onPress={() => void Linking.openURL(google).catch(() => {})} style={outlineButtonStyle(colors)}><Text style={outlineButtonTextStyle(colors)}>{REVIEWS.google}</Text></TouchableOpacity> : null}
    </View>
  );
}
