import api from "../axios";

export const busApi = {
  /**
   * List buses with pagination
   */
  getList: async (params?: Record<string, any>) => {
    const qs = params ? new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v !== undefined && v !== "" && v !== null)
    ).toString() : "";
    const response = await api.get(`/v1/bus/${qs ? `?${qs}` : ""}`);
    return response.data;
  },

  /**
   * Get single bus detail
   */
  getDetail: async (id: number | string) => {
    const response = await api.get(`/v1/bus/${id}/`);
    return response.data?.data ?? response.data;
  },

  /**
   * Cancel bus (admin only)
   */
  cancel: async (id: number | string) => {
    const response = await api.patch(`/v1/bus/${id}/cancel/`);
    return response.data;
  },

  /**
   * Update bus
   */
  update: async (id: number | string, data: any) => {
    const response = await api.patch(`/v1/bus/${id}/`, data);
    return response.data;
  },
};
