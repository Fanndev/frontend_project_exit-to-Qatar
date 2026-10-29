import { create } from "zustand";
import api, { publicApi } from "../services/axios";
import type { Paket, PaketResponse } from "../types/paket";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

interface PaketState {
  isLoading: boolean;
  isError: boolean;
  pakets: Paket[];
  selectedPaket: Paket | null;

  getAllData: (params?: any) => Promise<void>;
  getDetailData: (id: number | string) => Promise<void>;
  createData: (data: Partial<Paket>) => Promise<any>;
  updateData: (id: number | string, data: Partial<Paket>) => Promise<any>;
  deleteData: (id: number | string) => Promise<void>;
  setSelectedPaket: (paket: Paket | null) => void;
}

const usePaketStore = create<PaketState>((set, get) => ({
  isLoading: false,
  isError: false,
  pakets: [],
  selectedPaket: null,

  setSelectedPaket: (paket) => set({ selectedPaket: paket }),

  getAllData: async (params) => {
    try {
      set({ isLoading: true, isError: false, pakets: [] });
      const response = await publicApi.get<PaketResponse>("/v1/paket/", { params });
      const res = response.data;
      const payload = res.data ?? (res as any).results ?? res;
      if (res.status === false || !Array.isArray(payload)) throw new Error("Daftar paket tidak valid.");
      set({
        isLoading: false,
        pakets: payload,
      });
    } catch {
      set({ isError: true, isLoading: false, pakets: [] });
    }
  },

  getDetailData: async (id) => {
    try {
      set({ isLoading: true, isError: false });
      const response = await publicApi.get(`/v1/paket/${id}/`);
      set({
        isLoading: false,
        selectedPaket: response.data?.data ?? response.data,
      });
    } catch {
      set({ isError: true, isLoading: false });
    }
  },

  createData: async (data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([, v]) => v !== "" && v !== null && v !== undefined,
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

  updateData: async (id, data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([, v]) => v !== "" && v !== null && v !== undefined,
        ),
      );
      const response = await api.patch(`/v1/paket/${id}/`, cleanedData);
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
}));

export default usePaketStore;
