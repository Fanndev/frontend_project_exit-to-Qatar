import { create } from "zustand";
import api from "../services/axios";
import type { ServiceStore } from "../types/service";

const useServiceStore = create<ServiceStore>((set, get) => ({
  isLoading: false,
  isError: false,
  services: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/paket/");

      const payload = response.data?.results || response.data;

      set({
        isLoading: false,
        services: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });

      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );

      const response = await api.post("/v1/paket/", cleanedData);

      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });

      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );

      const response = await api.patch(
        `/v1/paket/${cleanedData.id}/`,
        cleanedData,
      );

      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.delete(`/v1/paket/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch("/v1/paket/bulk-update/", payload);
      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
}));

export default useServiceStore;
