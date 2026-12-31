import React from "react";
import { Image, Modal, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { HANDOVER } from "@shared/handover.js";
import { API_BASE_URL } from "../../constants/config";
import { useUserStore } from "../../stores/userStore";
import { RADIUS, panelStyle } from "../../theme/ui";
import { Text } from "../Text";
import { PrivatePhoto } from "./RequestParts";

/** What the shop saved about the handover of this order. Tap a photo to see it large. */
export default function HandoverFiles({ order, files, colors }) {
  const { width } = useWindowDimensions();
  const token = useUserStore((s) => s.token);
  const [large, setLarge] = React.useState(null);
  const size = (width - 32 - 32 - 12) / 2;

  return (
    <View style={panelStyle(colors, { padding: 16, gap: 14 })}>
      <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>{HANDOVER.body(order)}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {files.map((file) => (
          <View key={file.id} style={{ width: size }}>
            {file.file === "pdf" ? (
              <View style={{ width: size, height: size, padding: 12, gap: 8, borderRadius: RADIUS.sm, alignItems: "center", justifyContent: "center", backgroundColor: colors.bgMuted }}>
                <Ionicons name="document-text-outline" size={30} color={colors.text} />
                <Text style={{ color: colors.text, fontWeight: "600" }}>{HANDOVER.pdf}</Text>
                <Text style={{ color: colors.muted, fontSize: 13, textAlign: "center" }}>{HANDOVER.pdfInApp}</Text>
              </View>
            ) : (
              <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${HANDOVER.open}: ${file.note || HANDOVER.photo}`} onPress={() => setLarge(file)}>
                <PrivatePhoto path={`getHandoverFile/${file.id}`} size={size} label={file.note || HANDOVER.photo} />
              </TouchableOpacity>
            )}
            {file.note ? <Text style={{ color: colors.text, fontSize: 14, marginTop: 6 }} data-own="1">{file.note}</Text> : null}
          </View>
        ))}
      </View>
      <Modal visible={Boolean(large)} transparent animationType="fade" onRequestClose={() => setLarge(null)}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={HANDOVER.close} activeOpacity={1} onPress={() => setLarge(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)", justifyContent: "center" }}>
          {large ? <Image source={{ uri: `${API_BASE_URL}/api/v1/customer/getHandoverFile/${large.id}`, headers: { Authorization: `Bearer ${token}` } }} accessibilityLabel={large.note || HANDOVER.photo} resizeMode="contain" style={{ width: "100%", height: "80%" }} /> : null}
          <Text style={{ color: "#fff", textAlign: "center", padding: 16, fontSize: 16 }}>{large?.note || HANDOVER.close}</Text>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
