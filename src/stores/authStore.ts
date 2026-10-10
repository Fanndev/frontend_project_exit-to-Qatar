import { create } from "zustand";
import type { AccountRole, AuthStore } from "../types/auth";
import { publicApi } from "../services/axios";
import decodeToken from "../utils/decodeToken";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const emptyAuth = { accessToken: "", role: null, isError: true, userId: 0 };

const clearStoredAuth = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("adminSession");
};

const getInitialAuthState = () => {
  if (typeof window === "undefined") return emptyAuth;
  try {
    const token = localStorage.getItem("accessToken");
    const session = JSON.parse(localStorage.getItem("adminSession") || "null");
    const decoded = decodeToken(token || "");
    // Login role belongs to this exact token; old or mismatched sessions must log in again.
    if (!token || session?.accessToken !== token ||
        !["admin", "staff"].includes(session?.role) ||
        !Number.isFinite(decoded.exp) || decoded.exp <= Date.now() / 1000) {
      clearStoredAuth();
      return emptyAuth;
    }
    return { accessToken: token, role: session.role as AccountRole, isError: false, userId: decoded.user_id || decoded.id || 0 };
  } catch {
    clearStoredAuth();
    return emptyAuth;
  }
};

const initialAuth = getInitialAuthState();

export const useAuthStore = create<AuthStore>((set, get) => ({
  isLoading: false,
  isError: initialAuth.isError,
  userId: initialAuth.userId,
  accessToken: initialAuth.accessToken,
  role: initialAuth.role,
  clearSession: () => {
    clearStoredAuth();
    set({ ...emptyAuth, isLoading: false });
  },

  login: async (payload: { username: string; password: string }) => {
    try {
      set({ isLoading: true });
      const response = await publicApi.post("/v1/accounts/login/", payload);

      // Backend now returns only access token (no refresh token)
      const accessToken = response.data.access;
      const role = response.data.role;
      const decoded = decodeToken(accessToken);
      if (typeof accessToken !== "string" || !accessToken ||
          !["admin", "staff"].includes(role) || !Number.isFinite(decoded.exp) || decoded.exp <= Date.now() / 1000) {
        throw new Error("Response login tidak memiliki token dan role yang valid.");
      }
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("adminSession", JSON.stringify({ accessToken, role }));
      const username = decoded.username || decoded.name || payload.username;
      set({ isError: false, accessToken, role, userId: decoded.user_id || decoded.id || 0, isLoading: false });
      toast.success(`Selamat datang, ${username}! Anda masuk sebagai ${role === "admin" ? "Super Admin" : "Staff"}.`);
      return true;
    } catch (e) {
      get().clearSession();
      handleApiError(e, "Gagal masuk. Periksa username dan password Anda.");
      return false;
    }
  },

  logout: async () => {
    get().clearSession();
    toast.info("Anda telah keluar dari sistem.");
  },

  checkCredential: async (): Promise<boolean> => {
    const session = getInitialAuthState();
    set({ ...session, isLoading: false });
    return !session.isError;
  },
}));
