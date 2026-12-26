import React from "react";
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "../Text";
import Field from "./Field";
import { publicHttp } from "../../api/http";
import { asList } from "../../utils/apiList";
import { panelStyle, primaryButtonStyle, primaryButtonTextStyle, sectionTitleStyle } from "../../theme/ui";
import { PRODUCT_SORT_OPTIONS } from "@shared/storefrontLabels.js";

function Choices({ title, options, isChosen, onChoose, colors }) {
  if (options.length === 0) return null;
  return (
    <View style={{ marginBottom: 28 }}>
      <Text accessibilityRole="header" style={[sectionTitleStyle(colors), { marginBottom: 10 }]}>{title}</Text>
      <View style={panelStyle(colors, { overflow: "hidden" })}>
        {options.map((option, i) => {
          const chosen = isChosen(option);
          return (
            <TouchableOpacity
              key={option.id ?? option.value ?? option.name}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              onPress={() => onChoose(option, chosen)}
              style={{ flexDirection: "row", alignItems: "center", minHeight: 50, paddingHorizontal: 16, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.border }}
            >
              <Text style={{ flex: 1, fontSize: 16, color: colors.text }}>{option.label ?? option.name}</Text>
              {chosen ? <Ionicons name="checkmark" size={22} color={colors.text} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/** Sort and filter the results. `values`: { sort, color, minPrice, maxPrice, category, brand }, the last two as { id, slug, name }. */
export default function CatalogueFilterModal({ visible, onClose, colors, values, colorOptions, currencyCode, onApply }) {
  const [categories, setCategories] = React.useState([]);
  const [brands, setBrands] = React.useState([]);
  const [draft, setDraft] = React.useState(values);
  const set = (change) => setDraft((d) => ({ ...d, ...change }));

  React.useEffect(() => {
    if (!visible) return;
    setDraft(values);
    void publicHttp.get("/v1/getCategoriesPublic").then((r) => setCategories(asList(r.data.categories))).catch(() => {});
    void publicHttp.get("/v1/getBrandsPublic", { params: { per_page: 100 } }).then((r) => setBrands(asList(r.data.brands))).catch(() => {});
    // Only when it opens: typing here must not be undone by the page behind it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const same = (a, b) => Boolean(a) && (a.id != null ? String(a.id) === String(b.id) : a.slug === b.slug);
  const price = (text) => text.replace(/[^\d.]/g, "");

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right", "bottom"]}>
        <View style={{ flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: 8, backgroundColor: colors.bgElevated }}>
          <TouchableOpacity accessibilityRole="button" onPress={onClose} style={{ width: 90, flexDirection: "row", alignItems: "center", paddingVertical: 10 }}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
            <Text style={{ color: colors.text, fontSize: 16 }}>Close</Text>
          </TouchableOpacity>
          <Text style={{ flex: 1, textAlign: "center", fontWeight: "600", fontSize: 17, color: colors.text }}>Filters</Text>
          <View style={{ width: 90 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          <Choices title="Sort by" colors={colors} options={PRODUCT_SORT_OPTIONS} isChosen={(o) => (draft.sort || "") === o.value} onChoose={(o) => set({ sort: o.value })} />
          <Choices title="Colour" colors={colors} options={colorOptions.map((name) => ({ name }))} isChosen={(o) => draft.color === o.name} onChoose={(o, chosen) => set({ color: chosen ? "" : o.name })} />
          <Text accessibilityRole="header" style={sectionTitleStyle(colors)}>Price per piece</Text>
          <View style={{ flexDirection: "row", gap: 12, marginBottom: 28 }}>
            {[["minPrice", "Min price"], ["maxPrice", "Max price"]].map(([key, label]) => (
              <View key={key} style={{ flex: 1 }}>
                <Field label={currencyCode ? `${label} (${currencyCode})` : label} colors={colors} value={draft[key]} onChangeText={(v) => set({ [key]: price(v) })} keyboardType="decimal-pad" />
              </View>
            ))}
          </View>
          <Choices title="Category" colors={colors} options={categories} isChosen={(o) => same(draft.category, o)} onChoose={(o, chosen) => set({ category: chosen ? null : o })} />
          <Choices title="Brand" colors={colors} options={brands} isChosen={(o) => same(draft.brand, o)} onChoose={(o, chosen) => set({ brand: chosen ? null : o })} />
        </ScrollView>

        <View style={{ padding: 16, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, backgroundColor: colors.bgElevated }}>
          <TouchableOpacity accessibilityRole="button" onPress={() => setDraft({ sort: "", color: "", minPrice: "", maxPrice: "", category: null, brand: null })} style={{ alignSelf: "flex-end", paddingVertical: 10 }}>
            <Text style={{ color: colors.text, fontWeight: "600", fontSize: 16 }}>Clear</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={() => { onApply(draft); onClose(); }} style={primaryButtonStyle(colors)}>
            <Text style={primaryButtonTextStyle(colors)}>Show results</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
