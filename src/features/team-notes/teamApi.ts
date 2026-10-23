import api from "../../services/axios";
import { useAuthStore } from "../../stores/authStore";
import { createEditorApi } from "./report-editor/editorApi";
import { createHotelApi } from "./hotel/hotelApi";
import { createVisaApi } from "./visa/visaApi";
import {
  exportParams,
  readReportDownload,
  reportDownloadError,
  type ReportFileType,
} from "./reportDownloads";
import {
  noteInput,
  reportInput,
  reportQuery,
  readData,
  readPage,
  readPackagePage,
  readReport,
  readStaffNote,
  readCount,
  readAccount,
  readReportPackage,
  type TeamRole,
  type ReportFilters,
  type ReportInput,
  type NoteInput,
} from "./teamData";

const reports = "/v1/admin/reports/team-reports/";
const notes = "/v1/admin/reports/staff-notes/";

export function createTeamApi(
  token: string,
  role: TeamRole,
  signal: AbortSignal | (() => AbortSignal),
) {
  const userId = useAuthStore.getState().userId;
  const currentSignal = () =>
    typeof signal === "function" ? signal() : signal;
  const active = () =>
    !currentSignal().aborted &&
    useAuthStore.getState().accessToken === token &&
    useAuthStore.getState().role === role &&
    useAuthStore.getState().userId === userId;
  async function request(
    method: "get" | "post" | "patch",
    url: string,
    data?: unknown,
    params?: Record<string, string | number | boolean>,
    binary = false,
  ) {
    if (!active())
      throw new Error("Sesi berubah. Silakan buka kembali halaman tim.");
    const capturedSignal = currentSignal();
    const result = await api.request({
      signal: capturedSignal,
      headers: { Authorization: `Bearer ${token}` },
      method,
      url,
      data,
      params,
      ...(binary ? { responseType: "blob" as const } : {}),
    });
    if (capturedSignal.aborted || !active())
      throw new Error("Sesi berubah. Silakan buka kembali halaman tim.");
    return binary ? result : result.data;
  }
  async function download(
    url: string,
    fileType: ReportFileType,
    params: Record<string, string | number | boolean>,
  ) {
    const capturedSignal = currentSignal();
    try {
      const file = await readReportDownload(
        await request("get", url, undefined, params, true),
        fileType,
      );
      if (capturedSignal.aborted || !active())
        throw new Error("Sesi berubah. Unduhan dibatalkan.");
      return file;
    } catch (error) {
      const message = await reportDownloadError(error);
      if (capturedSignal.aborted || !active())
        throw new Error("Sesi berubah. Unduhan dibatalkan.");
      throw new Error(message);
    }
  }
  return {
    active,
    editor: createEditorApi(request, role, userId),
    hotel: createHotelApi(request),
    visa: createVisaApi(request),
    exportReport: (id: string, fileType: ReportFileType) =>
      download(`${reports}${encodeURIComponent(id)}/export/`, fileType, {
        file_type: fileType,
      }),
    exportReports: (fileType: ReportFileType, filters: ReportFilters) =>
      download(
        `${reports}export/`,
        fileType,
        exportParams(filters, role, fileType),
      ),
    reports: async (filters: ReportFilters) =>
      readPage(
        await request("get", reports, undefined, reportQuery(filters, role)),
        readReport,
      ),
    report: async (id: string) =>
      readReport(
        readData(await request("get", reports + encodeURIComponent(id) + "/")),
      ),
    packages: async (search: string, page: number) =>
      readPackagePage(
        await request("get", "/v1/paket/", undefined, {
          search,
          page,
          page_size: 12,
        }),
        readReportPackage,
      ),
    createReport: async (input: ReportInput) =>
      readReport(readData(await request("post", reports, reportInput(input)))),
    notes: async (page = 1, pageSize = 12) =>
      readPage(
        await request("get", notes, undefined, { page, page_size: pageSize }),
        readStaffNote,
      ),
    note: async (id: string) =>
      readStaffNote(
        readData(await request("get", notes + encodeURIComponent(id) + "/")),
      ),
    createNote: async (input: NoteInput) =>
      readStaffNote(readData(await request("post", notes, noteInput(input)))),
    readNote: async (id: string) =>
      readStaffNote(
        readData(
          await request("patch", notes + encodeURIComponent(id) + "/read/"),
        ),
      ),
    count: async () => readCount(await request("get", notes + "unread-count/")),
    reportAccounts: async (search: string, page: number) => {
      if (role !== "admin")
        throw new Error("Direktori laporan hanya untuk Super Admin.");
      return readPage(
        await request("get", "/v1/accounts/users/", undefined, {
          search,
          page,
          page_size: 25,
          role: "staff",
        }),
        readAccount,
      );
    },
    reportAccount: async (id: string) => {
      if (role !== "admin")
        throw new Error("Direktori laporan hanya untuk Super Admin.");
      if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
        throw new Error("ID akun tidak valid.");
      const account = readAccount(
        await request("get", `/v1/accounts/users/${id}/`),
      );
      if (String(account.id) !== id)
        throw new Error("Identitas akun tidak sesuai permintaan.");
      return account;
    },
    accounts: async (search: string, page: number, recipients: boolean) =>
      readPage(
        await request("get", "/v1/accounts/users/", undefined, {
          search,
          page,
          page_size: 25,
          ...(recipients ? { role: "staff", is_active: true } : {}),
        }),
        readAccount,
      ),
  };
}
export type TeamApi = ReturnType<typeof createTeamApi>;
