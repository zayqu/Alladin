import React from "react";
import { Modal, TouchableOpacity, View, StyleSheet } from "react-native";
import { Text } from "../Text";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import RemoteImage from "../RemoteImage";
import { useBanners } from "../../hooks/useBanners";
import { BANNER_PLACEMENTS } from "../../constants/bannerPlacements";
import { handleBannerPress } from "../../utils/bannerLink";

const STORAGE_KEY = "alladin_dismissed_banner_popups";

export default function BannerPopup({ colors, navigation }) {
  const { banners, loading } = useBanners(BANNER_PLACEMENTS.POPUP);
  const [dismissed, setDismissed] = React.useState(new Set());
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          try {
            setDismissed(new Set(JSON.parse(raw)));
          } catch {
            setDismissed(new Set());
          }
        }
      })
      .finally(() => setReady(true));
  }, []);

  const banner = banners.find((b) => !dismissed.has(b.id)) ?? null;

  const close = async (id) => {
    const next = new Set([...dismissed, id]);
    setDismissed(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
  };

  if (!ready || loading || !banner) return null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => void close(banner.id)}>
      <View style={styles.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={() => void close(banner.id)} />
        <View style={[styles.card, { backgroundColor: colors.bgElevated, borderColor: colors.border }]}>
          <TouchableOpacity style={styles.close} onPress={() => void close(banner.id)} accessibilityLabel="Close promotion">
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          {banner.image_url ? (
            <RemoteImage uri={banner.image_url} containerStyle={{ width: "100%", height: 180 }} accessibilityLabel={banner.title} />
          ) : null}
          <View style={{ padding: 16 }}>
            <Text style={{ color: colors.text, fontWeight: "800", fontSize: 18 }}>{banner.title || "Promotion"}</Text>
            {banner.subtitle?.trim() ? (
              <Text style={{ color: colors.muted, marginTop: 6, fontSize: 14, lineHeight: 20 }}>{banner.subtitle.trim()}</Text>
            ) : null}
            {banner.button_label?.trim() && banner.link_url?.trim() ? (
              <TouchableOpacity
                style={{ marginTop: 14, alignSelf: "flex-start", backgroundColor: colors.accent, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 }}
                onPress={() => {
                  void close(banner.id);
                  handleBannerPress(banner, navigation);
                }}
              >
                <Text style={{ color: colors.btnOnPrimary, fontWeight: "700" }}>{banner.button_label.trim()}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
  close: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
});
