import { create } from "zustand";
import type { StaffStore } from "../types/staff";
import api from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import { useAuthStore } from "./authStore";
import { accountRole, DEFAULT_STAFF_QUERY, normalizeStaffDirectory, staffQueryParams } from "../utils/staffDirectory";

let directoryRequest = 0;
const emptyDirectory = {
  isLoading: false, isError: false, staffs: [], directoryStaffs: [], count: null, totalPages: 1,
  currentPage: 1, nextUrl: null, prevUrl: null, errorStatus: null,
  errorMessage: "", sessionToken: "", viewerRole: null,
};

const useStaffStore = create<StaffStore>((set, get) => ({
  ...emptyDirectory,
  query: DEFAULT_STAFF_QUERY,
  resetDirectory: () => {
    directoryRequest++;
    set({ ...emptyDirectory, query: DEFAULT_STAFF_QUERY });
  },
  getAllData: async (options = {}, signal) => {
    const requestId = ++directoryRequest;
    const { accessToken: sessionToken, role: loginRole } = useAuthStore.getState();
    const query = { ...get().query, ...options };
    const viewerRole = accountRole(loginRole);
    const cachedStaffs = get().sessionToken === sessionToken ? get().staffs : [];
    set({ ...emptyDirectory, staffs: cachedStaffs, isLoading: true, query, sessionToken, viewerRole });
    try {
      const response = await api.get("/v1/accounts/staff/", { params: staffQueryParams(query), signal });
      if (requestId !== directoryRequest || signal?.aborted || useAuthStore.getState().accessToken !== sessionToken) return;
      const { allRows, isPaginated, staffs: directoryStaffs, ...directory } = normalizeStaffDirectory(response.data, query);
      // Existing detail/edit screens read staffs as an account cache. The list
      // only renders directoryStaffs from the latest authorized response.
      const staffs = isPaginated ? [...new Map([...cachedStaffs, ...allRows].map(row => [row.id, row])).values()] : allRows;
      set({ ...directory, staffs, directoryStaffs, isLoading: false, viewerRole,
        query: { ...query, page: directory.currentPage } });
    } catch (e) {
      if (requestId !== directoryRequest || signal?.aborted || useAuthStore.getState().accessToken !== sessionToken) return;
      const status = (e as { response?: { status?: number } })?.response?.status ?? null;
      set({ ...emptyDirectory, query, sessionToken, isError: true, errorStatus: status,
        errorMessage: status === 403 ? "Akses ditolak. Anda tidak memiliki izin untuk melihat daftar akun." :
          e instanceof Error && !status && !('request' in e) ? e.message : "Gagal memuat daftar akun. Periksa koneksi lalu coba lagi." });
    }
  },
  createData: async (data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );
      await api.post("/v1/accounts/staff/", cleanedData);
      toast.success("Staf berhasil ditambahkan.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menambahkan staf");
    } finally {
      set({ isLoading: false });
    }
  },
  updateData: async (data) => {
    try {
      set({ isLoading: true });
      const cleanedData = Object.fromEntries(
        Object.entries(data).filter(
          ([, value]) => value !== "" && value !== null && value !== undefined,
        ),
      );
      await api.patch(`/v1/accounts/staff/${cleanedData.id}/`, {
        ...cleanedData,
        password: cleanedData.password == "" ? null : cleanedData.password,
      });
      toast.success("Data staf berhasil diperbarui.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui staf");
    } finally {
      set({ isLoading: false });
    }
  },
  deleteData: async (id) => {
    try {
      set({ isLoading: true });
      await api.delete(`/v1/accounts/staff/${id}/`);
      toast.success("Staf berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus staf");
    } finally {
      set({ isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    try {
      set({ isLoading: true });
      await api.patch("/v1/accounts/staff/bulk-update/", payload);
      toast.success("Berhasil memperbarui data massal.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal memperbarui data massal");
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useStaffStore;

useAuthStore.subscribe((state, previous) => {
  if (state.accessToken !== previous.accessToken || state.role !== previous.role) useStaffStore.getState().resetDirectory();
});
