export const accountReportFormats = {
  hotel: "Hotel",
  field_1: "Lapangan 1",
  field_2: "Lapangan 2",
  full_package: "Exit Qatar / Full Paket",
  visa: "Visa Only",
} as const;
export type AccountReportFormat = keyof typeof accountReportFormats;
export const isAccountReportFormat = (value: unknown): value is AccountReportFormat =>
  typeof value === "string" && Object.hasOwn(accountReportFormats, value);

export type ReportIdentity = {
  id: number;
  username: string;
  role: "admin" | "staff";
  report_format: AccountReportFormat | null;
};

// Read /me only; a directory selection or assignment is never an identity source.
export function readReportIdentity(value: unknown, id: number, role: ReportIdentity["role"]): ReportIdentity {
  const row = value as Partial<ReportIdentity> & { is_active?: unknown } | null;
  if (!row || row.id !== id || row.role !== role || row.is_active !== true ||
      typeof row.username !== "string" || !row.username.trim() ||
      !(row.report_format === null || isAccountReportFormat(row.report_format)) ||
      role === "admin" && row.report_format !== null) {
    throw new Error("Identitas atau penetapan format akun belum dapat diverifikasi. Muat ulang akun sebelum melanjutkan.");
  }
  return { id, username: row.username, role, report_format: row.report_format };
}
