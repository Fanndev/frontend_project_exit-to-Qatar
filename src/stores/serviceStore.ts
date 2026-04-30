import { create } from "zustand";
import api from "../services/axios";
import type { ServiceStore } from "../types/service";
import { useLoadingStore } from "./loadingStore";

const useServiceStore = create<ServiceStore>((set, get) => ({
  isLoading: false,
  isError: false,
  services: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/paket/");

      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);

      set({
        isLoading: false,
        services: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data) => {
    return await useLoadingStore.getState().execute(
      async () => {
        const cleanedData = Object.fromEntries(
          Object.entries(data).filter(
            ([_, value]) => value !== "" && value !== null && value !== undefined,
          ),
        );
        return await api.post("/v1/paket/", cleanedData);
      },
      {
        successMessage: "Paket berhasil ditambahkan.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  updateData: async (data) => {
    return await useLoadingStore.getState().execute(
      async () => {
        const cleanedData = Object.fromEntries(
          Object.entries(data).filter(
            ([_, value]) => value !== "" && value !== null && value !== undefined,
          ),
        );
        return await api.patch(`/v1/paket/${cleanedData.id}/`, cleanedData);
      },
      {
        successMessage: "Data paket berhasil diperbarui.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  deleteData: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.delete(`/v1/paket/${id}/`),
      {
        successMessage: "Paket berhasil dihapus.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  bulkUpdateData: async (payload) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch("/v1/paket/bulk-update/", payload),
      {
        successMessage: "Berhasil memperbarui data massal.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  bulkDeleteData: async (ids: (string | number)[]) => {
    await useLoadingStore.getState().execute(
      async () => {
        // Assuming backend supports bulk delete or we iterate if not.
        // Documentation says "Hapus = hapus permanen". 
        // I will implement it by mapping all deletions if bulk endpoint doesn't exist,
        // but typically v1/paket/bulk-delete/ would be better.
        // Let's check Agent.md if bulk delete is mentioned... it is not.
        // So I'll do Promise.all for now or wait... 
        // Actually I'll use a loop to avoid hitting rate limits if many items.
        for (const id of ids) {
          await api.delete(`/v1/paket/${id}/`);
        }
      },
      {
        successMessage: `${ids.length} Paket berhasil dihapus permanen.`,
        onSuccess: () => get().getAllData(),
      }
    );
  },
}));

export default useServiceStore;
