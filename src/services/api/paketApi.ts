import api, { publicApi } from "../axios";
import type { Paket } from "../../types/paket";

export const paketApi = {
  /**
   * Get all packages (public, paginated)
   */
  getList: async (params?: Record<string, any>) => {
    const qs = params ? new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v !== undefined && v !== "" && v !== null)
    ).toString() : "";
    const response = await publicApi.get(`/v1/paket/${qs ? `?${qs}` : ""}`);
    return response.data;
  },

  /**
   * Get single package detail
   */
  getDetail: async (id: number | string) => {
    const response = await publicApi.get(`/v1/paket/${id}/`);
    return response.data?.data ?? response.data;
  },

  /**
   * Create new package (admin/staff)
   */
  create: async (data: Partial<Paket>) => {
    const response = await api.post("/v1/paket/", data);
    return response.data;
  },

  /**
   * Update package (admin/staff)
   */
  update: async (id: number | string, data: Partial<Paket>) => {
    const response = await api.put(`/v1/paket/${id}/`, data);
    return response.data;
  },

  /**
   * Delete package (admin only)
   */
  delete: async (id: number | string) => {
    const response = await api.delete(`/v1/paket/${id}/`);
    return response.data;
  },

  /**
   * Package countdown info for calculator / guest tracker
   */
  getCountdown: async () => {
    const response = await publicApi.get("/v1/paket/countdown/");
    return response.data?.data ?? response.data;
  },
};
