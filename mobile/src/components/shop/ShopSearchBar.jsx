import React from "react";
import { ActivityIndicator, Keyboard, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text, TextInput } from "../Text";
import { Ionicons } from "@expo/vector-icons";
import { fetchCatalogPage } from "../../api/catalog";
import { useCurrencyStore } from "../../stores/currencyStore";
import { RADIUS, inputStyle, panelStyle } from "../../theme/ui";
import RemoteImage from "../RemoteImage";
import { PHOTO_SURFACE } from "@shared/design-tokens/theme.js";
import { formatProductPrice } from "../../utils/formatProductPrice";
import { PHOTO_SEARCH, SEARCH } from "@shared/storefrontLabels.js";
import { useNavigation } from "@react-navigation/native";
import { canSearchByPhoto } from "../../utils/photoParts";

function useDebounced(value, ms) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Storefront search with trending + live product suggestions.
 */
export default function ShopSearchBar({
  colors,
  placeholder = SEARCH.placeholder,
  onSubmit,
  onSelectProduct,
  style,
  value: controlledValue,
  onChangeText: controlledOnChange,
}) {
  const navigation = useNavigation();
  const selectedCurrencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const [internalQuery, setInternalQuery] = React.useState("");
  const isControlled = controlledValue !== undefined;
  const query = isControlled ? controlledValue : internalQuery;
  const setQuery = isControlled ? controlledOnChange : setInternalQuery;
  const [open, setOpen] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState([]);
  const [trending, setTrending] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const debounced = useDebounced(query, 300);

  React.useEffect(() => {
    if (!open || debounced.trim()) return;
    let active = true;
    void fetchCatalogPage({ per_page: 6, currency_id: selectedCurrencyId ?? undefined })
      .then(({ rows }) => { if (active) setTrending(rows); })
      .catch(() => { if (active) setTrending([]); });
    return () => { active = false; };
  }, [open, debounced, selectedCurrencyId]);

  React.useEffect(() => {
    const q = debounced.trim();
    if (!open || !q) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    void fetchCatalogPage({ search: q, per_page: 6, currency_id: selectedCurrencyId ?? undefined })
      .then(({ rows }) => { if (active) setSuggestions(rows); })
      .catch(() => { if (active) setSuggestions([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [debounced, open, selectedCurrencyId]);

  const submit = (term) => {
    const trimmed = (term ?? query).trim();
    if (!trimmed) return;
    setOpen(false);
    setQuery("");
    onSubmit(trimmed);
  };

  const pickProduct = (product) => {
    setOpen(false);
    setQuery("");
    if (onSelectProduct) onSelectProduct(product);
  };

  const items = debounced.trim() ? suggestions : trending;
  const panelLabel = loading ? SEARCH.searching : debounced.trim() ? SEARCH.resultsLabel : SEARCH.trendingLabel;

  return (
    <View style={[{ zIndex: 20 }, style]}>
      <View>
        <Ionicons name="search" size={20} color={colors.muted} style={{ position: "absolute", left: 14, top: 12, zIndex: 1 }} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel="Search products"
          returnKeyType="search"
          onSubmitEditing={() => submit()}
          style={inputStyle(colors, { borderWidth: 0, borderRadius: RADIUS.md, minHeight: 44, paddingVertical: 10, paddingLeft: 44, paddingRight: query || canSearchByPhoto ? 44 : 14, backgroundColor: colors.bgMuted })}
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Clear search" style={{ position: "absolute", right: 0, top: 0, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="close-circle" size={20} color={colors.muted} />
          </TouchableOpacity>
        ) : canSearchByPhoto ? (
          <TouchableOpacity onPress={() => { setOpen(false); Keyboard.dismiss(); navigation.navigate("PhotoSearch"); }} accessibilityRole="button" accessibilityLabel={PHOTO_SEARCH.title} style={{ position: "absolute", right: 0, top: 0, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="camera-outline" size={24} color={colors.text} />
          </TouchableOpacity>
        ) : null}
      </View>

      {open && (items.length > 0 || loading || debounced.trim()) ? (
        <View style={[panelStyle(colors, { marginTop: 8, overflow: "hidden", maxHeight: 280 }), { elevation: 4 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ paddingHorizontal: 12, paddingVertical: 8, fontSize: 11, fontWeight: "700", color: colors.muted, textTransform: "uppercase" }}>
              {panelLabel}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setOpen(false);
                Keyboard.dismiss();
              }}
              style={{ padding: 10 }}
              accessibilityLabel="Close suggestions"
            >
              <Ionicons name="close" size={18} color={colors.muted} />
            </TouchableOpacity>
          </View>
          {items.length === 0 && !loading && debounced.trim() ? (
            <Text style={{ paddingHorizontal: 12, paddingBottom: 12, color: colors.muted, fontSize: 13 }}>{SEARCH.noMatches("Tap search")}</Text>
          ) : (
            items.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => pickProduct(p)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: colors.border,
                }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 6, overflow: "hidden", backgroundColor: colors.bgMuted ?? colors.bg }}>
                  <RemoteImage uri={p.primary_image} width={56} resizeMode="contain" containerStyle={{ flex: 1, backgroundColor: PHOTO_SURFACE.bg }} accessibilityLabel={p.name} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: "600", fontSize: 13 }} numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12, marginTop: 2 }}>
                    {formatProductPrice(p.price, p.currency_code)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
          {debounced.trim() ? (
            <TouchableOpacity
              onPress={() => submit(debounced)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 12,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
              }}
            >
              <Text style={{ color: colors.text, fontWeight: "600", fontSize: 12 }}>{SEARCH.viewAllResults(debounced.trim())}</Text>
            </TouchableOpacity>
          ) : null}
          {loading ? (
            <View style={{ paddingVertical: 10, alignItems: "center" }}>
              <ActivityIndicator color={colors.accent} size="small" />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
