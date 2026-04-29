import { create } from "zustand";
import { jamaahService } from "../services/jamaah.service";
import type { Jamaah, JamaahFilterParams, JamaahPagination } from "../types/jamaah";
import { toast } from "react-toastify";

interface JamaahState {
  jamaahList: Jamaah[];
  pagination: JamaahPagination | null;
  filters: JamaahFilterParams;
  loading: boolean;
  error: string | null;

  // Actions
  setFilters: (filters: Partial<JamaahFilterParams>) => void;
  fetchJamaah: () => Promise<void>;
  deleteJamaah: (id: number) => Promise<void>;
  resetFilters: () => void;
}

export const useJamaahStore = create<JamaahState>((set, get) => ({
  jamaahList: [],
  pagination: null,
  filters: {
    page: 1,
    page_size: 25,
    search: "",
    status: "",
    passport_status: "",
    visa_status: "",
    package: "",
  },
  loading: false,
  error: null,

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters, page: newFilters.page || 1 }
    }));
    get().fetchJamaah();
  },

  resetFilters: () => {
    set({
      filters: {
        page: 1,
        page_size: 25,
        search: "",
        status: "",
        passport_status: "",
        visa_status: "",
        package: "",
      }
    });
    get().fetchJamaah();
  },

  fetchJamaah: async () => {
    set({ loading: true, error: null });
    try {
      const response = await jamaahService.getJamaahList(get().filters);
      if (response.status) {
        set({
          jamaahList: response.data,
          pagination: response.pagination,
          loading: false
        });
      } else {
        set({ error: response.message, loading: false });
      }
    } catch (err: any) {
      set({ error: err.message || "Failed to fetch data", loading: false });
    }
  },

  deleteJamaah: async (id: number) => {
    try {
      const response = await jamaahService.deleteJamaah(id);
      if (response.status) {
        toast.success("Jamaah berhasil dihapus");
        get().fetchJamaah();
      } else {
        toast.error(response.message);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus jamaah");
    }
  },
}));
