import { create } from "zustand";
import { toast } from "react-toastify";
import api from "../services/axios";

interface SettingsState {
  settings: Record<string, string>;
  isLoading: boolean;
  
  fetchSettings: () => Promise<void>;
  updateSettings: (data: Record<string, string>) => Promise<boolean>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: {},
  isLoading: false,

  fetchSettings: async () => {
    set({ isLoading: true });
    try {
      const response = await api.get("/v1/core/settings/");
      set({ settings: response.data, isLoading: false });
    } catch (error) {
      console.error("Gagal mengambil pengaturan:", error);
      toast.error("Gagal mengambil pengaturan sistem.");
      set({ isLoading: false });
    }
  },

  updateSettings: async (data: Record<string, string>) => {
    set({ isLoading: true });
    try {
      const response = await api.post("/v1/core/settings/", data);
      set({ settings: response.data, isLoading: false });
      toast.success("Pengaturan berhasil disimpan.");
      return true;
    } catch (error) {
      console.error("Gagal menyimpan pengaturan:", error);
      toast.error("Gagal menyimpan pengaturan sistem.");
      set({ isLoading: false });
      return false;
    }
  },
}));
