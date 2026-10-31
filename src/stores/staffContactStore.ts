import { create } from "zustand";
import type { StaffContactStore } from "../types/staffContact";
import api, { publicApi } from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const useStaffContactStore = create<StaffContactStore>((set, get) => ({
  isLoading: false,
  isError: false,
  contacts: [],
  getAllContacts: async () => {
    try {
      set({ isLoading: true });
      const response = await publicApi.get("/v1/accounts/contacts/");
      const payload = response.data?.results ?? response.data?.data ?? response.data;
      if (!Array.isArray(payload)) throw new Error("Daftar kontak tidak valid.");
      set({ isLoading: false, isError: false, contacts: payload });
    } catch (e) {
      set({ isError: true, isLoading: false, contacts: [] });
    }
  },
  createContact: async (data) => {
    try {
      set({ isLoading: true });
      await api.post("/v1/accounts/contacts/", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Kontak staf berhasil ditambahkan.");
      get().getAllContacts();
    } catch (e) {
      handleApiError(e, "Gagal menambahkan kontak staf");
    } finally {
      set({ isLoading: false });
    }
  },
  updateContact: async (id, data) => {
    try {
      set({ isLoading: true });
      await api.patch(`/v1/accounts/contacts/${id}/`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Kontak staf berhasil diperbarui.");
      get().getAllContacts();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui kontak staf");
    } finally {
      set({ isLoading: false });
    }
  },
  deleteContact: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/accounts/contacts/${id}/`);
      toast.success("Kontak staf berhasil dihapus.");
      get().getAllContacts();
    } catch (e) {
      handleApiError(e, "Gagal menghapus kontak staf");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useStaffContactStore;
