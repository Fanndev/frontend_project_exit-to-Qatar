import { create } from "zustand";
import type { StaffStore } from "../types/staff";
import api from "../services/axios";

const useStaffStore = create<StaffStore>((set) => ({
  isLoading: false,
  isError: false,
  staff: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/accounts/staff");
      console.log(response.data);

      set({ isLoading: false, staff: response.data });
    } catch (e) {
      set({ isError: true });
    }
  },
}));

export default useStaffStore;
