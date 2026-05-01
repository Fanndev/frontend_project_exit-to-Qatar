import { create } from "zustand";
import api from "../services/axios";
import type { Invoice } from "../types/invoice";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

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
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data: any) => {
    try {
      set({ isLoading: true });
      await api.post("/v1/invoice/", data);
      toast.success("Invoice berhasil dibuat.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal membuat invoice");
    } finally {
      set({ isLoading: false });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });
      const { id, ...payload } = data;
      await api.patch(`/v1/invoice/${id}/`, payload);
      toast.success("Invoice berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui invoice");
    } finally {
      set({ isLoading: false });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/invoice/${id}/`);
      toast.success("Invoice berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus invoice");
    } finally {
      set({ isLoading: false });
    }
  },
  downloadInvoice: async (id) => {
    try {
      set({ isLoading: true });
      const response = await api.get(`/v1/invoice/${id}/download/`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `invoice-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      toast.success("Unduhan invoice dimulai.");
    } catch (e) {
      handleApiError(e, "Gagal mengunduh invoice");
    } finally {
      set({ isLoading: false });
    }
  },
  cancelInvoice: async (id) => {
    try {
      set({ isLoading: true });
      await api.patch(`/v1/invoice/${id}/cancel`);
      toast.success("Invoice berhasil dibatalkan.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal membatalkan invoice");
    } finally {
      set({ isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/invoice/bulk-update/", payload);
      toast.success("Berhasil memperbarui data massal.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data massal");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useInvoiceStore;
