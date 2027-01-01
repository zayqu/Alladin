import React from "react";
import { Image, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { NOTICES } from "@shared/notices.js";
import { Text } from "../Text";
import CurrencyPickerModal from "../CurrencyPickerModal";
import ShopSearchBar from "./ShopSearchBar";
import { useAppTheme } from "../../hooks/useAppTheme";
import { useUnread } from "../../hooks/useUnread";
import { navigateToHomeTab, navigateToLogin, navigateToStack } from "../../navigation/getRootNavigation";
import { navigateToProductDetail } from "../../navigation/navigateProductDetail";
import { navigateToProductList } from "../../navigation/navigateProductList";
import { useCurrencyStore } from "../../stores/currencyStore";
import { LANGUAGES } from "@shared/i18n/languages.js";
import { useLanguage } from "../../i18n/language";
import { useStoreThemeStore } from "../../stores/storeThemeStore";
import { useUserStore } from "../../stores/userStore";
import { selectWishlistCount, useWishlistStore } from "../../stores/wishlistStore";

const FALLBACK_LOGO = require("../../../assets/store-logo.png");

function IconButton({ icon, label, count = 0, onPress, colors, narrow }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={count ? `${label}, ${count} new` : label} onPress={onPress} style={[styles.icon, narrow && { width: 40 }]}>
      <Ionicons name={icon} size={24} color={colors.text} />
      {count > 0 ? (
        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
          <Text style={{ color: colors.btnOnPrimary, fontSize: 11, fontWeight: "600" }}>{count > 99 ? "99+" : count}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

/** The top of every tab: the same as the header of the shop in a phone's browser (web/src/layouts/ShopLayout.jsx). Change both together. */
export default function ShopTopBar({ navigation, search = true }) {
  const { colors } = useAppTheme();
  // On a small phone the name and all icons still fit.
  const narrow = useWindowDimensions().width < 380;
  const { top } = useSafeAreaInsets();
  const brand = useStoreThemeStore((s) => s.brand);
  const token = useUserStore((s) => s.token);
  const saved = useWishlistStore(selectWishlistCount);
  const { messages, notices } = useUnread();
  const { list, selectedCurrencyId, setSelectedCurrencyId } = useCurrencyStore();
  const [choosing, setChoosing] = React.useState(false);
  const { code: spoken, choose } = useLanguage();
  const [speaking, setSpeaking] = React.useState(false);
  const [brokenLogo, setBrokenLogo] = React.useState(null);

  const name = brand.store_name || "Alladin";
  const code = list.find((c) => c.id === selectedCurrencyId)?.code;
  const open = (screen) => (token ? navigateToStack(navigation, screen) : navigateToLogin(navigation, { next: screen }));

  return (
    <View style={{ paddingTop: top, backgroundColor: colors.bgElevated, borderBottomWidth: 1, borderBottomColor: colors.border, zIndex: 20 }}>
      <CurrencyPickerModal visible={choosing} onClose={() => setChoosing(false)} currencies={list} selectedId={selectedCurrencyId} onSelect={setSelectedCurrencyId} />
      <CurrencyPickerModal visible={speaking} onClose={() => setSpeaking(false)} title="Language" hint={null} currencies={LANGUAGES.map((l) => ({ id: l.code, name: l.name, english: l.english }))} selectedId={spoken} onSelect={choose} />
      <View style={styles.row}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Home, ${name}`} onPress={() => navigateToHomeTab(navigation)} style={styles.brand}>
          <Image
            source={brand.logo_url && brokenLogo !== brand.logo_url ? { uri: brand.logo_url } : FALLBACK_LOGO}
            onError={() => setBrokenLogo(brand.logo_url)}
            style={{ width: 36, height: 36 }}
            resizeMode="contain"
          />
          <Text numberOfLines={1} style={{ flexShrink: 1, color: colors.text, fontSize: 20, fontWeight: "600", letterSpacing: -0.4 }}>{name}</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Language" onPress={() => setSpeaking(true)} style={{ minHeight: 44, paddingHorizontal: 4, justifyContent: "center" }}>
          <Ionicons name="globe-outline" size={20} color={colors.text} />
        </TouchableOpacity>
        {code && list.length > 1 ? (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Prices in ${code}. Change currency`} onPress={() => setChoosing(true)} style={styles.currency}>
            <Text style={{ color: colors.muted, fontSize: 14 }}>{code}</Text>
            <Ionicons name="chevron-down" size={14} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
        <View style={{ flexDirection: "row", marginRight: -10 }}>
          <IconButton narrow={narrow} colors={colors} icon="heart-outline" label="Wishlist" count={token ? saved : 0} onPress={() => open("Wishlist")} />
          <IconButton narrow={narrow} colors={colors} icon="notifications-outline" label={NOTICES.title} count={notices} onPress={() => open("Notifications")} />
          <IconButton narrow={narrow} colors={colors} icon="chatbubble-ellipses-outline" label="Messages" count={messages} onPress={() => open("Messages")} />
        </View>
      </View>
      {search ? <ShopSearchBar
        colors={colors}
        style={{ paddingHorizontal: 16, paddingBottom: 8 }}
        onSubmit={(query) => navigateToProductList(navigation, { title: "Search results", initialSearch: query })}
        onSelectProduct={(product) => navigateToProductDetail(navigation, product)}
      /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8 },
  brand: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  currency: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, paddingHorizontal: 4 },
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 0, right: 0, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
});
