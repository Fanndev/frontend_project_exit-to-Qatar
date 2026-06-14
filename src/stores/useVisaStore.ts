import { create } from "zustand";
import { publicApi } from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import type { VisaApplyRequest } from "../types/visa";

interface VisaState {
  isLoading: boolean;
  isError: boolean;
  applyVisa: (data: VisaApplyRequest) => Promise<any>;
  currentVisa: any | null;
  getPublicVisaDetail: (id: string | number) => Promise<any>;
  payVisa: (id: string | number, payload: any) => Promise<any>;
}

const useVisaStore = create<VisaState>((set) => ({
  isLoading: false,
  isError: false,
  currentVisa: null,

  applyVisa: async (data: VisaApplyRequest) => {
    try {
      set({ isLoading: true, isError: false });
      
      const formData = new FormData();
      formData.append("departure_wave_id", String(data.departure_wave_id));
      formData.append("full_name", data.full_name);
      formData.append("passport_number", data.passport_number);
      formData.append("contact_phone", data.contact_phone);
      formData.append("emergency_phone", data.emergency_phone);
      formData.append("disclaimer", String(data.disclaimer));
      
      if (data.passport_photo) {
        formData.append("passport_photo", data.passport_photo);
      }

      const response = await publicApi.post("/v1/visa/packages/apply/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      toast.success("Pengajuan visa berhasil! Silakan lanjutkan pembayaran.");
      return response.data;
    } catch (e) {
      set({ isError: true });
      handleApiError(e, "Gagal mengajukan visa");
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  getPublicVisaDetail: async (id: string | number) => {
    try {
      set({ isLoading: true, isError: false });
      const response = await publicApi.get(`/v1/visa/packages/${id}/public_detail/`);
      const data = response.data?.data;
      set({ currentVisa: data });
      return data;
    } catch (e) {
      set({ isError: true });
      handleApiError(e, "Gagal memuat detail tagihan visa");
      return null;
    } finally {
      set({ isLoading: false });
    }
  },

  payVisa: async (id: string | number, payload: any) => {
    try {
      set({ isLoading: true, isError: false });
      const formData = new FormData();
      formData.append("payment_type", payload.payment_type);
      formData.append("payment_method", payload.payment_method);
      if (payload.amount) formData.append("amount", payload.amount);
      if (payload.payment_proof) formData.append("payment_proof", payload.payment_proof);
      
      const response = await publicApi.post(`/v1/visa/packages/${id}/pay/`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      toast.success("Bukti transfer pembayaran visa berhasil diunggah.");
      return response.data;
    } catch (e) {
      set({ isError: true });
      handleApiError(e, "Gagal mengunggah pembayaran visa");
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useVisaStore;
