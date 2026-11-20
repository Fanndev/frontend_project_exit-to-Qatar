import { create } from "zustand";
import api, { publicApi } from "../services/axios";
import type { DestinationStore, DestinationPayload } from "../types/destination";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";

let listRequest = 0;
let detailRequest = 0;

const useDestinationStore = create<DestinationStore>((set, get) => ({
  isLoading: false,
  isError: false,
  destinations: [],
  selectedDestination: null,

  getAllData: async () => {
    const request = ++listRequest;
    set({ isLoading: true, isError: false, destinations: [] });
    try {
      const response = await publicApi.get("/v1/informasi-terkini/");
      if (request !== listRequest) return;
      const payload = response.data?.results ?? response.data?.data ?? response.data;
      if (response.data?.status === false || !Array.isArray(payload)) {
        throw new Error("Format daftar informasi tidak valid.");
      }
      set({ isLoading: false, isError: false, destinations: payload });
    } catch {
      if (request === listRequest) set({ isError: true, isLoading: false, destinations: [] });
    }
  },

  getDetailData: async (id) => {
    const request = ++detailRequest;
    set({ isLoading: true, isError: false, selectedDestination: null });
    try {
      const response = await publicApi.get(`/v1/informasi-terkini/${id}/`);
      if (request !== detailRequest) return;
      const payload = response.data?.data ?? response.data;
      if (response.data?.status === false || !payload || payload.id !== Number(id) || typeof payload.title !== "string") {
        throw new Error("Format detail informasi tidak valid.");
      }
      set({ isLoading: false, isError: false, selectedDestination: payload });
    } catch {
      if (request === detailRequest) set({ isError: true, isLoading: false, selectedDestination: null });
    }
  },

  createData: async (data: DestinationPayload) => {
    try {
      set({ isLoading: true });
      const formData = new FormData();

      formData.append("title", data.title);
      formData.append("content", data.content);
      if (data.map_link) formData.append("map_link", data.map_link);
      formData.append("category", data.category);
      if (data.place_name) formData.append("place_name", data.place_name);
      if (data.location) formData.append("location", data.location);

      if (data.image instanceof File) {
        formData.append("image", data.image);
      }

      const response = await api.post("/v1/informasi-terkini/", formData);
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

      if (data.title !== undefined) formData.append("title", data.title);
      if (data.content !== undefined) formData.append("content", data.content);
      if (data.map_link !== undefined) formData.append("map_link", data.map_link);
      if (data.category !== undefined) formData.append("category", data.category);
      if (data.place_name !== undefined) formData.append("place_name", data.place_name);
      if (data.location !== undefined) formData.append("location", data.location);
      if (data.image instanceof File) formData.append("image", data.image);

      const response = await api.patch(`/v1/informasi-terkini/${id}/`, formData);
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
      await api.delete(`/v1/informasi-terkini/${id}/`);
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
