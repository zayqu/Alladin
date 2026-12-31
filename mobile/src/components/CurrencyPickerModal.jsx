import React from "react";
import { FlatList, Modal, Pressable, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text } from "./Text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../hooks/useAppTheme";

/** A sheet to choose one of a list: the currency, or the language. */
export default function CurrencyPickerModal({ visible, onClose, title = "Currency", hint = "Prices are shown in this currency. A bank transfer is always paid in the amount and currency on your order.", currencies, selectedId, onSelect }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.bgElevated,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={[styles.sheetTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.sheetHint, { color: colors.muted }]}>
            {hint}
          </Text>
          <FlatList
            data={currencies}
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
                    onClose();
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
    marginBottom: 12,
  },
});
