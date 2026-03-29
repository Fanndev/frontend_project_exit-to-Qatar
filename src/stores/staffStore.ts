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

      const response = await api.get("/accounts/staff/");

      set({ isLoading: false, staffs: response.data });
    } catch (e) {
      set({ isError: true });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.post("/accounts/staff/", data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });

      const response = await api.patch(`/accounts/staff/${data.id}/`, data);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });

      const response = await api.delete(`/accounts/staff/${id}/`);
      if (response.status >= 200 && response.status < 300) get().getAllData();

      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default useStaffStore;
