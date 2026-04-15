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
      console.log(get().buses);
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.post("/v1/bus/", data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/v1/bus/${data.id}/`, data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.delete(`/v1/bus/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  cancelBus: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/v1/bus/${id}/cancel/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch("/v1/bus/bulk-update/", payload);
      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default useBusStore;
