import axios from "axios";
import { useAuthStore } from "../stores/authStore";
import { useGuestSessionStore } from "../stores/guestSessionStore";
import decodeToken from "../utils/decodeToken";
import { toast } from "react-toastify";

// const apiURL = import.meta.env.VITE_API_URL;
const apiURL = "/api";
// baseURL sudah termasuk /api — SEMUA path panggilan endpoint di seluruh project harus mulai dari /v1/... TANPA diawali /api lagi.

export const publicApi = axios.create({
  baseURL: apiURL,
  timeout: 1000000,
});

// Set Content-Type automatically for publicApi:
// - "application/json" for plain data
// - Let browser set "multipart/form-data; boundary=..." for FormData
publicApi.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    if (config.headers && typeof config.headers.delete === "function") {
      config.headers.delete("Content-Type");
    } else {
      delete config.headers["Content-Type"];
    }
  } else {
    config.headers["Content-Type"] = "application/json";
  }
  return config;
});

// ─── GUEST API (X-Guest-Session) ─────────────────────────────────────────────
// Khusus alur guest privat sesuai kontrak R01–R05 (tidak membocorkan JWT admin)
export const guestApi = axios.create({
  baseURL: apiURL,
  timeout: 60000,
});

guestApi.interceptors.request.use((config) => {
  const token = useGuestSessionStore.getState().sessionToken;
  if (token) {
    config.headers["X-Guest-Session"] = token;
  }

  if (config.data instanceof FormData) {
    if (config.headers && typeof config.headers.delete === "function") {
      config.headers.delete("Content-Type");
    } else {
      delete config.headers["Content-Type"];
    }
  } else {
    config.headers["Content-Type"] = "application/json";
  }
  return config;
});

guestApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Sesi guest berakhir / dicabut / tidak valid
      useGuestSessionStore.getState().clearSession();
    } else if (error.response && error.response.status === 429) {
      toast.error("Terlalu banyak permintaan. Silakan tunggu beberapa saat.");
    }
    return Promise.reject(error);
  }
);

// ─── ADMIN API (JWT Bearer Token) ────────────────────────────────────────────
const api = axios.create({
  baseURL: apiURL,
  timeout: 60000,
});

api.interceptors.request.use(
  async (config) => {
    let accessToken = useAuthStore.getState().accessToken;

    // If no token in store, try to recover from localStorage
    if (!accessToken) {
      const storedToken = localStorage.getItem("accessToken");
      if (storedToken) {
        try {
          const decoded = decodeToken(storedToken);
          const now = new Date();
          const expDate = new Date(decoded.exp * 1000);
          if (now < expDate) {
            accessToken = storedToken;
            useAuthStore.setState({ accessToken: storedToken, isError: false });
          }
        } catch {
          // Invalid token, ignore
        }
      }
    }

    // Check if token is expired (access token only, no refresh)
    if (accessToken) {
      try {
        const now = new Date();
        const decoded = decodeToken(accessToken);
        if (decoded && decoded.exp) {
          const accessExp = new Date(decoded.exp * 1000);
          if (now > accessExp) {
            // Token expired — clear and redirect to login
            localStorage.removeItem("accessToken");
            useAuthStore.setState({ accessToken: "", isError: true });
            accessToken = "";
          }
        }
      } catch {
        // Invalid token
        accessToken = "";
      }
    }

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    // Auto Content-Type: hapus jika FormData agar browser menyisipkan boundary yang benar
    if (config.data instanceof FormData) {
      if (config.headers && typeof config.headers.delete === "function") {
        config.headers.delete("Content-Type");
      } else {
        delete config.headers["Content-Type"];
      }
    } else {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Response Interceptors to handle HTTP 429 Rate Limiting & 401 Admin Logout
const handleResponseError = (error: any) => {
  if (error.response && error.response.status === 429) {
    toast.error(
      "Terlalu banyak permintaan. Silakan tunggu beberapa saat (Maksimal 5x per menit).",
    );
  } else if (error.response && error.response.status === 401) {
    const isAdminRoute = typeof window !== "undefined" && window.location.pathname.startsWith('/admin');
    
    // Only notify and redirect if the user is actually on the admin dashboard / portal
    if (isAdminRoute) {
      localStorage.removeItem("accessToken");
      useAuthStore.setState({ accessToken: "", isError: true });
      if (window.location.pathname !== '/admin/login') {
        toast.error("Sesi Anda telah berakhir. Silakan login kembali.");
        window.location.href = '/admin/login';
      }
    }
  }
  return Promise.reject(error);
};

const publicHandleResponseError = (error: any) => {
  if (error.response && error.response.status === 429) {
    toast.error(
      "Terlalu banyak permintaan. Silakan tunggu beberapa saat (Maksimal 5x per menit).",
    );
  }
  // Do not log out the admin if a public API fails with 401, because the token wasn't even sent.
  return Promise.reject(error);
};

publicApi.interceptors.response.use(
  (response) => response,
  publicHandleResponseError,
);

api.interceptors.response.use((response) => response, handleResponseError);

export default api;
