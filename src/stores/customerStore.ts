import { create } from "zustand";
import api from "../services/axios";
import type { CustomerStore } from "../types/customer";
import { useLoadingStore } from "./loadingStore";

const useCustomerStore = create<CustomerStore>((set, get) => ({
  isLoading: false,
  isError: false,
  customers: [],

  getAllData: async () => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/jamaah/?page_size=100");
      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      set({
        isLoading: false,
        customers: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },

  createData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => {
        const formData = new FormData();

        Object.entries(data).forEach(([key, value]) => {
          if (value === null || value === undefined || value === "") return;

          if (value instanceof File || value instanceof Blob) {
            formData.append(key, value);
          } else if (value instanceof Date) {
            formData.append(key, value.toISOString());
          } else {
            formData.append(key, String(value));
          }
        });

        return await api.post("/v1/jamaah/", formData);
      },
      {
        successMessage: "Jamaah berhasil didaftarkan",
        onSuccess: () => get().getAllData(),
      },
    );
  },

  updateData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => {
        const formData = new FormData();
        const id = data.id;

        Object.entries(data).forEach(([key, value]) => {
          if (key === "id") return;
          if (typeof value === "string" && value.startsWith("http")) return;
          if (value === null || value === undefined || value === "") return;

          if (value instanceof File || value instanceof Blob) {
            formData.append(key, value);
          } else if (value instanceof Date) {
            formData.append(key, value.toISOString());
          } else {
            formData.append(key, String(value));
          }
        });

        return await api.patch(`/v1/jamaah/${id}/`, formData);
      },
      {
        successMessage: "Data jamaah berhasil diperbarui",
        onSuccess: () => get().getAllData(),
      },
    );
  },

  deleteData: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.delete(`/v1/jamaah/${id}/`),
      {
        successMessage: "Data jamaah berhasil dihapus",
        onSuccess: () => get().getAllData(),
      },
    );
  },

  bulkUpdateData: async (payload) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch("/v1/jamaah/bulk-update/", payload),
      {
        successMessage: "Berhasil memperbarui data massal",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  checkInByQR: async (qrToken) => {
    return await useLoadingStore.getState().execute(
      async () => await api.post("/v1/jamaah/check-in/", { qr_token: qrToken }),
      {
        successMessage: "Check-in berhasil! Jamaah terverifikasi.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
}));

export default useCustomerStore;
