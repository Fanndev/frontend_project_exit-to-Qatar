import { create } from "zustand";
import api from "../services/axios";
import type { BankAccountStore } from "../types/bankAccount";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const useBankAccountStore = create<BankAccountStore>((set, get) => ({
  isLoading: false,
  isError: false,
  bankAccounts: [],
  getAllData: async () => {
    try {
      set({ isLoading: true });

      const response = await api.get("/v1/payment/bank-accounts/?page_size=100");
      const payload = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);

      set({ isLoading: false, bankAccounts: Array.isArray(payload) ? payload : [] });
    } catch (e) {
      set({ isError: true, isLoading: false });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );
      // If bank_name is "other", ensure custom_bank_name is sent
      if (cleanedData.bank_name === "other" && !cleanedData.custom_bank_name) {
        toast.error("Nama bank custom wajib diisi untuk opsi 'Bank Lainnya'");
        set({ isLoading: false });
        return;
      }
      await api.post("/v1/payment/bank-accounts/", cleanedData);
      toast.success("Rekening Bank berhasil ditambahkan.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menambahkan rekening bank");
    } finally {
      set({ isLoading: false });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([_, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );
      // If bank_name is "other", ensure custom_bank_name is sent
      if (cleanedData.bank_name === "other" && !cleanedData.custom_bank_name) {
        toast.error("Nama bank custom wajib diisi untuk opsi 'Bank Lainnya'");
        set({ isLoading: false });
        return;
      }
      // Clear custom_bank_name if switching away from "other"
      if (cleanedData.bank_name !== "other") {
        cleanedData.custom_bank_name = "";
      }
      await api.patch(`/v1/payment/bank-accounts/${cleanedData.id}/`, cleanedData);
      toast.success("Data rekening bank berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui rekening bank");
    } finally {
      set({ isLoading: false });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/payment/bank-accounts/${id}/`);
      toast.success("Rekening Bank berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus rekening bank");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useBankAccountStore;
