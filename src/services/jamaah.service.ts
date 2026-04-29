import api from "./axios";
import type { 
  Jamaah, 
  JamaahRegistrationPayload, 
  JamaahListResponse, 
  JamaahDetailResponse,
  JamaahFilterParams 
} from "../types/jamaah";

export const jamaahService = {
  // Public
  register: async (payload: JamaahRegistrationPayload) => {
    const formData = new FormData();
    formData.append("package", payload.package.toString());
    formData.append("full_name", payload.full_name);
    formData.append("ktp_number", payload.ktp_number);
    formData.append("phone", payload.phone);
    formData.append("email", payload.email);
    formData.append("domicile", payload.domicile);
    formData.append("profession_saudi", payload.profession_saudi);
    formData.append("passport_photo", payload.passport_photo);
    if (payload.ktp_photo) {
      formData.append("ktp_photo", payload.ktp_photo);
    }

    const response = await api.post<{ status: boolean; data: Jamaah }>("/api/v1/jamaah/", formData);
    return response.data;
  },

  checkIn: async (qrToken: string) => {
    const response = await api.post<{ status: boolean; message: string; data: Jamaah }>("/api/v1/jamaah/check-in/", { qr_token: qrToken });
    return response.data;
  },

  // Admin
  getJamaahList: async (params: JamaahFilterParams) => {
    const response = await api.get<JamaahListResponse>("/api/v1/jamaah/", { params });
    return response.data;
  },

  getJamaahById: async (id: number | string) => {
    const response = await api.get<JamaahDetailResponse>(`/api/v1/jamaah/${id}/`);
    return response.data;
  },

  updateJamaah: async (id: number | string, data: Partial<Jamaah>) => {
    const response = await api.patch<JamaahDetailResponse>(`/api/v1/jamaah/${id}/`, data);
    return response.data;
  },

  deleteJamaah: async (id: number | string) => {
    const response = await api.delete(`/api/v1/jamaah/${id}/`);
    return response.data;
  },

  getJamaahByPaket: async (paketId: number | string, params?: any) => {
    const response = await api.get<JamaahListResponse>(`/api/v1/jamaah/by-paket/${paketId}/`, { params });
    return response.data;
  },

  bulkUpdate: async (payload: any[]) => {
    const response = await api.patch<{ status: boolean; message: string }>("/api/v1/jamaah/bulk-update/", payload);
    return response.data;
  },

  bulkUpdateStatus: async (payload: any[]) => {
    const response = await api.patch<{ status: boolean; message: string }>("/api/v1/jamaah/bulk-update-status/", payload);
    return response.data;
  },

  broadcastWhatsApp: async (payload: { jamaah_ids: number[]; message: string }) => {
    const response = await api.post<{ status: boolean; message: string }>("/api/v1/jamaah/broadcast-whatsapp/", payload);
    return response.data;
  },

  exportCSV: async (params: JamaahFilterParams) => {
    const response = await api.get("/api/v1/jamaah/export-csv/", { params, responseType: 'blob' });
    return response.data;
  },

  exportExcel: async (params: JamaahFilterParams) => {
    const response = await api.get("/api/v1/jamaah/export-excel/", { params, responseType: 'blob' });
    return response.data;
  },

  pindahPaket: async (id: number | string, packageId: number) => {
    const response = await api.patch<{ status: boolean; message: string }>(`/api/v1/jamaah/${id}/pindah-keberangkatan/`, { package: packageId });
    return response.data;
  }
};
