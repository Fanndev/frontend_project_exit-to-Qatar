import { create } from "zustand";
import type { StaffStore } from "../types/staff";
import api from "../services/axios";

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
    try {
      set({ isLoading: true });

      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );

      const response = await api.post("/v1/accounts/staff/", cleanedData);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true, isLoading: false });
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

      const response = await api.patch(
        `/v1/accounts/staff/${cleanedData.id}/`,
        {
          ...cleanedData,
          password: cleanedData.password == "" ? null : cleanedData.password,
        },
      );
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.delete(`/v1/accounts/staff/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await api.patch(
        "/v1/accounts/staff/bulk-update/",
        payload,
      );
      if (response.status >= 200 && response.status < 300) get().getAllData();
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default useStaffStore;
