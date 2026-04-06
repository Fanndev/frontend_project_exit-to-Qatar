import { create } from "zustand";
import type { AuthStore } from "../types/auth";
import { authApi } from "../services/axios";
import decodeToken from "../utils/decodeToken";

export const useAuthStore = create<AuthStore>((set) => ({
  isLoading: false,
  isError: true,
  userId: 0,
  accessToken: "",
  login: async (payload: { username: string; password: string }) => {
    try {
      set({ isLoading: true });
      const response = await authApi.post("/v1/accounts/login/", payload);

      const refreshToken = response.data.refresh;
      localStorage.setItem("refreshToken", refreshToken);

      const accessToken = response.data.access;
      set({ isLoading: false, isError: false, accessToken: accessToken });
      return true;
    } catch (e) {
      set({ isError: true, isLoading: false });
      return false;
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
  refreshToken: async () => {
    try {
      set({ isLoading: true });

      const response = await authApi.post("/v1/accounts/refresh/", {
        refresh: localStorage.getItem("refreshToken"),
      });

      const accessToken = response.data.access;

      set({ isLoading: false, isError: false, accessToken: accessToken });
    } catch (e) {
      set({ isError: true });
    }
  },
  checkCredential: async () => {
    try {
      set({ isLoading: true });

      const refreshToken = localStorage.getItem("refreshToken");

      if (!refreshToken) {
        set({ isLoading: false, isError: true });
        return;
      }

      const decoded = decodeToken(refreshToken);
      const expDate = new Date(decoded.exp * 1000);
      const now = new Date();

      if (now > expDate) {
        set({ isLoading: false, isError: true });
        return;
      }

      set({ isLoading: false, isError: false });
    } catch (e) {
      set({ isError: true });
    }
  },
}));
