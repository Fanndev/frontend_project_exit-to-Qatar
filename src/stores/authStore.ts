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

      // Backend now returns only access token (no refresh token)
      const accessToken = response.data.access;
      localStorage.setItem("accessToken", accessToken);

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
    localStorage.removeItem("accessToken");
    set({ isError: true, accessToken: "", userId: 0 });
    toast.info("Anda telah keluar dari sistem.");
  },

  checkCredential: async () => {
    try {
      set({ isLoading: true });
      const accessToken = localStorage.getItem("accessToken");

      if (!accessToken) {
        set({ isLoading: false, isError: true });
        return;
      }

      const decoded = decodeToken(accessToken);
      if (decoded && decoded.exp) {
        const expDate = new Date(decoded.exp * 1000);
        const now = new Date();

        if (now > expDate) {
          localStorage.removeItem("accessToken");
          set({ isLoading: false, isError: true });
          return;
        }
      }

      set({ isLoading: false, isError: false, accessToken });
    } catch (e) {
      set({ isLoading: false, isError: true });
    }
  },
}));
