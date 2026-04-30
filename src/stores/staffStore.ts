import { create } from "zustand";
import type { StaffStore } from "../types/staff";
import api from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const useStaffStore = create<StaffStore>((set, get) => ({
  isLoading: false,
  isError: false,
  staffs: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/accounts/staff/");
      const payload = response.data?.results ?? response.data?.data ?? response.data;
      set({ isLoading: false, staffs: Array.isArray(payload) ? payload : [] });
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
      await api.post("/v1/accounts/staff/", cleanedData);
      toast.success("Staf berhasil ditambahkan.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menambahkan staf");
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
      await api.patch(`/v1/accounts/staff/${cleanedData.id}/`, {
        ...cleanedData,
        password: cleanedData.password == "" ? null : cleanedData.password,
      });
      toast.success("Data staf berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui staf");
    } finally {
      set({ isLoading: false });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/accounts/staff/${id}/`);
      toast.success("Staf berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus staf");
    } finally {
      set({ isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/accounts/staff/bulk-update/", payload);
      toast.success("Berhasil memperbarui data massal.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data massal");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useStaffStore;
