import axios from "axios";
import { useAuthStore } from "../stores/authStore";
import decodeToken from "../utils/decodeToken";

const apiURL = import.meta.env.VITE_API_URL;
// const apiURL = "/api";

export const publicApi = axios.create({
  baseURL: apiURL,
  timeout: 10000,
});

// Set Content-Type automatically:
// - "application/json" for plain data
// - Let browser set "multipart/form-data; boundary=..." for FormData
publicApi.interceptors.request.use((config) => {
  // Biarkan browser yang mengatur Content-Type untuk FormData (penting untuk upload file)
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  } else {
    config.headers["Content-Type"] = "application/json";
  }
  return config;
});

const api = axios.create({
  baseURL: apiURL,
  timeout: 10000,
});

api.interceptors.request.use(
  async (config) => {
    let accessToken = useAuthStore.getState().accessToken;

    if (accessToken == "") {
      await useAuthStore.getState().refreshToken();
      accessToken = useAuthStore.getState().accessToken;
    }

    const now = new Date();
    const accessExp = new Date(decodeToken(accessToken).exp * 1000);

    if (now > accessExp) {
      await useAuthStore.getState().refreshToken();
      accessToken = useAuthStore.getState().accessToken;
    }

    config.headers.Authorization = `Bearer ${accessToken}`;

    // Auto Content-Type: hapus jika FormData agar browser menyisipkan boundary yang benar
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error),
);

export default api;
