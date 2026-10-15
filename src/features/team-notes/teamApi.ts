import api from "../../services/axios";
import { useAuthStore } from "../../stores/authStore";
import { createEditorApi } from "./report-editor/editorApi";
import {
  noteInput,
  reportInput,
  reportQuery,
  readData,
  readPage,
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
  const currentSignal = () =>
    typeof signal === "function" ? signal() : signal;
  const active = () =>
    !currentSignal().aborted &&
    useAuthStore.getState().accessToken === token &&
    useAuthStore.getState().role === role;
  async function request(
    method: "get" | "post" | "patch",
    url: string,
    data?: unknown,
    params?: Record<string, string | number | boolean>,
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
    });
    if (capturedSignal.aborted || !active())
      throw new Error("Sesi berubah. Silakan buka kembali halaman tim.");
    return result.data;
  }
  return {
    active,
    editor: createEditorApi(request, role),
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
      readPage(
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
