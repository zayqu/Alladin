import { create } from "zustand";
import http from "../api/http";
import { DEFAULT_BRAND, normalizeBrandFromApi } from "@shared/design-tokens/theme";
import { resolveMediaUrl } from "../utils/mediaUrl";

export const useStoreThemeStore = create((set) => ({
  brand: { ...DEFAULT_BRAND },
  loaded: false,

  fetchTheme: async () => {
    try {
      const { data } = await http.get("/v1/getStoreThemePublic");
      const brand = normalizeBrandFromApi(data.theme);
      if (brand.logo_url) {
        brand.logo_url = resolveMediaUrl(brand.logo_url);
      }
      set({ brand, loaded: true });
      return brand;
    } catch {
      set({ loaded: true });
      return DEFAULT_BRAND;
    }
  },
}));
