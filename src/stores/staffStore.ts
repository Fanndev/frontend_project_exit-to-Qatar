import { create } from "zustand";
import type { StaffStore } from "../types/staff";
import api from "../services/axios";
import { useLoadingStore } from "./loadingStore";

const useStaffStore = create<StaffStore>((set, get) => ({
  isLoading: false,
  isError: false,
  staffs: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/accounts/staff/");

      set({ isLoading: false, staffs: response.data });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => {
        const cleanedData = Object.fromEntries(
          Object.entries(data).filter(
            ([_, value]) => value !== "" && value !== null && value !== undefined,
          ),
        );
        return await api.post("/v1/accounts/staff/", cleanedData);
      },
      {
        successMessage: "Staf berhasil ditambahkan.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  updateData: async (data) => {
    await useLoadingStore.getState().execute(
      async () => {
        const cleanedData = Object.fromEntries(
          Object.entries(data).filter(
            ([_, value]) => value !== "" && value !== null && value !== undefined,
          ),
        );
        return await api.patch(`/v1/accounts/staff/${cleanedData.id}/`, {
          ...cleanedData,
          password: cleanedData.password == "" ? null : cleanedData.password,
        });
      },
      {
        successMessage: "Data staf berhasil diperbarui.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  deleteData: async (id) => {
    await useLoadingStore.getState().execute(
      async () => await api.delete(`/v1/accounts/staff/${id}/`),
      {
        successMessage: "Staf berhasil dihapus.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
  bulkUpdateData: async (payload) => {
    await useLoadingStore.getState().execute(
      async () => await api.patch("/v1/accounts/staff/bulk-update/", payload),
      {
        successMessage: "Berhasil memperbarui data massal.",
        onSuccess: () => get().getAllData(),
      },
    );
  },
}));

export default useStaffStore;
