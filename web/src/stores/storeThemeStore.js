import { create } from "zustand";
import api from "@/api/http.js";
import {
  applyCssVarsToElement,
  DEFAULT_BRAND,
  normalizeBrandFromApi,
} from "@shared/design-tokens/theme.js";
import { resolveMediaUrl } from "@/utils/mediaUrl.js";

export const useStoreThemeStore = create((set, get) => ({
  brand: { ...DEFAULT_BRAND },
  loaded: false,

  fetchTheme: async () => {
    try {
      const { data } = await api.get("/api/v1/getStoreThemePublic");
      const brand = normalizeBrandFromApi(data.theme);
      if (brand.logo_url) {
        brand.logo_url = resolveMediaUrl(brand.logo_url);
      }
      set({ brand, loaded: true });
      get().applyToDocument();
      return brand;
    } catch {
      set({ loaded: true });
      get().applyToDocument();
      return get().brand;
    }
  },

  applyToDocument: () => {
    const isDark = document.documentElement.classList.contains("dark");
    applyCssVarsToElement(document.documentElement, get().brand, isDark);
  },
}));
