import api from "./api";
import type { Paket, PaketResponse } from "../types/paket";

export const paketService = {
  getPaket: async (params?: any) => {
    const response = await api.get<PaketResponse>("/api/v1/paket/", { params });
    return response.data;
  },

  getPaketDetail: async (id: number | string) => {
    const response = await api.get<{ status: boolean; data: Paket }>("/api/v1/paket/" + id + "/");
    return response.data;
  },
};
