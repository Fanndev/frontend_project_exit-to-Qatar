import {
  isAccountReportFormat,
  type AccountReportFormat,
} from "../../utils/reportFormats";

export type TeamRole = "admin" | "staff";
export const reportTypes = {
  legacy: "Laporan lama",
  visa: "Visa Only",
  full_package: "Exit Qatar / Full Paket",
  hotel: "Hotel",
  field_1: "Lapangan 1",
  field_2: "Lapangan 2",
} as const;
export type ReportType = keyof typeof reportTypes;
export type TeamReport = {
  id: string;
  title: string;
  body: string;
  report_date: string;
  package_label: string;
  author: number | null;
  author_name: string;
  created_at: string;
  report_type?: ReportType;
  package?: number | null;
  schema_version?: number;
  report_data?: Record<string, unknown>;
  context_snapshot?: Record<string, unknown>;
  source_snapshot?: Record<string, unknown>;
  result?: Record<string, unknown>;
};
export type ReportPackage = { id: number; name: string; group: string };
export type StaffNote = {
  id: string;
  title: string;
  body: string;
  sender: number | null;
  sender_name: string;
  recipient: number | null;
  recipient_name: string;
  sent_at: string;
  read_at: string | null;
};
export type ReportInput = Pick<
  TeamReport,
  "title" | "body" | "report_date" | "package_label"
>;
export type NoteInput = { title: string; body: string; recipient: number };
export type Page<T> = { items: T[]; count: number; pages: number };
export type AccountChoice = {
  id: number;
  username: string;
  role: TeamRole;
  is_active: boolean;
  report_format?: AccountReportFormat | null;
};
export type ReportFilters = {
  search?: string;
  date_from?: string;
  date_to?: string;
  author_id?: string;
  package_id?: string;
  report_type?: string;
  page: number;
};
export const teamTime = (value: string) =>
  new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Respons layanan tidak valid. Coba lagi.");
  return value as Record<string, unknown>;
}
function string(value: unknown): string {
  if (typeof value !== "string") throw new Error("Data layanan tidak lengkap.");
  return value;
}
function integer(value: unknown, minimum = 0): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < minimum
  )
    throw new Error("Angka dari layanan tidak valid.");
  return value;
}
function identity(value: unknown): number | null {
  return value === null ? null : integer(value, 1);
}
function timestamp(value: unknown): string {
  const result = string(value);
  if (!Number.isFinite(Date.parse(result)))
    throw new Error("Waktu dari layanan tidak valid.");
  return result;
}
export function validDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number(value.slice(0, 4)) > 0 &&
    !isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
function textField(
  value: unknown,
  label: string,
  max: number,
  optional = false,
): string {
  const text = string(value).trim();
  if ((!text && !optional) || [...text].length > max)
    throw new Error(
      `${label} ${optional ? "maksimal" : "wajib diisi, maksimal"} ${max} karakter.`,
    );
  return text;
}
export function reportInput(input: ReportInput): ReportInput {
  if (!validDate(input.report_date))
    throw new Error("Tanggal laporan harus tanggal kalender yang valid.");
  return {
    title: textField(input.title, "Judul", 120),
    body: textField(input.body, "Isi kegiatan/kendala", 8000),
    report_date: input.report_date,
    package_label: textField(
      input.package_label,
      "Paket/perjalanan",
      120,
      true,
    ),
  };
}
export function noteInput(input: NoteInput): NoteInput {
  return {
    title: textField(input.title, "Judul", 120),
    body: textField(input.body, "Isi catatan", 1000),
    recipient: integer(input.recipient, 1),
  };
}
export function reportQuery(filters: ReportFilters, role: TeamRole) {
  const params: Record<string, string | number> = {
    page: integer(filters.page, 1),
    page_size: 12,
  };
  if (filters.search?.trim()) params.search = filters.search.trim();
  for (const key of ["date_from", "date_to"] as const)
    if (filters[key]) {
      if (!validDate(filters[key]))
        throw new Error("Filter tanggal tidak valid.");
      params[key] = filters[key];
    }
  if (
    filters.date_from &&
    filters.date_to &&
    filters.date_from > filters.date_to
  )
    throw new Error("Tanggal akhir tidak boleh sebelum tanggal awal.");
  if (role === "admin" && filters.author_id)
    params.author_id = integer(Number(filters.author_id), 1);
  if (filters.package_id)
    params.package_id = integer(Number(filters.package_id), 1);
  if (filters.report_type) {
    if (!Object.hasOwn(reportTypes, filters.report_type))
      throw new Error("Jenis laporan tidak valid.");
    params.report_type = filters.report_type;
  }
  return params;
}
const reportFilterKeys = [
  "search",
  "package_id",
  "report_type",
  "date_from",
  "date_to",
  "author_id",
] as const;

export function readReportFilters(
  params: URLSearchParams,
  role: TeamRole,
): ReportFilters {
  const rawPage = params.get("page") || "1";
  const page =
    /^\d+$/.test(rawPage) &&
    Number.isSafeInteger(Number(rawPage)) &&
    Number(rawPage) > 0
      ? Number(rawPage)
      : 1;
  const filters: ReportFilters = { page };
  for (const key of reportFilterKeys) {
    const value = params.get(key)?.trim();
    if (value && (key !== "author_id" || role === "admin"))
      filters[key] = value;
  }
  return filters;
}
export function updateReportFilters(
  params: URLSearchParams,
  patch: Partial<ReportFilters>,
  role: TeamRole,
) {
  const next = reportNavigation(params);
  for (const key of reportFilterKeys) {
    if (key in patch) {
      const value = patch[key]?.trim();
      if (value) next.set(key, value);
      else next.delete(key);
    }
  }
  if (role !== "admin") next.delete("author_id");
  if (patch.page && patch.page > 1) next.set("page", String(patch.page));
  else next.delete("page");
  return next;
}
export function resetReportFilters(params: URLSearchParams) {
  const next = reportNavigation(params);
  for (const key of [...reportFilterKeys, "page"]) next.delete(key);
  return next;
}
export function reportNavigation(
  params: URLSearchParams,
  id?: string,
  compose = false,
) {
  const next = new URLSearchParams(params);
  next.delete("report");
  next.delete("compose");
  next.delete("edit_visa");
  if (id) next.set("report", id);
  else if (compose) next.set("compose", "1");
  return next;
}
export function reportDate(value: string) {
  return new Date(value + "T12:00:00Z").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function readReportPackage(value: unknown): ReportPackage {
  const d = record(value);
  return {
    id: integer(d.id, 1),
    name: string(d.name),
    group: d.group === undefined ? "" : string(d.group),
  };
}
export function readReport(value: unknown): TeamReport {
  const d = record(value);
  const date = string(d.report_date);
  if (!validDate(date))
    throw new Error("Tanggal laporan dari layanan tidak valid.");
  const report: TeamReport = {
    id: string(d.id),
    title: string(d.title),
    body: string(d.body),
    report_date: date,
    package_label: string(d.package_label),
    author: identity(d.author),
    author_name: string(d.author_name),
    created_at: timestamp(d.created_at),
  };
  if (d.report_type !== undefined) {
    const kind = string(d.report_type);
    if (!Object.hasOwn(reportTypes, kind))
      throw new Error("Jenis laporan dari layanan belum didukung.");
    report.report_type = kind as ReportType;
    if (kind !== "legacy") {
      const datedHotel = kind === "hotel" && d.schema_version === 2;
      const passportVisa = kind === "visa" && d.schema_version === 2;
      const fieldFinance = (kind === "field_1" || kind === "field_2") && d.schema_version === 2;
      if (d.schema_version !== 1 && !datedHotel && !passportVisa && !fieldFinance)
        throw new Error("Versi laporan belum didukung.");
      if (fieldFinance) {
        const finance = record(record(d.result).finance);
        if (!Array.isArray(finance.transactions)) throw new Error("Rincian keuangan tidak lengkap.");
        record(finance.by_currency);
        record(finance.cash_balances);
      }
      if (datedHotel && d.package !== null)
        throw new Error("Laporan operasional Hotel tidak memakai paket.");
      report.package = datedHotel ? null : integer(d.package, 1);
      report.schema_version = d.schema_version as number;
      for (const key of [
        "report_data",
        "context_snapshot",
        "source_snapshot",
        "result",
      ] as const)
        report[key] = record(d[key]);
    }
  }
  return report;
}
export function readStaffNote(value: unknown): StaffNote {
  const d = record(value);
  return {
    id: string(d.id),
    title: string(d.title),
    body: string(d.body),
    sender: identity(d.sender),
    sender_name: string(d.sender_name),
    recipient: identity(d.recipient),
    recipient_name: string(d.recipient_name),
    sent_at: timestamp(d.sent_at),
    read_at: d.read_at === null ? null : timestamp(d.read_at),
  };
}
export function readAccount(value: unknown): AccountChoice {
  const d = record(value);
  if (
    !["admin", "staff"].includes(String(d.role)) ||
    typeof d.is_active !== "boolean" ||
    (d.report_format !== undefined &&
      d.report_format !== null &&
      !isAccountReportFormat(d.report_format))
  )
    throw new Error("Data akun tidak valid.");
  return {
    id: integer(d.id, 1),
    username: string(d.username),
    role: d.role as TeamRole,
    is_active: d.is_active,
    ...(d.report_format !== undefined
      ? { report_format: d.report_format as AccountChoice["report_format"] }
      : {}),
  };
}
export function readData(value: unknown): unknown {
  const d = record(value);
  if (d.status !== true) throw new Error("Layanan gagal memuat data.");
  return d.data;
}
export function readPage<T>(
  value: unknown,
  parse: (item: unknown) => T,
): Page<T> {
  const data = readData(value),
    pagination = record(record(value).pagination);
  if (!Array.isArray(data)) throw new Error("Daftar dari layanan tidak valid.");
  return {
    items: data.map(parse),
    count: integer(pagination.count),
    pages: integer(pagination.num_pages, 1),
  };
}
// Paket's native endpoints return an object/complete array, unlike reports.
// Keep this compatibility at the Paket boundary; report errors stay strict.
export function readPackageData(value: unknown): unknown {
  const data = record(value);
  return Object.hasOwn(data, "status") ? readData(data) : data;
}
export function readPackagePage<T>(
  value: unknown,
  parse: (item: unknown) => T,
): Page<T> {
  return Array.isArray(value)
    ? { items: value.map(parse), count: value.length, pages: 1 }
    : readPage(value, parse);
}
export function readCount(value: unknown): number {
  return integer(record(readData(value)).unread_count);
}
// Read is irreversible in this contract. A GET started before PATCH must not revert it.
export function mergeNotes(
  previous: Record<string, StaffNote>,
  incoming: StaffNote[],
): Record<string, StaffNote> {
  const merged = { ...previous };
  for (const note of incoming)
    merged[note.id] = {
      ...note,
      read_at: previous[note.id]?.read_at ?? note.read_at,
    };
  return merged;
}
export function teamError(error: unknown): string {
  const response = (error as { response?: { status?: number; data?: unknown } })
    ?.response;
  const data = response?.data;
  if (data && typeof data === "object") {
    const labels: Record<string, string> = {
      title: "Judul",
      body: "Isi",
      report_date: "Tanggal laporan",
      package_label: "Paket/perjalanan",
      recipient: "Penerima",
      date_from: "Tanggal awal",
      date_to: "Tanggal akhir",
      author_id: "Penulis",
    };
    const parts = Object.entries(data)
      .filter(([, value]) => typeof value === "string" || Array.isArray(value))
      .map(
        ([key, value]) =>
          `${labels[key] ? labels[key] + ": " : ""}${Array.isArray(value) ? value.join(" ") : value}`,
      );
    if (parts.length) return parts.join(" ");
  }
  if (response?.status === 404)
    return "Data atau halaman tidak ditemukan. Kembali ke halaman pertama atau muat ulang.";
  return error instanceof Error
    ? error.message
    : "Permintaan gagal. Periksa koneksi lalu coba lagi.";
}
