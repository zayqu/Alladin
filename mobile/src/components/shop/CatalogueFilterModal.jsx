import React from "react";
import { Modal, ScrollView, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text } from "../Text";
import { SafeAreaView } from "react-native-safe-area-context";
import http from "../../api/http";
import { asList } from "../../utils/apiList";
import { sameId } from "../../utils/sameId";
import { panelStyle } from "../../theme/ui";

export default function CatalogueFilterModal({
  visible,
  onClose,
  colors,
  categoryId,
  categorySlug,
  brandId,
  brandSlug,
  onApply,
}) {
  const [categories, setCategories] = React.useState([]);
  const [brands, setBrands] = React.useState([]);
  const [draftCategoryId, setDraftCategoryId] = React.useState(categoryId ?? null);
  const [draftCategorySlug, setDraftCategorySlug] = React.useState(categorySlug ?? null);
  const [draftBrandId, setDraftBrandId] = React.useState(brandId ?? null);
  const [draftBrandSlug, setDraftBrandSlug] = React.useState(brandSlug ?? null);

  React.useEffect(() => {
    if (!visible) return;
    setDraftCategoryId(categoryId ?? null);
    setDraftCategorySlug(categorySlug ?? null);
    setDraftBrandId(brandId ?? null);
    setDraftBrandSlug(brandSlug ?? null);
    void Promise.all([
      http.get("/v1/getCategoriesPublic").then((r) => setCategories(asList(r.data.categories))),
      http.get("/v1/getBrandsPublic", { params: { per_page: 100 } }).then((r) => setBrands(asList(r.data.brands))),
    ]).catch(() => {
      setCategories([]);
      setBrands([]);
    });
  }, [visible, categoryId, categorySlug, brandId, brandSlug]);

  const pickCategory = (cat) => {
    if (!cat) {
      setDraftCategoryId(null);
      setDraftCategorySlug(null);
      return;
    }
    setDraftCategoryId(cat.id);
    setDraftCategorySlug(cat.slug ?? null);
  };

  const pickBrand = (brand) => {
    if (!brand) {
      setDraftBrandId(null);
      setDraftBrandSlug(null);
      return;
    }
    setDraftBrandId(brand.id);
    setDraftBrandSlug(brand.slug ?? null);
  };

  const Chip = ({ label, active, onPress }) => (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: active ? colors.accent : colors.border,
        backgroundColor: active ? `${colors.accent}18` : colors.bgMuted ?? colors.surface,
        marginRight: 8,
        marginBottom: 8,
      }}
    >
      <Text style={{ color: active ? colors.accent : colors.text, fontWeight: active ? "700" : "500", fontSize: 13 }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right", "bottom"]}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.border,
          }}
        >
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: colors.muted, fontWeight: "600" }}>Cancel</Text>
          </TouchableOpacity>
          <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>Filters</Text>
          <TouchableOpacity
            onPress={() => {
              onApply({
                categoryId: draftCategoryId,
                categorySlug: draftCategorySlug,
                brandId: draftBrandId,
                brandSlug: draftBrandSlug,
              });
              onClose();
            }}
          >
            <Text style={{ color: colors.text, fontWeight: "600" }}>Apply</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <Text style={{ fontWeight: "700", color: colors.muted, fontSize: 12, marginBottom: 10, letterSpacing: 0.5 }}>
            CATEGORY
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 20 }}>
            <Chip label="All categories" active={!draftCategoryId && !draftCategorySlug} onPress={() => pickCategory(null)} />
            {categories.map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                active={sameId(draftCategoryId, c.id)}
                onPress={() => pickCategory(c)}
              />
            ))}
          </View>

          <Text style={{ fontWeight: "700", color: colors.muted, fontSize: 12, marginBottom: 10, letterSpacing: 0.5 }}>
            BRAND
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            <Chip label="All brands" active={!draftBrandId && !draftBrandSlug} onPress={() => pickBrand(null)} />
            {brands.map((b) => (
              <Chip
                key={b.id}
                label={b.name}
                active={sameId(draftBrandId, b.id)}
                onPress={() => pickBrand(b)}
              />
            ))}
          </View>

          <TouchableOpacity
            onPress={() => {
              pickCategory(null);
              pickBrand(null);
            }}
            style={panelStyle(colors, { marginTop: 24, padding: 14, alignItems: "center" })}
          >
            <Text style={{ color: colors.muted, fontWeight: "600" }}>Clear all filters</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
