import { create } from "zustand";
import api from "../services/axios";
import type { PaymentHistory } from "../types/payment";
import { useLoadingStore } from "./loadingStore";

interface PaymentStore {
  isLoading: boolean;
  isError: boolean;
  payments: PaymentHistory[];
  getAllData: () => Promise<void>;
  createData: (data: any) => Promise<void>;
  updateData: (data: { id: number;[key: string]: any }) => Promise<void>;
  deleteData: (id: number) => Promise<void>;
  bulkUpdateData: (payload: any[]) => Promise<void>;
}

const usePaymentStore = create<PaymentStore>((set, get) => ({
  isLoading: false,
  isError: false,
  payments: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/payment/");

      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      set({
        isLoading: false,
        payments: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true });
    }
  },
  createData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => await api.post("/v1/payment/", data),
      {
        successMessage: "Pembayaran berhasil dicatat.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  updateData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch(`/v1/payment/${data.id}/`, data),
      {
        successMessage: "Data pembayaran berhasil diperbarui.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  deleteData: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.delete(`/v1/payment/${id}/`),
      {
        successMessage: "Catatan pembayaran berhasil dihapus.",
        onSuccess: () => get().getAllData(),
      },
    );
  },

  bulkUpdateData: async (payload) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch("/v1/payment/bulk-update/", payload),
      {
        successMessage: "Berhasil memperbarui data massal.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
}));

export default usePaymentStore;
