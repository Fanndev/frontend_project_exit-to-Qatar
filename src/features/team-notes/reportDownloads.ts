import { reportQuery, type ReportFilters, type TeamRole } from "./teamData";
export type ReportFileType = "pdf" | "xlsx";
export function exportParams(
  filters: ReportFilters,
  role: TeamRole,
  fileType: ReportFileType,
) {
  const params = reportQuery(filters, role);
  delete params.page;
  delete params.page_size;
  return { ...params, file_type: fileType };
}
export async function readReportDownload(
  input: unknown,
  fileType: ReportFileType,
) {
  const response = input as { data?: Blob; headers?: Record<string, unknown> };
  const blob = response?.data,
    headers = response?.headers;
  const expected =
    fileType === "pdf"
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (
    !(blob instanceof Blob) ||
    !blob.size ||
    String(headers?.["content-type"]).split(";")[0] !== expected
  )
    throw new Error("Respons unduhan tidak valid. File tidak diunduh.");
  const bytes = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
  if (
    fileType === "pdf"
      ? String.fromCharCode(...bytes) !== "%PDF-"
      : bytes[0] !== 0x50 ||
        bytes[1] !== 0x4b ||
        bytes[2] !== 0x03 ||
        bytes[3] !== 0x04
  )
    throw new Error("Isi file tidak sesuai format unduhan.");
  const filename = /filename="?([^";]+)"?/i
    .exec(String(headers?.["content-disposition"]))?.[1]
    ?.trim();
  if (
    !filename ||
    filename.length > 200 ||
    !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(filename) ||
    !filename.endsWith(`.${fileType}`)
  )
    throw new Error("Nama file unduhan tidak valid.");
  return { blob, filename };
}
export async function reportDownloadError(error: unknown): Promise<string> {
  let data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob) {
    try {
      data = JSON.parse(await data.text());
    } catch {
      data = null;
    }
  }
  if (data && typeof data === "object") {
    const fields = Object.entries(data)
      .filter(([key]) => key !== "code")
      .flatMap(([key, item]) =>
        typeof item === "string"
          ? [key === "detail" ? item : `${key}: ${item}`]
          : Array.isArray(item)
            ? [`${key}: ${item.filter((v) => typeof v === "string").join(" ")}`]
            : [],
      );
    if (fields.length) return fields.join(" ");
  }
  return error instanceof Error ? error.message : "Unduhan gagal. Coba lagi.";
}
