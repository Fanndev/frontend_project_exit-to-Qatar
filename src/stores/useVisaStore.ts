import { create } from "zustand";
import { publicApi } from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import type { VisaApplyRequest } from "../types/visa";

interface VisaState {
  isLoading: boolean;
  isError: boolean;
  applyVisa: (data: VisaApplyRequest) => Promise<any>;
}

const useVisaStore = create<VisaState>((set) => ({
  isLoading: false,
  isError: false,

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
}));

export default useVisaStore;
