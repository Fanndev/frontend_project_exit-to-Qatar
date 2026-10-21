import { create } from "zustand";
import api from "../services/axios";
import type { ServiceStore } from "../types/service";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import { useAuthStore } from "./authStore";

let saveVersion = 0;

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
    const session = useAuthStore.getState();
    const version = ++saveVersion;
    const active = () => useAuthStore.getState().accessToken === session.accessToken && useAuthStore.getState().role === session.role;
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== undefined,
        ),
      );
      const response = await api.post("/v1/paket/", cleanedData, { headers: { Authorization: `Bearer ${session.accessToken}` } });
      if (!active()) return;
      toast.success("Paket berhasil ditambahkan.");
      get().getAllData();
      return response.data;
    } catch (e) {
      if (!active()) return;
      handleApiError(e, "Gagal menambahkan paket");
      throw e;
    } finally {
      if (version === saveVersion) set({ isLoading: false });
    }
  },
  updateData: async (data) => {
    const session = useAuthStore.getState();
    const version = ++saveVersion;
    const active = () => useAuthStore.getState().accessToken === session.accessToken && useAuthStore.getState().role === session.role;
    try {
      set({ isLoading: true });
      const { id, ...fields } = data;
      const cleanedData = Object.fromEntries(
        Object.entries(fields).filter(
          ([_, value]) => value !== "" && value !== undefined,
        ),
      );
      const response = await api.patch(`/v1/paket/${id}/`, cleanedData, { headers: { Authorization: `Bearer ${session.accessToken}` } });
      if (!active()) return;
      toast.success("Data paket berhasil diperbarui.");
      get().getAllData();
      return response.data;
    } catch (e) {
      if (!active()) return;
      handleApiError(e, "Gagal memperbarui paket");
      throw e;
    } finally {
      if (version === saveVersion) set({ isLoading: false });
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
    try {
      set({ isLoading: true });
      for (const id of ids) {
        await api.delete(`/v1/paket/${id}/`);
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
