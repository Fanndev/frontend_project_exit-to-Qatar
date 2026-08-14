import { create } from "zustand";
import api from "../services/axios";
import type { BusStore } from "../types/bus";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const useBusStore = create<BusStore>((set, get) => ({
  isLoading: false,
  isError: false,
  buses: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/bus/?page_size=10000");
      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);

      set({ isLoading: false, buses: Array.isArray(payload) ? payload : [] });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );
      await api.post("/v1/bus/", cleanedData);
      toast.success("Bus berhasil ditambahkan.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menambahkan bus");
    } finally {
      set({ isLoading: false });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );
      await api.patch(`/v1/bus/${cleanedData.id}/`, cleanedData);
      toast.success("Data bus berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui bus");
    } finally {
      set({ isLoading: false });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/bus/${id}/`);
      toast.success("Bus berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus bus");
    } finally {
      set({ isLoading: false });
    }
  },
  deactivateBus: async (id, reason) => {
    try {
      set({ isLoading: true });
      await api.post(`/v1/bus/${id}/deactivate/`, { reason });
      toast.success("Bus berhasil dinonaktifkan.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menonaktifkan bus");
    } finally {
      set({ isLoading: false });
    }
  },
  reactivateBus: async (id) => {
    try {
      set({ isLoading: true });
      await api.post(`/v1/bus/${id}/reactivate/`);
      toast.success("Bus berhasil diaktifkan kembali.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal mengaktifkan bus");
    } finally {
      set({ isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/bus/bulk-update/", payload);
      toast.success("Berhasil melakukan pembaruan massal.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal pembaruan massal");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useBusStore;
