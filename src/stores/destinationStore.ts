import { create } from "zustand";
import api, { publicApi } from "../services/axios";
import type { DestinationStore, DestinationPayload } from "../types/destination";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

const useDestinationStore = create<DestinationStore>((set, get) => ({
  isLoading: false,
  isError: false,
  destinations: [],
  selectedDestination: null,

  getAllData: async () => {
    try {
      set({ isLoading: true, isError: false });

      const response = await publicApi.get("/v1/destination/");

      const payload = response.data?.results ?? response.data;

      set({
        isLoading: false,
        destinations: Array.isArray(payload) ? payload : [],
      });
    } catch {
      set({ isError: true, isLoading: false });
    }
  },

  getDetailData: async (id) => {
    try {
      set({ isLoading: true, isError: false });

      const response = await publicApi.get(`/v1/destination/${id}/`);

      set({ isLoading: false, selectedDestination: response.data });
    } catch {
      set({ isError: true, isLoading: false });
    }
  },

  createData: async (data: DestinationPayload) => {
    try {
      set({ isLoading: true });
      const formData = new FormData();

      formData.append("name", data.name);
      formData.append("text", data.text);
      formData.append("gmaps_url", data.gmaps_url);

      if (data.image instanceof File) {
        formData.append("image", data.image);
      }

      const response = await api.post("/v1/destination/", formData);
      toast.success("Destinasi berhasil ditambahkan.");
      get().getAllData();
      return response;
    } catch (e) {
      handleApiError(e, "Gagal menambahkan destinasi");
    } finally {
      set({ isLoading: false });
    }
  },

  updateData: async (id, data) => {
    try {
      set({ isLoading: true });
      const formData = new FormData();

      if (data.name !== undefined) formData.append("name", data.name);
      if (data.text !== undefined) formData.append("text", data.text);
      if (data.gmaps_url !== undefined) formData.append("gmaps_url", data.gmaps_url);
      if (data.image instanceof File) formData.append("image", data.image);

      const response = await api.patch(`/v1/destination/${id}/`, formData);
      toast.success("Destinasi berhasil diperbarui.");
      get().getAllData();
      return response;
    } catch (e) {
      handleApiError(e, "Gagal memperbarui destinasi");
    } finally {
      set({ isLoading: false });
    }
  },

  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/destination/${id}/`);
      toast.success("Destinasi berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus destinasi");
    } finally {
      set({ isLoading: false });
    }
  },

  setSelectedDestination: (destination) => {
    set({ selectedDestination: destination });
  },
}));

export default useDestinationStore;
