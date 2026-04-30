import { create } from "zustand";
import api from "../services/axios";
import type { Invoice } from "../types/invoice";
import { useLoadingStore } from "./loadingStore";

interface InvoiceStore {
  isLoading: boolean;
  isError: boolean;
  invoices: Invoice[];
  getAllData: () => Promise<void>;
  createData: (data: any) => Promise<void>;
  updateData: (data: { id: number;[key: string]: any }) => Promise<void>;
  deleteData: (id: number) => Promise<void>;
  downloadInvoice: (id: number) => Promise<void>;
  cancelInvoice: (id: number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

const useInvoiceStore = create<InvoiceStore>((set, get) => ({
  isLoading: false,
  isError: false,
  invoices: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/invoice/");

      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      set({
        isLoading: false,
        invoices: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true });
    }
  },
  createData: async (data: any) => {
    await useLoadingStore.getState().execute(
      async () => await api.post("/v1/invoice/", data),
      {
        successMessage: "Invoice berhasil dibuat.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  updateData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => {
        const { id, ...payload } = data;
        return await api.patch(`/v1/invoice/${id}/`, payload);
      },
      {
        successMessage: "Invoice berhasil diperbarui.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  deleteData: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.delete(`/v1/invoice/${id}/`),
      {
        successMessage: "Invoice berhasil dihapus.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  downloadInvoice: async (id) => {
    await useLoadingStore.getState().execute(
      async () => {
        const response = await api.get(`/v1/invoice/${id}/download/`, {
          responseType: "blob",
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `invoice-${id}.pdf`);
        document.body.appendChild(link);
        link.click();
        return response;
      },
      {
        successMessage: "Unduhan invoice dimulai.",
      },
    );
  },
  cancelInvoice: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch(`/v1/invoice/${id}/cancel`),
      {
        successMessage: "Invoice berhasil dibatalkan.",
        onSuccess: () => get().getAllData(),
      },
    );
  },

  bulkUpdateData: async (payload) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch("/v1/invoice/bulk-update/", payload),
      {
        successMessage: "Berhasil memperbarui data massal.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
}));

export default useInvoiceStore;
