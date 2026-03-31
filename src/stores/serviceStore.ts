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

      const response = await api.get("/paket/");

      set({ isLoading: false, services: response.data });
    } catch (e) {
      set({ isError: true });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.post("/paket/", data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/paket/${data.id}/`, data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.delete(`/paket/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default useServiceStore;
