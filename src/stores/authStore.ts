import { create } from "zustand";
import type { AuthStore } from "../types/auth";
import { publicApi } from "../services/axios";
import decodeToken from "../utils/decodeToken";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

export const useAuthStore = create<AuthStore>((set) => ({
  isLoading: false,
  isError: true,
  userId: 0,
  accessToken: "",

  login: async (payload: { username: string; password: string }) => {
    try {
      set({ isLoading: true });
      const response = await publicApi.post("/v1/accounts/login/", payload);

      const refreshToken = response.data.refresh;
      localStorage.setItem("refreshToken", refreshToken);

      const accessToken = response.data.access;
      const decoded = decodeToken(accessToken);
      const username = decoded.username || decoded.name || "Admin";
      const role = decoded.is_superuser ? "Super Admin" : (decoded.is_staff ? "Staf Admin" : "User");

      set({ isError: false, accessToken: accessToken, isLoading: false });
      toast.success(`Selamat datang, ${username}! Anda masuk sebagai ${role}.`);
      return true;
    } catch (e) {
      set({ isError: true, isLoading: false });
      handleApiError(e, "Gagal masuk. Periksa username dan password Anda.");
      return false;
    }
  },

  logout: async () => {
    localStorage.removeItem("refreshToken");
    set({ isError: true, accessToken: "", userId: 0 });
    toast.info("Anda telah keluar dari sistem.");
  },

  refreshToken: async () => {
    try {
      set({ isLoading: true });
      const response = await publicApi.post("/v1/accounts/refresh/", {
        refresh: localStorage.getItem("refreshToken"),
      });
      const accessToken = response.data.access;
      set({ isLoading: false, isError: false, accessToken: accessToken });
    } catch (e) {
      set({ isLoading: false, isError: true });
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
      set({ isLoading: false, isError: true });
    }
  },
}));
