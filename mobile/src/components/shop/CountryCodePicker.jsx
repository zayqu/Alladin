import React from "react";
import { countryName } from "@shared/i18n/translate.js";
import { Modal, ScrollView, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text, TextInput } from "../Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { COUNTRY_CODES, countryIdFromDialCode, countrySelectLabel, findCountryById } from "../../constants/countryCodes";
import { inputStyle } from "../../theme/ui";

export default function CountryCodePicker({ value, onChange, colors, style }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState(() => countryIdFromDialCode(value));

  React.useEffect(() => {
    setSelectedId(countryIdFromDialCode(value));
  }, [value]);

  const selected = findCountryById(selectedId) ?? COUNTRY_CODES.find((c) => c.code === value);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (c) =>
        `${countryName(c.name)} ${c.name}`.toLowerCase().includes(q) ||
        c.code.includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={[inputStyle(colors), { marginBottom: 0, justifyContent: "center" }, style]}
        accessibilityRole="button"
        accessibilityLabel="Country code"
      >
        <Text style={{ color: colors.text, fontWeight: "600" }} numberOfLines={1}>
          {selected ? countrySelectLabel(selected) : value || "Country code"}
        </Text>
      </TouchableOpacity>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right", "bottom"]}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
            }}
          >
            <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>Country code</Text>
            <TouchableOpacity
              onPress={() => {
                setQuery("");
                setOpen(false);
              }}
            >
              <Text style={{ color: colors.text, fontWeight: "600" }}>Done</Text>
            </TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search country or code…"
              placeholderTextColor={colors.muted}
              autoCorrect={false}
              style={inputStyle(colors)}
            />
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
            {filtered.map((c) => {
              const active = c.id === selectedId;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => {
                    setSelectedId(c.id);
                    onChange(c.code);
                    setQuery("");
                    setOpen(false);
                  }}
                  style={{
                    paddingVertical: 14,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    marginBottom: 6,
                    backgroundColor: active ? `${colors.accent}18` : colors.bgElevated,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: active ? colors.accent : colors.border,
                  }}
                >
                  <Text style={{ color: active ? colors.accent : colors.text, fontWeight: active ? "700" : "500" }}>
                    {countrySelectLabel(c)}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {filtered.length === 0 ? (
              <Text style={{ color: colors.muted, textAlign: "center", marginTop: 24 }}>No matches.</Text>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
