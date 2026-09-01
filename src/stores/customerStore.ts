import { create } from "zustand";
import api from "../services/axios";
import type { CustomerStore } from "../types/customer";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const useCustomerStore = create<CustomerStore>((set, get) => ({
  isLoading: false,
  isError: false,
  customers: [],
  totalCount: 0,

  getAllData: async () => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/jamaah/?page_size=10000");
      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      const count = response.data?.pagination?.count ?? response.data?.count ?? (Array.isArray(payload) ? payload.length : 0);
      set({
        isLoading: false,
        customers: Array.isArray(payload) ? payload : [],
        totalCount: typeof count === "number" ? count : (Array.isArray(payload) ? payload.length : 0),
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
        if (value === null || value === undefined || value === "") return;

        if (value instanceof File || value instanceof Blob) {
          formData.append(key, value);
        } else if (value instanceof Date) {
          formData.append(key, value.toISOString());
        } else {
          formData.append(key, String(value));
        }
      });

      await api.post("/v1/jamaah/", formData);
      toast.success("Jamaah berhasil didaftarkan");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal mendaftarkan jamaah");
    } finally {
      set({ isLoading: false });
    }
  },

  updateData: async (data) => {
    try {
      set({ isLoading: true });
      const formData = new FormData();
      const id = data.id;

      // Fields that are photos/files — skip if they're still an unchanged URL
      const photoFields = ["passport_photo", "ktp_photo"];

      Object.entries(data).forEach(([key, value]) => {
        if (key === "id") return;

        // Skip photo fields that are unchanged URLs (server-side URLs starting with http)
        if (photoFields.includes(key)) {
          if (typeof value === "string" && value.startsWith("http")) return; // unchanged
          if (value instanceof File || value instanceof Blob) {
            formData.append(key, value); // new file uploaded
          }
          return;
        }

        // For all other fields, skip only null/undefined — allow "" to clear a field
        if (value === null || value === undefined) return;

        if (value instanceof File || value instanceof Blob) {
          formData.append(key, value);
        } else if (value instanceof Date) {
          formData.append(key, value.toISOString());
        } else {
          formData.append(key, String(value));
        }
      });

      await api.patch(`/v1/jamaah/${id}/`, formData);
      toast.success("Data jamaah berhasil diperbarui");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data jamaah");
    } finally {
      set({ isLoading: false });
    }
  },

  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/jamaah/${id}/`);
      toast.success("Data jamaah berhasil dihapus");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus jamaah");
    } finally {
      set({ isLoading: false });
    }
  },

  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/jamaah/bulk-update/", payload);
      toast.success("Berhasil memperbarui data massal");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data massal");
    } finally {
      set({ isLoading: false });
    }
  },

  checkInByQR: async (qrToken) => {
    try {
      set({ isLoading: true });
      const response = await api.post("/v1/jamaah/check-in/", { qr_token: qrToken });
      toast.success("Check-in berhasil! Jamaah terverifikasi.");
      get().getAllData();
      return response.data;
    } catch (e) {
      handleApiError(e, "Gagal melakukan check-in");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useCustomerStore;
