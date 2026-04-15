import { create } from "zustand";
import api from "../services/axios";
import type { InvoiceStore } from "../types/invoice";

const useInvoiceStore = create<InvoiceStore>((set, get) => ({
  isLoading: false,
  isError: false,
  invoices: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/invoice/");

      const payload = response.data?.results || response.data.data;
      set({
        isLoading: false,
        invoices: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.post("/v1/invoice/", data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/v1/invoice/${data.id}/`, data);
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

      const response = await api.delete(`/v1/invoice/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  cancelInvoice: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/v1/invoice/${id}/cancel`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },

  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch("/v1/invoice/bulk-update/", payload);
      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default useInvoiceStore;
