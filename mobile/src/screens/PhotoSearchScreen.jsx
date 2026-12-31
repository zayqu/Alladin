import React from "react";
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { publicHttp } from "../api/http";
import { fetchCatalogPage } from "../api/catalog";
import { Text } from "../components/Text";
import CantFind from "../components/shop/CantFind";
import PhotoCrop from "../components/shop/PhotoCrop";
import PhotoReader from "../components/shop/PhotoReader";
import ProductCard from "../components/shop/ProductCard";
import { useAppTheme } from "../hooks/useAppTheme";
import { navigateToProductDetail } from "../navigation/navigateProductDetail";
import { useCurrencyStore } from "../stores/currencyStore";
import {
  RADIUS, outlineButtonStyle, outlineButtonTextStyle, panelStyle, primaryButtonStyle, primaryButtonTextStyle,
  productGridCardWidth, screenTitleStyle, sectionTitleStyle, tintButtonStyle,
} from "../theme/ui";
import { FIRST_BOX } from "@shared/photo/cropBox.js";
import { rankProducts } from "@shared/photo/engine.js";
import { PHOTO_SEARCH } from "@shared/storefrontLabels.js";

// base64: the hidden page cannot open a file of the app, so it gets the photo itself.
const PICK = { mediaTypes: ["images"], quality: 0.5, base64: true, exif: false };

/** The last list and its mark. It is long, so the server only sends it again when something changed. */
let kept = null;
async function photoCodes() {
  const { status, data, headers } = await publicHttp.get("/v1/getPhotoCodesPublic", {
    timeout: 20_000,
    headers: kept?.mark ? { "If-None-Match": kept.mark } : {},
    validateStatus: (code) => code === 200 || (code === 304 && kept !== null),
  });
  if (status === 200) kept = { photos: data.photos, mark: headers?.etag };
  return kept.photos;
}

/** Search by photo: choose, frame the product, see what looks like it. The photo stays on the phone. */
export default function PhotoSearchScreen({ navigation }) {
  const { colors } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();
  const currencyId = useCurrencyStore((s) => s.selectedCurrencyId);
  const reader = React.useRef(null);
  const search = React.useRef(0);
  // choose → adjust → searching → done, or failed
  const [stage, setStage] = React.useState("choose");
  const [photo, setPhoto] = React.useState(null);
  const [box, setBox] = React.useState(FIRST_BOX);
  const [notice, setNotice] = React.useState("");
  const [products, setProducts] = React.useState([]);

  React.useEffect(() => () => { search.current += 1; }, []);

  const pick = async (camera) => {
    setNotice("");
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        setNotice("camera");
        return;
      }
      const result = await (camera ? ImagePicker.launchCameraAsync(PICK) : ImagePicker.launchImageLibraryAsync(PICK));
      const chosen = result.assets?.[0];
      if (result.canceled || !chosen) return;
      if (!chosen.base64 || !chosen.width || !chosen.height) throw new Error("Unusable photo");
      setPhoto(chosen);
      setBox(FIRST_BOX);
      setStage("adjust");
    } catch {
      setNotice("file");
    }
  };

  const run = async () => {
    const mine = ++search.current;
    setStage("searching");
    try {
      const [photos, code] = await Promise.all([
        photoCodes(),
        reader.current.read(`data:${photo.mimeType ?? "image/jpeg"};base64,${photo.base64}`, box),
      ]);
      if (photos.length === 0) throw new Error("No product photos to compare with");
      const ranked = await rankProducts(code, photos, { stopped: () => mine !== search.current });
      if (!ranked) return;
      const ids = ranked.map((r) => r.id);
      const rows = ids.length ? (await fetchCatalogPage({ ids: ids.join(","), per_page: ids.length, currency_id: currencyId ?? undefined })).rows : [];
      if (mine !== search.current) return;
      setProducts([...rows].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)));
      setStage("done");
    } catch {
      if (mine === search.current) setStage("failed");
    }
  };
  const stop = () => {
    search.current += 1;
    setStage("adjust");
  };
  const another = () => {
    setNotice("");
    setStage("choose");
  };

  const muted = { color: colors.muted, fontSize: 15, lineHeight: 21 };
  const button = (label, onPress, kind = "outline") => {
    const [style, text] = {
      primary: [primaryButtonStyle(colors, { marginTop: 12 }), primaryButtonTextStyle(colors)],
      outline: [outlineButtonStyle(colors, { marginTop: 12 }), outlineButtonTextStyle(colors)],
      tint: [tintButtonStyle(colors, { marginTop: 12 }), outlineButtonTextStyle(colors)],
    }[kind];
    return <TouchableOpacity accessibilityRole="button" onPress={onPress} style={style}><Text style={text}>{label}</Text></TouchableOpacity>;
  };
  const row = (icon, label, onPress, line) => (
    <TouchableOpacity accessibilityRole="button" onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 16, borderTopWidth: line ? StyleSheet.hairlineWidth : 0, borderTopColor: colors.border }}>
      <Ionicons name={icon} size={22} color={colors.text} />
      <Text style={{ flex: 1, color: colors.text, fontSize: 16 }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.text} />
    </TouchableOpacity>
  );

  const [title, note] = {
    searching: [PHOTO_SEARCH.searching, PHOTO_SEARCH.searchingNote],
    failed: ["Your photo", PHOTO_SEARCH.failed],
    done: products.length ? [PHOTO_SEARCH.found, PHOTO_SEARCH.foundCount(products.length)] : [PHOTO_SEARCH.none, PHOTO_SEARCH.noneNote],
  }[stage] ?? [];
  const cardWidth = productGridCardWidth(screenWidth, { gap: 12 });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom", "left", "right"]}>
      <PhotoReader ref={reader} />
      <ScrollView key={stage} scrollEnabled={stage !== "adjust"} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        {stage === "choose" ? (
          <>
            <Text accessibilityRole="header" style={screenTitleStyle(colors)}>{PHOTO_SEARCH.title}</Text>
            <Text style={[muted, { marginTop: 6, marginBottom: 16 }]}>{PHOTO_SEARCH.tip}</Text>
            {notice ? (
              <View accessibilityLiveRegion="polite" style={panelStyle(colors, { padding: 16, marginBottom: 12 })}>
                <Text style={{ color: colors.dangerText, fontWeight: "600", lineHeight: 21 }}>
                  {notice === "camera" ? "The camera is off for Alladin. Turn it on in your phone settings, or choose a photo below." : PHOTO_SEARCH.badFile}
                </Text>
                {notice === "camera" ? button("Open settings", () => void Linking.openSettings()) : null}
              </View>
            ) : null}
            <View style={panelStyle(colors, { overflow: "hidden" })}>
              {row("camera-outline", PHOTO_SEARCH.take, () => void pick(true))}
              {row("image-outline", PHOTO_SEARCH.choose, () => void pick(false), true)}
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
              <Ionicons name="lock-closed-outline" size={18} color={colors.muted} />
              <Text style={{ flex: 1, color: colors.muted, fontSize: 14, lineHeight: 20 }}>{PHOTO_SEARCH.private}</Text>
            </View>
          </>
        ) : null}

        {stage === "adjust" ? (
          <>
            <PhotoCrop photo={photo} box={box} onChange={setBox} colors={colors} />
            <Text style={[muted, { marginTop: 12, marginBottom: 4 }]}>{PHOTO_SEARCH.adjustTip}</Text>
            {button(PHOTO_SEARCH.search, () => void run(), "primary")}
            {button(PHOTO_SEARCH.another, another)}
          </>
        ) : null}

        {title ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <CroppedPhoto photo={photo} box={box} />
            <View accessibilityLiveRegion="polite" style={{ flex: 1 }}>
              <Text style={sectionTitleStyle(colors)}>{title}</Text>
              <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 19, marginTop: 2 }}>{note}</Text>
            </View>
            {stage === "searching" || (stage === "done" && products.length) ? (
              <TouchableOpacity accessibilityRole="button" onPress={stage === "searching" ? stop : () => setStage("adjust")} style={outlineButtonStyle(colors, { paddingVertical: 10, paddingHorizontal: 14 })}>
                <Text style={outlineButtonTextStyle(colors)}>{stage === "searching" ? PHOTO_SEARCH.cancel : PHOTO_SEARCH.edit}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {stage === "searching" ? <ActivityIndicator color={colors.accent} size="large" style={{ marginTop: 48 }} /> : null}

        {stage === "done" && products.length ? (
          <>
            <Text style={[muted, { marginVertical: 16, fontSize: 14, lineHeight: 20 }]}>{PHOTO_SEARCH.foundNote}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {products.map((p) => <ProductCard key={p.id} product={p} width={cardWidth} onPress={() => navigateToProductDetail(navigation, p)} />)}
            </View>
          </>
        ) : null}

        {stage === "failed" ? button(PHOTO_SEARCH.retry, () => void run(), "primary") : null}
        {stage === "failed" || (stage === "done" && !products.length) ? button(PHOTO_SEARCH.another, another) : null}
        {stage === "done" && !products.length ? button(PHOTO_SEARCH.edit, () => setStage("adjust"), "tint") : null}
        {stage === "done" || stage === "failed" ? <View style={{ marginHorizontal: -16 }}><CantFind /></View> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A small picture of the framed part. */
function CroppedPhoto({ photo, box }) {
  const scale = 64 / Math.max(photo.width * box.w, photo.height * box.h);
  const width = photo.width * scale;
  const height = photo.height * scale;
  return (
    <View accessibilityLabel="Your photo" style={{ width: 64, height: 64, borderRadius: RADIUS.sm, overflow: "hidden", backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: width * box.w, height: height * box.h, overflow: "hidden" }}>
        <Image source={{ uri: photo.uri }} style={{ width, height, marginLeft: -width * box.x, marginTop: -height * box.y }} />
      </View>
    </View>
  );
}
