import { create } from "zustand";
import api from "../services/axios";
import type { CustomerStore } from "../types/customer";

const useCustomerStore = create<CustomerStore>((set, get) => ({
  isLoading: false,
  isError: false,
  customers: [],

  getAllData: async () => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/jamaah/");
      const payload = response.data?.results || response.data.data;
      set({
        isLoading: false,
        customers: Array.isArray(payload) ? payload : [],
      });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },

  createData: async (data) => {
    try {
      set({ isLoading: true });
      const formData = new FormData();

      Object.entries(data).forEach(([key, value]) => {
        // 1. Filter nilai kosong (null, undefined, atau string kosong)
        if (value === null || value === undefined || value === "") return;

        // 2. Append data berdasarkan tipenya
        if (value instanceof File || value instanceof Blob) {
          formData.append(key, value);
        } else if (value instanceof Date) {
          formData.append(key, value.toISOString());
        } else {
          formData.append(key, String(value));
        }
      });

      // Jangan set Content-Type secara manual jika menggunakan Axios + FormData
      // agar browser bisa menyisipkan 'boundary' secara otomatis
      const response = await api.post("/v1/jamaah/", formData);

      if (response.status >= 200 && response.status < 300) {
        await get().getAllData();
      }
      set({ isLoading: false });
    } catch (e) {
      console.error("Create Error:", e);
      set({ isError: true, isLoading: false });
    }
  },

  updateData: async (data) => {
    try {
      set({ isLoading: true });
      const formData = new FormData();
      const id = data.id;

      Object.entries(data).forEach(([key, value]) => {
        if (key === "id") return;

        // KRUSIAL: Jika nilainya adalah string URL (dari database),
        // abaikan dan jangan masukkan ke FormData.
        if (typeof value === "string" && value.startsWith("http")) return;

        // Filter nilai kosong
        if (value === null || value === undefined || value === "") return;

        if (value instanceof File || value instanceof Blob) {
          formData.append(key, value);
        } else if (value instanceof Date) {
          formData.append(key, value.toISOString());
        } else {
          formData.append(key, String(value));
        }
      });

      // Gunakan PATCH dengan FormData
      const response = await api.patch(`/v1/jamaah/${id}/`, formData);

      if (response.status >= 200 && response.status < 300) {
        await get().getAllData();
      }
      set({ isLoading: false });
    } catch (e: any) {
      // Intip pesan error spesifik dari backend (biasanya di e.response.data)
      console.error("Update Error Detail:", e.response?.data || e);
      set({ isError: true, isLoading: false });
    }
  },

  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      const response = await api.delete(`/v1/jamaah/${id}/`);
      if (response.status >= 200 && response.status < 300) {
        await get().getAllData();
      }
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },

  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch("/v1/jamaah/bulk-update/", payload);
      if (response.status >= 200 && response.status < 300) {
        await get().getAllData();
      }
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
}));

export default useCustomerStore;
