import { create } from "zustand";
import type { UserStore } from "../types/users";

export const useUser = create<UserStore>((set) => ({
  isLoading: false,
  isError: false,
  user: { name: "" },

  login: async () => {
    try {
      set({ isLoading: true });
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
  logout: async () => {
    try {
      set({ isLoading: true });
      set({ isLoading: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));
