import React from "react";
import { countryChoices, countryName } from "@shared/i18n/translate.js";
import { FlatList, Modal, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../Text";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { inputStyle } from "../../theme/ui";

/** Field that opens a searchable list of countries. `options` and `value` are the English names we keep. */
export default function ListPicker({ title, value, options, onChange, colors, invalid }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const choices = React.useMemo(() => countryChoices(options), [options]);
  const shown = q ? choices.filter((c) => `${c.shown} ${c.name}`.toLowerCase().includes(q)) : choices;
  const chosen = countryName(value);

  const close = () => {
    setQuery("");
    setOpen(false);
  };

  return (
    <>
      <Text style={{ color: colors.muted, fontSize: 14, marginTop: 14 }}>{title}</Text>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${chosen || "not chosen"}`}
        style={inputStyle(colors, { marginTop: 6, justifyContent: "center", ...(invalid ? { borderColor: colors.dangerText } : {}) })}
      >
        <Text style={{ color: value ? colors.text : colors.muted, fontSize: 16, paddingRight: 24 }} numberOfLines={1}>{chosen || "Choose"}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} style={{ position: "absolute", right: 14 }} />
      </TouchableOpacity>
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "left", "right", "bottom"]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>{title}</Text>
            <TouchableOpacity accessibilityRole="button" onPress={close} hitSlop={12}>
              <Text style={{ color: colors.text, fontWeight: "600" }}>Close</Text>
            </TouchableOpacity>
          </View>
          <View style={{ padding: 16 }}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor={colors.muted}
              autoCorrect={false}
              style={inputStyle(colors)}
            />
          </View>
          <FlatList
            data={shown}
            keyExtractor={(item) => item.name}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
            ListEmptyComponent={<Text style={{ color: colors.muted, textAlign: "center", marginTop: 24 }}>No matches</Text>}
            renderItem={({ item }) => (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ selected: item.name === value }}
                onPress={() => {
                  onChange(item.name);
                  close();
                }}
                style={[styles.row, { borderBottomColor: colors.border }]}
              >
                <Text style={{ color: item.name === value ? colors.accent : colors.text, fontWeight: item.name === value ? "700" : "400" }}>{item.shown}</Text>
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: { paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth },
});
