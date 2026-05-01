import { create } from "zustand";
import api from "../services/axios";
import type { ServiceStore } from "../types/service";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const useServiceStore = create<ServiceStore>((set, get) => ({
  isLoading: false,
  isError: false,
  services: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/paket/");

      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);

      set({
        isLoading: false,
        services: Array.isArray(payload) ? payload : [],
      });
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
      const response = await api.post("/v1/paket/", cleanedData);
      toast.success("Paket berhasil ditambahkan.");
      get().getAllData();
      return response.data;
    } catch (e) {
      handleApiError(e, "Gagal menambahkan paket");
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
      const response = await api.patch(`/v1/paket/${cleanedData.id}/`, cleanedData);
      toast.success("Data paket berhasil diperbarui.");
      get().getAllData();
      return response.data;
    } catch (e) {
      handleApiError(e, "Gagal memperbarui paket");
    } finally {
      set({ isLoading: false });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/paket/${id}/`);
      toast.success("Paket berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus paket");
    } finally {
      set({ isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/paket/bulk-update/", payload);
      toast.success("Berhasil memperbarui data massal.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data massal");
    } finally {
      set({ isLoading: false });
    }
  },
  bulkDeleteData: async (ids: (string | number)[]) => {
    await useLoadingStore.getState().execute(
      async () => {
        // Assuming backend supports bulk delete or we iterate if not.
        // Documentation says "Hapus = hapus permanen". 
        // I will implement it by mapping all deletions if bulk endpoint doesn't exist,
        // but typically v1/paket/bulk-delete/ would be better.
        // Let's check Agent.md if bulk delete is mentioned... it is not.
        // So I'll do Promise.all for now or wait... 
        // Actually I'll use a loop to avoid hitting rate limits if many items.
        for (const id of ids) {
          await api.delete(`/v1/paket/${id}/`);
        }
      },
      {
        successMessage: `${ids.length} Paket berhasil dihapus permanen.`,
        onSuccess: () => get().getAllData(),
      }
      toast.success(`${ids.length} Paket berhasil dihapus permanen.`);
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus beberapa paket");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useServiceStore;
