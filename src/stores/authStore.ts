import { create } from "zustand";
import type { AccountRole, AuthStore } from "../types/auth";
import { publicApi } from "../services/axios";
import decodeToken from "../utils/decodeToken";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import { accountRole, readAccountSession } from "../utils/staffDirectory";

const emptyAuth = { accessToken: "", role: null, isError: true, userId: 0 };

const clearFieldRecoveryStorage = () => {
  try {
    sessionStorage.removeItem("field-finance-pending:v1");
  } catch {
    // Unavailable storage must not prevent ending an account session.
  }
};

const clearStoredAuth = () => {
  clearFieldRecoveryStorage();
  try {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("adminSession");
  } catch {
    // Authentication still fails closed when browser storage is unavailable.
  }
};

const getInitialAuthState = () => {
  if (typeof window === "undefined") return emptyAuth;
  try {
    const token = localStorage.getItem("accessToken");
    const session = JSON.parse(localStorage.getItem("adminSession") || "null");
    const identity = readAccountSession(token || "");
    // Login role belongs to this exact token; old or mismatched sessions must log in again.
    if (!token || session?.accessToken !== token ||
        !["admin", "staff"].includes(session?.role) ||
        !identity) {
      clearStoredAuth();
      return emptyAuth;
    }
    return { accessToken: token, role: session.role as AccountRole, isError: false, userId: identity.userId };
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
  syncStoredSession: () => {
    const stored = getInitialAuthState();
    const current = get();
    if (stored.accessToken === current.accessToken && stored.role === current.role && stored.userId === current.userId && stored.isError === current.isError) return false;
    set({ ...stored, isLoading: false });
    return true;
  },
  clearSession: () => {
    set({ ...emptyAuth, isLoading: false });
    clearStoredAuth();
  },
  syncCurrentAccount: (account) => {
    const current = get();
    if (!current.accessToken || account.id !== current.userId) return false;
    const stored = getInitialAuthState();
    if (stored.accessToken !== current.accessToken || stored.role !== current.role || stored.userId !== current.userId) {
      set({ ...stored, isLoading: false });
      return true;
    }
    if (!account.is_active || !["admin", "staff"].includes(account.role)) {
      get().clearSession();
      return true;
    }
    if (account.role === current.role) return false;
    try {
      localStorage.setItem("adminSession", JSON.stringify({ accessToken: current.accessToken, role: account.role }));
    } catch {
      get().clearSession();
      return true;
    }
    set({ role: account.role });
    return true;
  },

  login: async (payload: { username: string; password: string }) => {
    try {
      set({ isLoading: true });
      const response = await publicApi.post("/v1/accounts/login/", payload);

      // Backend now returns only access token (no refresh token)
      const accessToken = response.data.access;
      const role = response.data.role;
      const decoded = decodeToken(accessToken);
      const identity = readAccountSession(accessToken);
      if (typeof accessToken !== "string" || !accessToken ||
          !["admin", "staff"].includes(role) || !identity) {
        throw new Error("Response login tidak memiliki token dan role yang valid.");
      }
      localStorage.setItem("accessToken", accessToken);
      localStorage.setItem("adminSession", JSON.stringify({ accessToken, role }));
      const username = decoded.username || decoded.name || payload.username;
      set({ isError: false, accessToken, role, userId: identity.userId, isLoading: false });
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
    if (session.isError) {
      get().clearSession();
      return false;
    }
    if (get().accessToken !== session.accessToken || get().role !== session.role || get().userId !== session.userId) {
      // Another tab may have logged in; adopt its bound identity and let the guard verify it.
      set({ ...session, isLoading: false });
    }
    try {
      const response = await publicApi.get("/v1/accounts/me/", {
        headers: { Authorization: "Bearer " + session.accessToken }, timeout: 15000,
      });
      if (get().accessToken !== session.accessToken || get().role !== session.role) return false;
      const stored = getInitialAuthState();
      if (stored.accessToken !== session.accessToken || stored.role !== session.role) {
        set({ ...stored, isLoading: false });
        return false;
      }
      const account = response.data;
      const role = accountRole(account?.role);
      if (account?.id !== session.userId || !role || account.is_active !== true) throw new Error("Sesi akun tidak valid.");
      localStorage.setItem("adminSession", JSON.stringify({ accessToken: session.accessToken, role }));
      set({ ...session, role, isLoading: false });
      return true;
    } catch {
      if (get().accessToken === session.accessToken && get().role === session.role) {
        const stored = getInitialAuthState();
        if (stored.accessToken !== session.accessToken || stored.role !== session.role) set({ ...stored, isLoading: false });
        else get().clearSession();
      }
      return false;
    }
  },
}));

useAuthStore.subscribe((state, previous) => {
  if (state.accessToken !== previous.accessToken || state.role !== previous.role || state.userId !== previous.userId) {
    clearFieldRecoveryStorage();
  }
});

if (typeof window !== "undefined") {
  window.addEventListener("storage", event => {
    // adminSession is written last on login/logout; avoid reading a half-written pair.
    if (event.key === "adminSession" || event.key === null) useAuthStore.getState().syncStoredSession();
  });
}
