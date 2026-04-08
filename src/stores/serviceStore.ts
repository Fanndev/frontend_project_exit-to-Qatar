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
      set({ isLoading: false, services: Array.isArray(payload) ? payload : [] });
    } catch (e) {
      set({ isError: true });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.post("/v1/paket/", data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/v1/paket/${data.id}/`, data);
      console.log(response.data);

      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.delete(`/v1/paket/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch("/v1/paket/bulk-update/", payload);
      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default useServiceStore;
