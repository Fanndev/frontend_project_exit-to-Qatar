import type { Staff, StaffFailure, StaffInput } from "../types/staff";
import { accountRole } from "./staffDirectory";
import { isAccountReportFormat } from "./reportFormats";

export function parseAccountId(value: string | null | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function accountFailure(message: string, status: number | null = null, fieldErrors: StaffFailure["fieldErrors"] = {}): StaffFailure {
  return { ok: false, message, status, fieldErrors };
}

export function parseAccountResponse(data: unknown, expectedId?: number): Staff {
  const body = data as { data?: unknown } | null;
  const row = (body?.data ?? data) as Partial<Staff> | null;
  if (!row || !Number.isSafeInteger(row.id) || Number(row.id) <= 0 ||
      expectedId !== undefined && row.id !== expectedId || typeof row.username !== "string" ||
      typeof row.email !== "string" || !accountRole(row.role) || typeof row.is_active !== "boolean" ||
      row.report_format !== undefined && row.report_format !== null && !isAccountReportFormat(row.report_format)) {
    throw new Error("Server belum mengonfirmasi data akun yang valid. Muat ulang akun sebelum mencoba lagi.");
  }
  // Only store account fields; never retain a password accidentally returned by an API.
  return { id: row.id!, username: row.username, email: row.email, role: row.role!, is_active: row.is_active,
    ...(row.report_format !== undefined ? { report_format: row.report_format } : {}) };
}

export function parseAccountError(error: unknown): StaffFailure {
  const response = (error as { response?: { status?: number; data?: unknown } })?.response;
  const status = response?.status ?? null;
  const fields: StaffFailure["fieldErrors"] = {};
  const general: string[] = [];
  if (typeof response?.data === "string" && response.data.trim() && !response.data.includes("<")) general.push(response.data);
  else if (response?.data && typeof response.data === "object") {
    for (const [key, value] of Object.entries(response.data)) {
      const text = typeof value === "string" ? value : Array.isArray(value) ? value.filter(item => typeof item === "string").join(" ") : "";
      if (!text) continue;
      if (["username", "email", "password", "role", "is_active", "report_format"].includes(key)) fields[key as keyof StaffInput] = text;
      else if (["detail", "message", "non_field_errors", "error"].includes(key)) general.push(text);
    }
  }
  const fallback = status === 403 ? "Akses ditolak. Anda tidak memiliki izin untuk aksi akun ini." :
    status === 404 ? "Akun tidak ditemukan atau sudah tidak tersedia." :
    status === 401 ? "Sesi berakhir. Silakan login kembali." :
    Object.keys(fields).length ? "Periksa field yang ditandai." :
    error instanceof Error && !response && !("request" in error) ? error.message : "Gagal memproses akun. Periksa koneksi lalu coba lagi.";
  return accountFailure(general.join(" ") || fallback, status, fields);
}
