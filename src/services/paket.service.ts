import api from "./axios";
import type { Paket } from "../types/paket";

export const paketService = {
  getPaket: async (params?: any) => {
    const response = await api.get<{ results: Paket[]; count?: number }>("/v1/paket/", { params });
    return response.data;
  },

  getPaketDetail: async (id: number | string) => {
    const response = await api.get<{ results: Paket }>("/v1/paket/" + id + "/");
    return response.data;
  },
};
