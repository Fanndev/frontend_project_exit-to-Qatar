import { create } from "zustand";
import api from "../services/axios";
import type { PaymentStore } from "../types/payment";

const usePaymentStore = create<PaymentStore>((set, get) => ({
  isLoading: false,
  isError: false,
  payments: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/payment/");

      const payload = response.data?.results || response.data.data;
      set({
        isLoading: false,
        payments: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.post("/v1/payment/", data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/v1/payment/${data.id}/`, data);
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

      const response = await api.delete(`/v1/payment/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },

  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch("/v1/payment/bulk-update/", payload);
      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default usePaymentStore;
