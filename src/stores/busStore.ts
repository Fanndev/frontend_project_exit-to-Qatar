import { create } from "zustand";
import api from "../services/axios";
import type { BusStore } from "../types/bus";
import { useLoadingStore } from "./loadingStore";

const useBusStore = create<BusStore>((set, get) => ({
  isLoading: false,
  isError: false,
  buses: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/bus/?page_size=100");
      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);

      set({ isLoading: false, buses: Array.isArray(payload) ? payload : [] });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => {
        const cleanedData = Object.fromEntries(
          Object.entries(data).filter(
            ([_, value]) => value !== "" && value !== null && value !== undefined,
          ),
        );
        return await api.post("/v1/bus/", cleanedData);
      },
      {
        successMessage: "Bus berhasil ditambahkan.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  updateData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => {
        const cleanedData = Object.fromEntries(
          Object.entries(data).filter(
            ([_, value]) => value !== "" && value !== null && value !== undefined,
          ),
        );
        return await api.patch(`/v1/bus/${cleanedData.id}/`, cleanedData);
      },
      {
        successMessage: "Data bus berhasil diperbarui.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  deleteData: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.delete(`/v1/bus/${id}/`),
      {
        successMessage: "Bus berhasil dihapus.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  cancelBus: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch(`/v1/bus/${id}/cancel/`),
      {
        successMessage: "Bus berhasil dibatalkan.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  bulkUpdateData: async (payload) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch("/v1/bus/bulk-update/", payload),
      {
        successMessage: "Berhasil melakukan pembaruan massal.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
}));

export default useBusStore;
