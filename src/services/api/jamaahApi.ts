import api, { publicApi } from "../axios";
import type { Jamaah, JamaahFilterParams, JamaahRegistrationPayload } from "../../types/jamaah";

export interface BulkUpdateStatusItem {
  id: number | string;
  status: string;
}

export interface BulkVisaUpdatePayload {
  jamaah_ids: (number | string)[];
  passport_issue_date?: string;
  passport_expiry_date?: string;
  place_of_issue?: string;
}

export const jamaahApi = {
  /**
   * Get paginated jamaah list with filters
   */
  getList: async (params?: Record<string, any>) => {
    const qs = params ? new URLSearchParams(
      Object.entries(params).filter(([_, v]) => v !== undefined && v !== "" && v !== null)
    ).toString() : "";
    const response = await api.get(`/v1/jamaah/${qs ? `?${qs}` : ""}`);
    return response.data;
  },

  /**
   * Get single jamaah detail by ID
   */
  getDetail: async (id: number | string) => {
    const response = await api.get(`/v1/jamaah/${id}/`);
    return response.data?.data ?? response.data;
  },

  /**
   * Create new jamaah registration (with multipart/form-data support)
   */
  create: async (data: Partial<JamaahRegistrationPayload> | FormData) => {
    let payload: FormData;
    if (data instanceof FormData) {
      payload = data;
    } else {
      payload = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value === null || value === undefined || value === "") return;
        if ((value as any) instanceof File || (value as any) instanceof Blob) {
          payload.append(key, value as Blob);
        } else if ((value as any) instanceof Date) {
          payload.append(key, (value as unknown as Date).toISOString());
        } else {
          payload.append(key, String(value));
        }
      });
    }
    const response = await api.post("/v1/jamaah/", payload);
    return response.data;
  },

  /**
   * Update jamaah fields
   */
  update: async (id: number | string, data: Partial<Jamaah> | FormData) => {
    const response = await api.patch(`/v1/jamaah/${id}/`, data);
    return response.data;
  },

  /**
   * Delete / Soft-delete jamaah
   */
  delete: async (id: number | string) => {
    const response = await api.delete(`/v1/jamaah/${id}/`);
    return response.data;
  },

  /**
   * Move package (Pindah Paket)
   */
  pindahPaket: async (id: number | string, packageId: number) => {
    const response = await api.post(`/v1/jamaah/${id}/pindah-paket/`, {
      package_id: packageId,
    });
    return response.data;
  },

  /**
   * Update single visa status (sequential progression)
   */
  updateVisaStatus: async (id: number | string, visaStatus: string) => {
    const response = await api.patch(`/v1/jamaah/${id}/visa-status/`, {
      visa_status: visaStatus,
    });
    return response.data;
  },

  /**
   * Bulk update operational status
   */
  bulkUpdateStatus: async (payload: BulkUpdateStatusItem[]) => {
    const response = await api.post("/v1/jamaah/bulk-update-status/", payload);
    return response.data;
  },

  /**
   * Bulk update visa data (passport dates & place)
   */
  bulkUpdateVisaData: async (payload: BulkVisaUpdatePayload) => {
    const response = await api.post("/v1/jamaah/bulk-update-visa/", payload);
    return response.data;
  },

  /**
   * Mark departure
   */
  depart: async (id: number | string, visaDays = 90) => {
    const response = await api.post(`/v1/jamaah/${id}/depart/`, {
      visa_days: visaDays,
    });
    return response.data;
  },

  /**
   * WhatsApp broadcast to selected jamaah
   */
  broadcastWhatsApp: async (payload: { jamaah_ids: (number | string)[]; message: string }) => {
    const response = await api.post("/v1/jamaah/broadcast-wa/", payload);
    return response.data;
  },

  /**
   * Export CSV/Excel
   */
  exportReport: async (type: "csv" | "excel" | "visa-csv" | "visa-excel", params?: Record<string, any>) => {
    const qs = params ? new URLSearchParams(params).toString() : "";
    const endpointMap = {
      csv: "/v1/jamaah/export-csv/",
      excel: "/v1/jamaah/export-excel/",
      "visa-csv": "/v1/jamaah/export-visa-csv/",
      "visa-excel": "/v1/jamaah/export-visa-excel/",
    };
    const response = await api.get(`${endpointMap[type]}${qs ? `?${qs}` : ""}`, {
      responseType: "blob",
    });
    return response.data;
  },

  /**
   * Public precheck / verification lookup
   */
  preCheck: async (payload: { package_id: number; ktp_number: string }) => {
    const response = await publicApi.post("/v1/jamaah/pre-check/", payload);
    return response.data;
  },

  /**
   * Check-in by QR token
   */
  checkInByQR: async (qrToken: string) => {
    const response = await publicApi.post("/v1/jamaah/check-in/", { qr_token: qrToken });
    return response.data;
  },
};
