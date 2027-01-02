import React from "react";
import { AccessibilityInfo, TouchableOpacity, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Text } from "../Text";
import { useToastStore } from "../../stores/toastStore";
import { outlineButtonStyle, outlineButtonTextStyle } from "../../theme/ui";
import { COPY, accountNumber } from "@shared/settlement.js";

/** A value for the customer's bank, with a button that copies it. */
export default function CopyValue({ value, label, colors, children }) {
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => setDone(false), 2000);
    return () => clearTimeout(timer);
  }, [done]);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(value);
      setDone(true);
      AccessibilityInfo.announceForAccessibility(COPY.done);
    } catch {
      useToastStore.getState().show(COPY.failed);
    }
  };

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={() => void copy()} style={outlineButtonStyle(colors, { paddingHorizontal: 16 })}>
        <Text style={outlineButtonTextStyle(colors)}>{done ? COPY.done : COPY.button}</Text>
      </TouchableOpacity>
    </View>
  );
}

/** What else the bank asks for: the account number, when it is certain, and the reference. */
export function BankValues({ instructions, reference, colors }) {
  const account = accountNumber(instructions);
  const style = { color: colors.text, fontSize: 14, lineHeight: 20 };
  const strong = { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "700" };
  return (
    <>
      {account ? <CopyValue value={account} label={COPY.account} colors={colors}><Text style={style}>Account number:</Text><Text selectable style={strong}>{account}</Text></CopyValue> : null}
      <CopyValue value={reference} label={COPY.reference} colors={colors}><Text style={style}>Reference:</Text><Text selectable style={strong}>{reference}</Text></CopyValue>
    </>
  );
}
