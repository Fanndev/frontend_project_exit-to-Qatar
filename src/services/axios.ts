import axios from "axios";
import { useAuthStore } from "../stores/authStore";
import { toast } from "react-toastify";

// const apiURL = import.meta.env.VITE_API_URL;
const apiURL = "/api";
// baseURL sudah termasuk /api — SEMUA path panggilan endpoint di seluruh project harus mulai dari /v1/... TANPA diawali /api lagi.

export const publicApi = axios.create({
  baseURL: apiURL,
  timeout: 1000000,
});

// Set Content-Type automatically:
// - "application/json" for plain data
// - Let browser set "multipart/form-data; boundary=..." for FormData
publicApi.interceptors.request.use((config) => {
  // Biarkan browser yang mengatur Content-Type untuk FormData (penting untuk upload file)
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

const api = axios.create({
  baseURL: apiURL,
  timeout: 60000,
});

api.interceptors.request.use(
  async (config) => {
    const auth = useAuthStore.getState();
    if (auth.syncStoredSession()) throw new axios.CanceledError("Sesi akun berubah. Ulangi aksi pada sesi terbaru.");
    const accessToken = useAuthStore.getState().accessToken;
    const capturedToken = config.headers.Authorization;
    if (capturedToken && capturedToken !== "Bearer " + accessToken) throw new axios.CanceledError("Sesi permintaan sudah berubah.");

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

// Response Interceptors to handle HTTP 429 Rate Limiting
const handleResponseError = async (error: any) => {
  useAuthStore.getState().syncStoredSession();
  const isCurrentSession = error.config?.headers?.Authorization === `Bearer ${useAuthStore.getState().accessToken}`;
  if (error.response && error.response.status === 429) {
    toast.error(
      "Terlalu banyak permintaan. Silakan tunggu beberapa saat (Maksimal 5x per menit).",
    );
  } else if (error.response && error.response.status === 401) {
    const isAdminRoute = typeof window !== "undefined" && window.location.pathname.startsWith('/admin');
    
    // Only notify and redirect if the user is actually on the admin dashboard / portal
    if (isAdminRoute && isCurrentSession) {
      useAuthStore.getState().clearSession();
      if (window.location.pathname !== '/admin/login') {
        toast.error("Sesi Anda telah berakhir. Silakan login kembali.");
        window.location.href = '/admin/login';
      }
    }
  } else if (error.response?.status === 403 && isCurrentSession) {
    await useAuthStore.getState().checkCredential();
  }
  return Promise.reject(error);
};

const publicHandleResponseError = (error: any) => {
  // Feedback shows its own server errors and Retry-After, separate from registration throttling.
  const isFeedbackRequest = error.config?.url === '/v1/feedback/form/' || error.config?.url === '/v1/feedback/responses/';
  if (error.response && error.response.status === 429 && !isFeedbackRequest) {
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
