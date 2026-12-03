import React from "react";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../hooks/useAppTheme";

export default function CurrencyPickerModal({ visible, onClose, currencies, selectedId, onSelect }) {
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
          <Text style={[styles.sheetTitle, { color: colors.text }]}>Currency</Text>
          <Text style={[styles.sheetHint, { color: colors.muted }]}>
            Browse prices and cart totals use this currency where the API supports conversion.
          </Text>
          <FlatList
            data={currencies}
            keyExtractor={(item) => String(item.id)}
            style={{ maxHeight: 360 }}
            ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />}
            renderItem={({ item }) => {
              const active = item.id === selectedId;
              return (
                <TouchableOpacity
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
                  {item.is_default ? (
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Default</Text>
                  ) : null}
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
