import { create } from "zustand";
import api, { publicApi } from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import { useBookingStore } from './bookingStore';
import { readCurrency } from '../utils/currency';
import { guestPaymentRequest } from '../services/guestPayment';
import type {
  Jamaah,
  JamaahFilterParams,
  JamaahPagination,
  JamaahRegistrationPayload,
} from "../types/jamaah";

let registrationPending = false;
interface JamaahState {
  // ── Data ─────────────────────────────────────────────────────────────────────
  jamaahList: Jamaah[];
  pagination: JamaahPagination | null;
  currentJamaah: Jamaah | null;
  filters: JamaahFilterParams;
  isLoading: boolean;
  isError: boolean;

  // ── Actions ───────────────────────────────────────────────────────────────────
  setFilters: (filters: Partial<JamaahFilterParams>) => void;
  resetFilters: () => void;

  getAllData: () => Promise<void>;
  getDetailData: (id: number | string) => Promise<void>;
  createData: (payload: JamaahRegistrationPayload) => Promise<any>;
  updateData: (id: number | string, data: Partial<Jamaah>) => Promise<any>;
  deleteData: (id: number | string) => Promise<void>;

  bulkUpdate: (payload: any[]) => Promise<void>;
  bulkUpdateStatus: (payload: any[]) => Promise<void>;
  broadcastWhatsApp: (payload: { jamaah_ids: number[]; message: string }) => Promise<void>;
  pindahPaket: (id: number | string, packageId: number) => Promise<boolean>;

  exportCSV: (params?: JamaahFilterParams) => Promise<void>;
  exportExcel: (params?: JamaahFilterParams) => Promise<void>;
  exportVisaCSV: (params?: JamaahFilterParams) => Promise<void>;
  exportVisaExcel: (params?: JamaahFilterParams) => Promise<void>;

  departJamaah: (id: number | string, visaDays?: number) => Promise<boolean>;

  preCheck: (payload: { package_id: number; ktp_number: string }) => Promise<any>;
  checkInByQR: (qrToken: string) => Promise<any>;
  setCurrentJamaah: (jamaah: Jamaah | null) => void;
  selectPaymentMethod: (payload: { invoice_number: string, payment_method: string, payment_type: string, amount?: string }) => Promise<any>;
}

const defaultFilters: JamaahFilterParams = {
  page: 1,
  page_size: 25,
  search: "",
  status: "",
  passport_status: "",
  visa_status: "",
  package: "",
};

export const useJamaahStore = create<JamaahState>((set, get) => ({
  jamaahList: [],
  pagination: null,
  currentJamaah: null,
  filters: { ...defaultFilters },
  isLoading: false,
  isError: false,

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters, page: newFilters.page ?? 1 },
    }));
    get().getAllData();
  },

  resetFilters: () => {
    set({ filters: { ...defaultFilters } });
    get().getAllData();
  },

  setCurrentJamaah: (jamaah) => set({ currentJamaah: jamaah }),

  // ── GET ALL ───────────────────────────────────────────────────────────────────
  getAllData: async () => {
    try {
      set({ isLoading: true, isError: false });
      const response = await api.get("/v1/jamaah/", { params: get().filters });
      const res = response.data;
      set({
        isLoading: false,
        jamaahList: res.data ?? [],
        pagination: res.pagination ?? null,
      });
    } catch {
      set({ isError: true, isLoading: false });
    }
  },

  // ── GET DETAIL ────────────────────────────────────────────────────────────────
  getDetailData: async (id) => {
    try {
      set({ isLoading: true, isError: false });
      const response = await api.get(`/v1/jamaah/${id}/`);
      set({ isLoading: false, currentJamaah: response.data?.data ?? response.data });
    } catch {
      set({ isError: true, isLoading: false });
    }
  },

  // ── CREATE (register) ─────────────────────────────────────────────────────────
  createData: async (payload) => {
    if (!readCurrency(payload.currency)) throw Error('Pilih mata uang sebelum mendaftar.');
    if (registrationPending) throw Error('Pendaftaran sedang diproses.');
    const bookingVersion = useBookingStore.getState().bookingVersion;
    registrationPending = true;
    try {
      set({ isLoading: true });
      const formData = new FormData();
      formData.append('currency', payload.currency);
      formData.append("package", payload.package_id.toString());
      if (payload.variant_id) formData.append("variant", payload.variant_id.toString());
      if (payload.variant_id) formData.append("variant_id", payload.variant_id.toString()); // For backward compatibility with some endpoints
      formData.append("full_name", payload.full_name);
      formData.append("ktp_number", payload.ktp_number);
      formData.append("phone", payload.phone);
      formData.append("email", payload.email);
      formData.append("domicile", payload.domicile);
      formData.append("profession_saudi", payload.profession_saudi);
      if (payload.passport_photo) formData.append("passport_photo", payload.passport_photo);
      if (payload.passport_photo_endorse) formData.append("passport_photo_endorse", payload.passport_photo_endorse);
      if (payload.flight_ticket) formData.append("flight_ticket", payload.flight_ticket);
      formData.append("payment_type", payload.payment_type);
      if (payload.gender) formData.append("gender", payload.gender);
      if (payload.passport_number) formData.append("passport_number", payload.passport_number);
      if (payload.emergency_contact_indonesia) formData.append("emergency_contact_indonesia", payload.emergency_contact_indonesia);
      if (payload.place_of_birth) formData.append("place_of_birth", payload.place_of_birth);
      if (payload.date_of_birth) formData.append("date_of_birth", payload.date_of_birth);
      if (payload.ktp_photo) formData.append("ktp_photo", payload.ktp_photo);
      if (payload.service_type) formData.append("service_type", payload.service_type);
      if (payload.payment_method) {
        formData.append("payment_method", payload.payment_method);
      }

      if (payload.social_media_link) formData.append("social_media_link", payload.social_media_link);
      if (payload.lat !== undefined && payload.lat !== null) formData.append("lat", payload.lat.toString());
      if (payload.lng !== undefined && payload.lng !== null) formData.append("lng", payload.lng.toString());

      const response = await publicApi.post("/v1/jamaah/", formData);
      if (bookingVersion !== useBookingStore.getState().bookingVersion) return null;
      useBookingStore.getState().setRegistration(response.data);
      toast.success("Pendaftaran jamaah berhasil.");
      // get().getAllData(); // Usually not needed for guest registration but safe
      return response.data;
    } catch (e: any) {
      if (bookingVersion !== useBookingStore.getState().bookingVersion) return null;
      throw e;
    } finally {
      registrationPending = false;
      set({ isLoading: false });
    }
  },

  // ── UPDATE ────────────────────────────────────────────────────────────────────
  updateData: async (id, data) => {
    try {
      set({ isLoading: true });
      const response = await api.patch(`/v1/jamaah/${id}/`, data);
      toast.success("Data jamaah berhasil diperbarui.");
      get().getAllData();
      return response.data;
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data jamaah");
    } finally {
      set({ isLoading: false });
    }
  },

  // ── DELETE ────────────────────────────────────────────────────────────────────
  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/jamaah/${id}/`);
      toast.success("Jamaah berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus jamaah");
    } finally {
      set({ isLoading: false });
    }
  },

  // ── BULK OPERATIONS ───────────────────────────────────────────────────────────
  bulkUpdate: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/jamaah/bulk-update/", payload);
      toast.success("Data massal berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data massal");
    } finally {
      set({ isLoading: false });
    }
  },

  bulkUpdateStatus: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/jamaah/bulk-update-status/", payload);
      toast.success("Status massal berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui status massal");
    } finally {
      set({ isLoading: false });
    }
  },

  broadcastWhatsApp: async (payload) => {
    try {
      set({ isLoading: true });
      await api.post("/v1/jamaah/broadcast-whatsapp/", payload);
      toast.success("WhatsApp broadcast berhasil dikirim.");
    } catch (e) {
      handleApiError(e, "Gagal mengirim WhatsApp broadcast");
    } finally {
      set({ isLoading: false });
    }
  },

  pindahPaket: async (id, packageId) => {
    try {
      set({ isLoading: true });
      await api.patch(`/v1/jamaah/${id}/pindah-keberangkatan/`, {
        package: packageId,
      });
      toast.success("Berhasil pindah paket.");
      get().getAllData();
      return true;
    } catch (e) {
      handleApiError(e, "Gagal memindahkan paket");
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── EXPORT ────────────────────────────────────────────────────────────────────
  exportCSV: async (params) => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/jamaah/export-csv/", {
        params: params ?? get().filters,
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `data_jamaah_${Date.now()}.csv`;
      link.click();
      link.remove();
    } catch (e) {
      handleApiError(e, "Gagal mengekspor CSV");
    } finally {
      set({ isLoading: false });
    }
  },

  exportExcel: async (params) => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/jamaah/export-excel/", {
        params: params ?? get().filters,
        responseType: "blob",
      });
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `data_jamaah_${Date.now()}.xlsx`;
      link.click();
      link.remove();
    } catch (e) {
      handleApiError(e, "Gagal mengekspor Excel");
    } finally {
      set({ isLoading: false });
    }
  },

  // ── VISA EXPORT ──────────────────────────────────────────────────────────────
  exportVisaCSV: async (params) => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/jamaah/visa-export-csv/", {
        params: params ?? get().filters,
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `visa_data_${Date.now()}.csv`;
      link.click();
      link.remove();
    } catch (e) {
      handleApiError(e, "Gagal mengekspor Visa CSV");
    } finally {
      set({ isLoading: false });
    }
  },

  exportVisaExcel: async (params) => {
    try {
      set({ isLoading: true });
      const response = await api.get("/v1/jamaah/visa-export-excel/", {
        params: params ?? get().filters,
        responseType: "blob",
      });
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `visa_data_${Date.now()}.xlsx`;
      link.click();
      link.remove();
    } catch (e) {
      handleApiError(e, "Gagal mengekspor Visa Excel");
    } finally {
      set({ isLoading: false });
    }
  },

  // ── DEPART JAMAAH ────────────────────────────────────────────────────────────
  departJamaah: async (id, visaDays = 90) => {
    try {
      set({ isLoading: true });
      await api.patch(`/v1/jamaah/${id}/depart/`, { visa_days: visaDays });
      toast.success("Jamaah berhasil ditandai sebagai departed.");
      get().getAllData();
      return true;
    } catch (e) {
      handleApiError(e, "Gagal menandai jamaah sebagai departed");
      return false;
    } finally {
      set({ isLoading: false });
    }
  },

  preCheck: async (payload) => {
    try {
      set({ isLoading: true });
      const response = await publicApi.post("/v1/jamaah/pre-check/", payload);
      return response.data;
    } catch (e: any) {
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  checkInByQR: async (qrToken: string) => {
    try {
      set({ isLoading: true });
      const response = await api.post("/v1/jamaah/check-in/", { qr_token: qrToken });
      toast.success("Check-in berhasil! Jamaah terverifikasi.");
      get().getAllData();
      return response.data;
    } catch (e) {
      handleApiError(e, "Gagal melakukan check-in");
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  selectPaymentMethod: async (payload) => {
    try {
      set({ isLoading: true });
      const apiPayload = {
        ...payload,
      };
      return await guestPaymentRequest(payload, '/v1/jamaah/payment/select/', apiPayload);
    } catch (e) {
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },
}));
