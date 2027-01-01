import React from "react";
import { Image, Keyboard, Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { navigateToTab } from "../../navigation/getRootNavigation";
import { useAppTheme } from "../../hooks/useAppTheme";
import { selectCartItemCount, useCartStore } from "../../stores/cartStore";
import { Text } from "../Text";

const TABS = [
  { tab: "HomeTab", label: "Shop", icon: require("../../../assets/tabs/shop.png"), pages: ["ShopTab", "ProductDetail", "ProductList", "PhotoSearch", "Brands"] },
  { tab: "CategoriesTab", label: "Categories", icon: require("../../../assets/tabs/categories.png"), pages: [] },
  { tab: "CartTab", label: "Cart", icon: require("../../../assets/tabs/cart.png"), pages: ["Checkout"] },
  { tab: "OrdersTab", label: "Orders", icon: require("../../../assets/tabs/orders.png"), pages: ["Orders", "AccountOrderDetail", "OrderConfirm", "ReportProblem"] },
];
// Everything else is a page of the account or about the shop, as on the website.
const ACCOUNT = { tab: "AccountTab", label: "Account", icon: require("../../../assets/tabs/account.png") };

/** These open as a window of their own, over the page the customer comes from. */
const WITHOUT = ["Login", "Register", "ForgotPassword"];

function activeTab(page) {
  // The products of one category belong to Categories, like /categories/… in the browser.
  if (page.name === "ProductList" && (page.params?.categorySlug || page.params?.categoryId)) return "CategoriesTab";
  return (TABS.find(({ tab, pages }) => tab === page.name || pages.includes(page.name)) ?? ACCOUNT).tab;
}

/** The page on top. Until the tabs have drawn themselves, only the wish in their params is known. */
export function pageOnTop(state) {
  const route = state.routes[state.index ?? state.routes.length - 1];
  if (route.name !== "Tabs") return route;
  const inside = route.state?.routes[route.state.index ?? 0];
  return inside ?? { name: route.params?.screen ?? "HomeTab" };
}

function useKeyboardOpen() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const ios = Platform.OS === "ios";
    const listeners = [
      Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () => setOpen(true)),
      Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setOpen(false)),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  return open;
}

/** The menu at the bottom of every page, the same as in a phone's browser (web/src/components/shop/ShopMobileNav.jsx). Change both together. */
export default function ShopTabBar({ state, navigation }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const cartCount = useCartStore(selectCartItemCount);
  const typing = useKeyboardOpen();
  const page = pageOnTop(state);
  if (typing || WITHOUT.includes(page.name)) return null;
  const active = activeTab(page);

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { backgroundColor: colors.tabBarBg, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, Platform.OS === "android" ? 10 : 0) }]}
    >
      {[...TABS, ACCOUNT].map(({ tab, label, icon }) => {
        const selected = tab === active;
        const color = selected ? colors.text : colors.muted;
        const count = tab === "CartTab" ? cartCount : 0;
        return (
          <TouchableOpacity
            key={tab}
            accessibilityRole="tab"
            aria-selected={selected}
            accessibilityLabel={count > 0 ? `${label}, ${count}` : label}
            onPress={() => navigateToTab(navigation, tab)}
            style={styles.item}
          >
            <View>
              <Image source={icon} style={{ width: 24, height: 24, tintColor: color }} accessibilityIgnoresInvertColors />
              {count > 0 ? (
                <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                  <Text style={{ color: colors.btnOnPrimary, fontSize: 10, fontWeight: "700" }}>{count > 99 ? "99+" : count}</Text>
                </View>
              ) : null}
            </View>
            <Text numberOfLines={1} style={{ color, fontSize: 11, fontWeight: selected ? "600" : "500" }}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  item: { flex: 1, minHeight: 60, alignItems: "center", justifyContent: "center", gap: 4, paddingHorizontal: 2 },
  badge: { position: "absolute", top: -6, left: 14, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
});
