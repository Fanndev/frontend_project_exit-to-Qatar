import { create } from "zustand";
import type { Staff, StaffInput, StaffResult, StaffStore } from "../types/staff";
import api from "../services/axios";
import { toast } from "react-toastify";
import { handleApiError } from "../utils/handleError";
import { useAuthStore } from "./authStore";
import { accountRole, DEFAULT_STAFF_QUERY, normalizeStaffDirectory, staffQueryParams } from "../utils/staffDirectory";
import { accountFailure, parseAccountError, parseAccountResponse } from "../utils/staffAccountFlow";

let directoryRequest = 0;
let accountMutation = 0;
const emptyDirectory = {
  isLoading: false, isSaving: false, isError: false, staffs: [], directoryStaffs: [], count: null, totalPages: 1,
  currentPage: 1, nextUrl: null, prevUrl: null, errorStatus: null,
  errorMessage: "", sessionToken: "", viewerRole: null,
};

const accountEndpoint = "/v1/accounts/users/";
const deniedAccountAccess = () => accountFailure("Akses ditolak. Pengelolaan akun hanya tersedia untuk Super Admin.", 403);

const useStaffStore = create<StaffStore>((set, get) => ({
  ...emptyDirectory,
  query: DEFAULT_STAFF_QUERY,
  resetDirectory: () => {
    directoryRequest++;
    accountMutation++;
    set({ ...emptyDirectory, query: DEFAULT_STAFF_QUERY });
  },
  getAllData: async (options = {}, signal) => {
    if (useAuthStore.getState().syncStoredSession()) return;
    const requestId = ++directoryRequest;
    const auth = useAuthStore.getState();
    const { accessToken: sessionToken, role: loginRole } = auth;
    const query = { ...get().query, ...options };
    if (loginRole !== "admin") {
      set({ ...emptyDirectory, query, sessionToken, isError: true, errorStatus: 403, errorMessage: deniedAccountAccess().message });
      return;
    }
    const viewerRole = accountRole(loginRole);
    const cachedStaffs = get().sessionToken === sessionToken ? get().staffs : [];
    set({ ...emptyDirectory, isSaving: get().isSaving, staffs: cachedStaffs, isLoading: true, query, sessionToken, viewerRole });
    try {
      const response = await api.get(accountEndpoint, { params: staffQueryParams(query), signal, headers: { Authorization: "Bearer " + sessionToken } });
      if (requestId !== directoryRequest || signal?.aborted || !sameSession(auth)) return;
      const { allRows, isPaginated, staffs: directoryStaffs, ...directory } = normalizeStaffDirectory(response.data, query);
      // Existing detail/edit screens read staffs as an account cache. The list
      // only renders directoryStaffs from the latest authorized response.
      const staffs = isPaginated ? [...new Map([...cachedStaffs, ...allRows].map(row => [row.id, row])).values()] : allRows;
      set({ ...directory, staffs, directoryStaffs, isLoading: false, viewerRole,
        query: { ...query, page: directory.currentPage } });
    } catch (e) {
      if (requestId !== directoryRequest || signal?.aborted || !sameSession(auth)) return;
      const status = (e as { response?: { status?: number } })?.response?.status ?? null;
      set({ ...emptyDirectory, isSaving: get().isSaving, query, sessionToken, isError: true, errorStatus: status,
        errorMessage: status === 403 ? "Akses ditolak. Anda tidak memiliki izin untuk melihat daftar akun." :
          e instanceof Error && !status && !('request' in e) ? e.message : "Gagal memuat daftar akun. Periksa koneksi lalu coba lagi." });
    }
  },
  getDataById: async (id, signal) => {
    if (useAuthStore.getState().syncStoredSession()) return changedSession();
    const auth = useAuthStore.getState();
    if (!auth.accessToken || !accountRole(auth.role)) return accountFailure("Sesi akun tidak tersedia. Silakan login kembali.", 401);
    if (auth.role !== "admin") return deniedAccountAccess();
    if (!Number.isSafeInteger(id) || id <= 0) return accountFailure("Akun tidak ditemukan.", 404);
    try {
      const response = await api.get(accountEndpoint + id + "/", { signal, headers: { Authorization: "Bearer " + auth.accessToken } });
      if (signal?.aborted || !sameSession(auth)) return changedSession();
      const account = parseAccountResponse(response.data, id);
      cacheAccount(account, auth.accessToken);
      const role = accountRole(account.role)!;
      const sessionUpdated = useAuthStore.getState().syncCurrentAccount({ ...account, role });
      return { ok: true, account, sessionUpdated };
    } catch (error) {
      if (signal?.aborted || !sameSession(auth)) return changedSession();
      const result = parseAccountError(error);
      if (result.status === 403 || result.status === 404) clearAccountCache();
      if (result.status === 401) useAuthStore.getState().clearSession();
      return result;
    }
  },
  createData: data => saveAccount(data),
  updateData: data => saveAccount(data, data.id),
  deleteData: async (id) => {
    if (useAuthStore.getState().syncStoredSession() || useAuthStore.getState().role !== "admin") return;
    try {
      set({ isLoading: true });
      const auth = useAuthStore.getState();
      await api.delete(accountEndpoint + id + "/", { headers: { Authorization: "Bearer " + auth.accessToken } });
      toast.success("Staf berhasil dihapus.");
      get().getAllData();
    } catch (e) {
      handleApiError(e, "Gagal menghapus staf");
    } finally {
      set({ isLoading: false });
    }
  },
  bulkUpdateData: async (payload) => {
    if (useAuthStore.getState().syncStoredSession() || useAuthStore.getState().role !== "admin") return;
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

function sameSession(snapshot: { accessToken: string; role: string | null; userId: number }): boolean {
  const current = useAuthStore.getState();
  if (current.accessToken !== snapshot.accessToken || current.role !== snapshot.role || current.userId !== snapshot.userId) return false;
  let bound = false;
  try {
    const stored = JSON.parse(localStorage.getItem("adminSession") || "null");
    bound = localStorage.getItem("accessToken") === snapshot.accessToken && stored?.accessToken === snapshot.accessToken && stored.role === snapshot.role;
  } catch { /* An unreadable session cannot confirm an account response. */ }
  if (!bound) void current.checkCredential();
  return bound;
}

function changedSession(): StaffResult {
  return { ...accountFailure("Sesi atau akses Anda berubah. Muat ulang halaman sebelum melanjutkan."), sessionChanged: true };
}

function cacheAccount(account: Staff, token: string) {
  useStaffStore.setState(state => ({
    sessionToken: token,
    staffs: [...state.staffs.filter(row => row.id !== account.id), account],
    directoryStaffs: state.directoryStaffs.map(row => row.id === account.id ? account : row),
  }));
}

function clearAccountCache() {
  directoryRequest++;
  const state = useStaffStore.getState();
  useStaffStore.setState({ ...emptyDirectory, query: state.query, isSaving: state.isSaving,
    sessionToken: state.sessionToken, viewerRole: state.viewerRole });
}

async function saveAccount(data: StaffInput, id?: number): Promise<StaffResult> {
  if (useAuthStore.getState().syncStoredSession()) return changedSession();
  const auth = useAuthStore.getState();
  const store = useStaffStore.getState();
  if (!auth.accessToken || !accountRole(auth.role)) return accountFailure("Sesi akun tidak tersedia. Silakan login kembali.", 401);
  if (auth.role !== "admin") return deniedAccountAccess();
  if (store.isSaving) return accountFailure("Permintaan akun sedang diproses. Tunggu hingga selesai.");
  if (id !== undefined && (!Number.isSafeInteger(id) || id <= 0)) return accountFailure("Akun tidak ditemukan.", 404);
  if (!data.username.trim()) return accountFailure("Username wajib diisi.", 400, { username: "Username wajib diisi." });
  if (id === undefined && !data.password?.trim()) return accountFailure("Password wajib saat membuat akun.", 400, { password: "Password wajib saat membuat akun." });
  if (data.role !== undefined && !accountRole(data.role)) return accountFailure("Role tidak valid.", 400, { role: "Pilih Super Admin atau Staff." });
  const request = ++accountMutation;
  useStaffStore.setState({ isSaving: true });
  try {
    const payload = { username: data.username.trim(), email: data.email.trim(), is_active: data.is_active,
      ...(data.password ? { password: data.password } : {}),
      ...(data.role !== undefined ? { role: data.role } : {}),
      ...(data.report_format !== undefined ? { report_format: data.role === "admin" ? null : data.report_format } : {}) };
    if (!sameSession(auth)) return changedSession();
    const config = { headers: { Authorization: "Bearer " + auth.accessToken } };
    const response = id === undefined ? await api.post(accountEndpoint, { ...payload, role: data.role ?? "staff" }, config) : await api.patch(accountEndpoint + id + "/", payload, config);
    if (request !== accountMutation || !sameSession(auth)) return changedSession();
    const account = parseAccountResponse(response.data, id);
    if (id === undefined && account.id === auth.userId) return accountFailure("Server belum mengonfirmasi akun baru yang berbeda dari akun sesi saat ini.");
    cacheAccount(account, auth.accessToken);
    const sessionUpdated = id !== undefined && useAuthStore.getState().syncCurrentAccount({ ...account, role: accountRole(account.role)! });
    const expectedRole = data.role ?? (id === undefined ? "staff" : undefined);
    if (expectedRole && account.role !== expectedRole) return accountFailure("Server belum menerapkan role yang diminta untuk akun #" + account.id + ". Periksa akun sebelum mencoba lagi.", null, { role: "Role yang dikembalikan server berbeda dari pilihan Anda." });
    if (account.is_active !== data.is_active) return accountFailure("Server belum menerapkan status aktif yang diminta. Periksa akun sebelum mencoba lagi.");
    if (payload.report_format !== undefined && account.report_format !== payload.report_format)
      return accountFailure("Server belum mengonfirmasi format laporan. Muat ulang akun sebelum mencoba lagi.", null, { report_format: "Format yang dikembalikan server berbeda atau belum tersedia." });
    return { ok: true, account, sessionUpdated };
  } catch (error) {
    if (request !== accountMutation || !sameSession(auth)) return changedSession();
    const result = parseAccountError(error);
    if (result.status === 403 || result.status === 404) clearAccountCache();
    if (result.status === 401) useAuthStore.getState().clearSession();
    return result;
  } finally {
    if (request === accountMutation) useStaffStore.setState({ isSaving: false });
  }
}

useAuthStore.subscribe((state, previous) => {
  if (state.accessToken !== previous.accessToken || state.role !== previous.role) useStaffStore.getState().resetDirectory();
});
