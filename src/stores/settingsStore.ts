import { create } from "zustand";
import { toast } from "react-toastify";
import api, { publicApi } from "../services/axios";
import { setCachedSarRate, getSarRate, DEFAULT_SAR_RATE } from "../utils/currency";

interface SettingsState {
  settings: Record<string, string>;
  isLoading: boolean;

  fetchSettings: () => Promise<void>;
  updateSettings: (data: Record<string, string>) => Promise<boolean>;
  getSarRate: () => number;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: {
    SAR_EXCHANGE_RATE: localStorage.getItem("SAR_EXCHANGE_RATE") || String(DEFAULT_SAR_RATE),
  },
  isLoading: false,

  fetchSettings: async () => {
    const hasLoaded = Object.keys(get().settings).length > 2;
    if (!hasLoaded) {
      set({ isLoading: true });
    }
    try {
      // Use authenticated api on admin pages, publicApi on guest pages
      const isAdminRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/admin");
      const response = isAdminRoute
        ? await api.get("/v1/core/settings/")
        : await publicApi.get("/v1/core/public-settings/");
      const fetchedSettings = response.data || {};
      if (fetchedSettings.SAR_EXCHANGE_RATE || fetchedSettings.KURS_SAR_TO_IDR) {
        setCachedSarRate(fetchedSettings.SAR_EXCHANGE_RATE || fetchedSettings.KURS_SAR_TO_IDR);
      }
      set({ settings: fetchedSettings, isLoading: false });
    } catch (error) {
      console.warn("Gagal mengambil pengaturan sistem:", error);
      // Only show toast if admin is attempting this, so guest flows aren't disrupted
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
        toast.error("Gagal mengambil pengaturan sistem.");
      }
      set({ isLoading: false });
    }
  },

  updateSettings: async (data: Record<string, string>) => {
    set({ isLoading: true });
    try {
      if (data.SAR_EXCHANGE_RATE || data.KURS_SAR_TO_IDR) {
        setCachedSarRate(data.SAR_EXCHANGE_RATE || data.KURS_SAR_TO_IDR);
      }
      const response = await api.post("/v1/core/settings/", data);
      const savedSettings = response.data || data;
      set({ settings: savedSettings, isLoading: false });
      toast.success("Pengaturan berhasil disimpan.");
      return true;
    } catch (error) {
      console.error("Gagal menyimpan pengaturan:", error);
      toast.error("Gagal menyimpan pengaturan sistem.");
      set({ isLoading: false });
      return false;
    }
  },

  getSarRate: () => {
    return getSarRate(get().settings);
  },
}));

