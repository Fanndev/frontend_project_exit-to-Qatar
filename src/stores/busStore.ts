import { create } from "zustand";
import api from "../services/axios";
import type { BusStore } from "../types/bus";

const useBusStore = create<BusStore>((set, get) => ({
  isLoading: false,
  isError: false,
  buses: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/bus/");

      set({ isLoading: false, buses: response.data.data });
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

      const response = await api.post("/v1/bus/", cleanedData);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      console.log(e);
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
        `/v1/bus/${cleanedData.id}/`,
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

      const response = await api.delete(`/v1/bus/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  cancelBus: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/v1/bus/${id}/cancel/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch("/v1/bus/bulk-update/", payload);
      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
}));

export default useBusStore;
