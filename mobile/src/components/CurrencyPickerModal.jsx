import React from "react";
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text, TextInput } from "./Text";
import { initialWindowMetrics } from "react-native-safe-area-context";
import { useAppTheme } from "../hooks/useAppTheme";
import { inputStyle } from "../theme/ui";

/** From this many on, looking for a word is faster than reading the list. */
const SEARCH_FROM = 8;

/** A sheet to choose one of a list: the currency, or the language. */
export default function CurrencyPickerModal({ visible, onClose, title = "Currency", hint = "Prices are shown in this currency. A bank transfer is always paid in the amount and currency on your order.", currencies, selectedId, onSelect }) {
  const { colors } = useAppTheme();
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = q ? currencies.filter((item) => `${item.code ?? ""} ${item.name ?? ""} ${item.english ?? ""}`.toLowerCase().includes(q)) : currencies;
  const close = () => {
    setQuery("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Pressable style={styles.backdrop} onPress={close}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.bgElevated,
              borderColor: colors.border,
              paddingBottom: Math.max(initialWindowMetrics?.insets.bottom ?? 0, 16),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
          {hint ? <Text style={[styles.sheetHint, { color: colors.muted }]}>{hint}</Text> : null}
          {currencies.length >= SEARCH_FROM ? (
            <TextInput value={query} onChangeText={setQuery} placeholder="Search" placeholderTextColor={colors.muted} autoCorrect={false} style={inputStyle(colors, { marginTop: 12 })} />
          ) : null}
          <FlatList
            data={shown}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={{ color: colors.muted, textAlign: "center", paddingVertical: 24 }}>No matches</Text>}
            keyExtractor={(item) => String(item.id)}
            style={{ maxHeight: 360 }}
            ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />}
            renderItem={({ item }) => {
              const active = String(item.id) === String(selectedId);
              return (
                <TouchableOpacity
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => {
                    onSelect(item.id);
                    close();
                  }}
                  style={{ paddingVertical: 14, paddingHorizontal: 4 }}
                >
                  <Text style={{ color: colors.text, fontWeight: active ? "800" : "500" }}>
                    {item.code ?? item.name}
                    {item.name && item.code ? ` · ${item.name}` : ""}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  sheetHint: {
    fontSize: 12,
    marginTop: 6,
    marginBottom: 4,
  },
});
