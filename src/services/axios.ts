import axios from "axios";
import { useAuthStore } from "../stores/authStore";
import decodeToken from "../utils/decodeToken";

const apiURL = import.meta.env.VITE_API_URL;
// const apiURL = "/api";

export const authApi = axios.create({
  baseURL: apiURL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

const api = axios.create({
  baseURL: apiURL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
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

    return config;
  },
  (error) => Promise.reject(error),
);

export default api;
