import React from "react";
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput } from "react-native";

const Nested = React.createContext(false);

export function fontFor(weight) {
  const n = weight === "bold" ? 700 : Number(weight) || 400;
  if (n >= 700) return "DMSans_700Bold";
  if (n >= 600) return "DMSans_600SemiBold";
  if (n >= 500) return "DMSans_500Medium";
  return "DMSans_400Regular";
}

// Each weight is its own font file, so the weight picks the family. Text inside text keeps its parent's font.
function withFont(style, nested) {
  const { fontWeight } = StyleSheet.flatten(style) ?? {};
  if (nested && !fontWeight) return style;
  return [style, { fontFamily: fontFor(fontWeight), fontWeight: "normal" }];
}

export function Text({ style, ...props }) {
  const nested = React.useContext(Nested);
  return (
    <Nested.Provider value>
      <NativeText {...props} style={withFont(style, nested)} />
    </Nested.Provider>
  );
}

export function TextInput({ style, ref, ...props }) {
  return <NativeTextInput {...props} ref={ref} style={withFont(style, false)} />;
}
