import React from "react";
import { Image, TouchableOpacity, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Text, TextInput } from "../Text";
import http from "../../api/http";
import { inputStyle, outlineButtonStyle, outlineButtonTextStyle, panelStyle, primaryButtonStyle, primaryButtonTextStyle } from "../../theme/ui";
import { PROOF, proofError, proofForm, proofWaiting } from "@shared/paymentProof.js";

/** The customer sends the bank receipt inside the order, and sees what the shop answered. */
export default function PaymentProof({ order, colors, onSent }) {
  const proof = order.payment_proof;
  const waiting = proofWaiting(order);
  const [open, setOpen] = React.useState(proof?.status === "rejected");
  const [photo, setPhoto] = React.useState(null);
  const [message, setMessage] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const pick = async () => {
    setError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.5, exif: false });
      if (!result.canceled && result.assets?.[0]) setPhoto(result.assets[0]);
    } catch {
      setError(PROOF.failed);
    }
  };

  const send = async () => {
    setError("");
    // In a browser (the test copy of the app) the picker gives the file itself.
    const file = photo ? photo.file ?? { uri: photo.uri, name: "receipt.jpg", type: photo.mimeType ?? "image/jpeg" } : null;
    const form = proofForm(file, message);
    if (!form) return setError(PROOF.nothing);
    setBusy(true);
    try {
      await http.post(`/v1/customer/sendPaymentProof/${order.id}`, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 90_000 });
      setOpen(false);
      setBusy(false);
      onSent();
    } catch (e) {
      setError(proofError(e));
      setBusy(false);
    }
  };

  const strong = { color: colors.text, fontWeight: "600", fontSize: 16 };
  const body = { color: colors.text, fontSize: 15, lineHeight: 21 };

  return (
    <View style={{ gap: 12 }}>
      {waiting || proof?.status === "rejected" ? (
        <View accessibilityLiveRegion="polite" style={panelStyle(colors, { padding: 16, gap: 8, borderWidth: 1.5, borderColor: waiting ? colors.accent : colors.border })}>
          <Text style={strong}>{waiting ? PROOF.sentTitle : PROOF.rejectedTitle}</Text>
          <Text style={body}>{waiting ? PROOF.sentBody : proof.answer}</Text>
          {waiting && proof.message ? <Text style={[body, { color: colors.muted }]}>{proof.message}</Text> : null}
        </View>
      ) : null}

      {!open ? (
        <TouchableOpacity accessibilityRole="button" onPress={() => setOpen(true)} style={(waiting ? outlineButtonStyle : primaryButtonStyle)(colors)}>
          <Text style={(waiting ? outlineButtonTextStyle : primaryButtonTextStyle)(colors)}>{waiting ? PROOF.again : PROOF.start}</Text>
        </TouchableOpacity>
      ) : (
        <View style={panelStyle(colors, { padding: 16, gap: 12 })}>
          <Text style={strong}>{PROOF.title}</Text>
          <Text style={[body, { color: colors.muted }]}>{PROOF.body}</Text>
          {photo ? <Image source={{ uri: photo.uri }} accessibilityLabel="Your receipt" resizeMode="contain" style={{ height: 180, borderRadius: 10, backgroundColor: colors.bg }} /> : null}
          <TouchableOpacity accessibilityRole="button" onPress={() => void pick()} disabled={busy} style={outlineButtonStyle(colors)}>
            <Text style={outlineButtonTextStyle(colors)}>{photo ? PROOF.changePhoto : PROOF.addPhoto}</Text>
          </TouchableOpacity>
          <TextInput
            accessibilityLabel={PROOF.message} multiline maxLength={1000} value={message} onChangeText={(text) => { setMessage(text); setError(""); }}
            placeholder={PROOF.messageHint} placeholderTextColor={colors.muted}
            style={[inputStyle(colors), { height: 96, paddingTop: 12, textAlignVertical: "top" }]}
          />
          {error ? <Text accessibilityRole="alert" style={{ color: colors.sale, fontSize: 15 }}>{error}</Text> : null}
          <TouchableOpacity accessibilityRole="button" onPress={() => void send()} disabled={busy} style={primaryButtonStyle(colors, { opacity: busy ? 0.6 : 1 })}>
            <Text style={primaryButtonTextStyle(colors)}>{busy ? PROOF.sending : PROOF.send}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" onPress={() => setOpen(false)} disabled={busy} style={{ padding: 12, alignItems: "center" }}>
            <Text style={{ color: colors.text, fontWeight: "600" }}>{PROOF.cancel}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
