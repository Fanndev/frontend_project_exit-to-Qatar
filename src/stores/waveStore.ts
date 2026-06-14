import { create } from "zustand";
import api from "../services/axios";
import type { Wave, WaveRequest } from "../types/wave";
import { toast } from "react-toastify";

interface WaveState {
  waves: Wave[];
  simpleWaves: { id: number; wave_name: string }[];
  loading: boolean;
  pagination: {
    nextUrl: string | null;
    prevUrl: string | null;
    currentPage: number;
    totalPages: number;
  };
  getAllWaves: (page?: number, pageSize?: number) => Promise<void>;
  getSimpleWaves: () => Promise<void>;
  createWave: (data: WaveRequest) => Promise<void>;
  updateWave: (id: number, data: WaveRequest) => Promise<void>;
  deleteWave: (id: number) => Promise<void>;
}

const useWaveStore = create<WaveState>((set, get) => ({
  waves: [],
  simpleWaves: [],
  loading: false,
  pagination: { nextUrl: null, prevUrl: null, currentPage: 1, totalPages: 1 },

  getAllWaves: async (page = 1, pageSize = 10) => {
    set({ loading: true });
    try {
      const response = await api.get(`/v1/departure/waves/?page=${page}&page_size=${pageSize}`);
      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      set({
        waves: Array.isArray(payload) ? payload : [],
        pagination: {
          nextUrl: response.data.next || null,
          prevUrl: response.data.previous || null,
          currentPage: page,
          totalPages: Math.ceil((response.data.count || 0) / pageSize) || 1,
        },
      });
    } catch (error: any) {
      console.error("Fetch waves failed:", error);
      toast.error("Gagal mengambil data gelombang.");
    } finally {
      set({ loading: false });
    }
  },

  getSimpleWaves: async () => {
    try {
      const response = await api.get(`/v1/departure/waves/simple/`);
      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      set({ simpleWaves: Array.isArray(payload) ? payload : [] });
    } catch (error: any) {
      console.error("Fetch simple waves failed:", error);
    }
  },

  createWave: async (data: WaveRequest) => {
    set({ loading: true });
    try {
      await api.post(`/v1/departure/waves/`, data);
      toast.success("Gelombang berhasil ditambahkan!");
      get().getAllWaves();
    } catch (error: any) {
      console.error("Create wave failed:", error);
      toast.error("Gagal menambahkan gelombang.");
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  updateWave: async (id: number, data: WaveRequest) => {
    set({ loading: true });
    try {
      await api.put(`/v1/departure/waves/${id}/`, data);
      toast.success("Gelombang berhasil diperbarui!");
      get().getAllWaves();
    } catch (error: any) {
      console.error("Update wave failed:", error);
      toast.error("Gagal memperbarui gelombang.");
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  deleteWave: async (id: number) => {
    set({ loading: true });
    try {
      await api.delete(`/v1/departure/waves/${id}/`);
      toast.success("Gelombang berhasil dihapus!");
      get().getAllWaves();
    } catch (error: any) {
      console.error("Delete wave failed:", error);
      toast.error("Gagal menghapus gelombang.");
      throw error;
    } finally {
      set({ loading: false });
    }
  },
}));

export default useWaveStore;
