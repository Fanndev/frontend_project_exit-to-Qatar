import { create } from "zustand";
import api, { publicApi, guestApi } from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import type {
  Jamaah,
  JamaahFilterParams,
  JamaahPagination,
  JamaahRegistrationPayload,
} from "../types/jamaah";

// Whitelist fields per Backend Security Contract R03
export const PUBLIC_CREATE_FIELDS = [
  "package",
  "variant",
  "full_name",
  "ktp_number",
  "phone",
  "email",
  "passport_photo",
  "passport_photo_endorse",
  "flight_ticket",
  "payment_type",
  "gender",
  "passport_number",
  "emergency_contact_indonesia",
  "emergency_relation",
  "emergency_contact_saudi",
  "saudi_address",
  "place_of_birth",
  "date_of_birth",
  "passport_issue_date",
  "passport_expiry_date",
  "place_of_issue",
  "ktp_photo",
  "service_type",
  "payment_method",
  "social_media_link",
  "bus_number_input",
  "seat_number_input",
] as const;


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
  setCurrentJamaah: (jamaah: Jamaah | null) => void;
  selectPaymentMethod: (payload: { invoice_number: string, payment_method: string, payment_type: string, amount?: number }) => Promise<any>;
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
    try {
      set({ isLoading: true });
      const formData = new FormData();
      formData.append("package", payload.package_id.toString());
      if (payload.variant_id) formData.append("variant", payload.variant_id.toString());
      formData.append("full_name", payload.full_name);
      formData.append("ktp_number", payload.ktp_number);
      formData.append("phone", payload.phone);
      if (payload.email) formData.append("email", payload.email);
      formData.append("passport_photo", payload.passport_photo);
      if (payload.passport_photo_endorse) formData.append("passport_photo_endorse", payload.passport_photo_endorse);
      if (payload.flight_ticket) formData.append("flight_ticket", payload.flight_ticket);
      formData.append("payment_type", payload.payment_type);
      if (payload.gender) formData.append("gender", payload.gender);
      if (payload.passport_number) formData.append("passport_number", payload.passport_number);
      if (payload.emergency_contact_indonesia) formData.append("emergency_contact_indonesia", payload.emergency_contact_indonesia);
      if (payload.emergency_relation) formData.append("emergency_relation", payload.emergency_relation);
      if (payload.emergency_contact_saudi) formData.append("emergency_contact_saudi", payload.emergency_contact_saudi);
      if (payload.saudi_address) formData.append("saudi_address", payload.saudi_address);
      if (payload.place_of_birth) formData.append("place_of_birth", payload.place_of_birth);
      if (payload.date_of_birth) formData.append("date_of_birth", payload.date_of_birth);
      if (payload.passport_issue_date) formData.append("passport_issue_date", payload.passport_issue_date);
      if (payload.passport_expiry_date) formData.append("passport_expiry_date", payload.passport_expiry_date);
      if (payload.place_of_issue) formData.append("place_of_issue", payload.place_of_issue);
      if (payload.ktp_photo) formData.append("ktp_photo", payload.ktp_photo);
      if (payload.service_type) formData.append("service_type", payload.service_type);
      if (payload.payment_method) formData.append("payment_method", payload.payment_method);
      if (payload.social_media_link) formData.append("social_media_link", payload.social_media_link);
      if (payload.bus_number_input !== undefined && payload.bus_number_input !== null) {
        formData.append("bus_number_input", payload.bus_number_input.toString());
      }
      if (payload.seat_number_input !== undefined && payload.seat_number_input !== null) {
        formData.append("seat_number_input", payload.seat_number_input.toString());
      }

      const response = await publicApi.post("/v1/jamaah/", formData);
      toast.success("Pendaftaran jamaah berhasil.");
      // get().getAllData(); // Usually not needed for guest registration but safe
      return response.data;
    } catch (e: any) {
      throw e;
    } finally {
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

  selectPaymentMethod: async (payload) => {
    try {
      set({ isLoading: true });
      const apiPayload = {
        ...payload,
      };
      const response = await guestApi.post("/v1/jamaah/payment/select/", apiPayload);
      return response.data;
    } catch (e) {
      handleApiError(e, "Gagal memilih metode pembayaran");
      return null;
    } finally {
      set({ isLoading: false });
    }
  },
}));
