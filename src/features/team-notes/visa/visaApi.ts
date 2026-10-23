import { readData, readPackagePage, readReport } from "../teamData";

export type VisaJamaah = {
  id: number;
  package: number;
  full_name: string;
  service_type: string;
  status: string;
  visa_status: string | null;
  is_deleted?: boolean;
  passport_number?: string;
  phone?: string;
  visa_number?: string;
  visa_document?: string | null;
  departure_date?: string | null;
  visa_expiry_date?: string | null;
  variant_name?: string;
};
type Request = (
  method: "get" | "post" | "patch",
  url: string,
  data?: unknown,
  params?: Record<string, string | number | boolean>,
) => Promise<unknown>;
const manifest = new Set([
  "registered",
  "manasik",
  "active",
  "departed",
  "returned",
]);
export const visaStages: Record<string, string> = {
  form_filled: "Formulir terisi",
  payment_confirmed: "Pembayaran dikonfirmasi",
  doc_verified: "Dokumen diverifikasi",
  data_inputted: "Data diinput",
  visa_processing: "Visa diproses",
  visa_issued: "Visa terbit",
};
export function classifyVisaJamaah(items: VisaJamaah[]) {
  const eligible = items.filter(
    (row) =>
      !row.is_deleted &&
      row.service_type === "visa_only" &&
      manifest.has(row.status),
  );
  return {
    pending: eligible.filter(
      (row) =>
        !!row.visa_status &&
        row.visa_status !== "visa_issued" &&
        Object.hasOwn(visaStages, row.visa_status),
    ),
    issued: eligible.filter((row) => row.visa_status === "visa_issued"),
    unknown: eligible.filter(
      (row) => !row.visa_status || !Object.hasOwn(visaStages, row.visa_status),
    ),
  };
}
function positive(value: number) {
  if (!Number.isSafeInteger(value) || value < 1)
    throw new Error("ID tidak valid.");
  return value;
}
function readRow(value: unknown, packageId: number): VisaJamaah {
  const row = value as VisaJamaah;
  if (
    !row ||
    !Number.isSafeInteger(row.id) ||
    row.id < 1 ||
    row.package !== packageId ||
    typeof row.full_name !== "string" ||
    typeof row.status !== "string" ||
    typeof row.service_type !== "string" ||
    !(row.visa_status === null || typeof row.visa_status === "string")
  )
    throw new Error("Data jamaah tidak sesuai paket atau kontrak layanan.");
  return row;
}
function readDetail(value: unknown, packageId: number) {
  const envelope = value as { data?: unknown };
  return readRow(envelope?.data ?? value, packageId);
}
export function createVisaApi(request: Request) {
  return {
    async correctReport(
      id: string,
      input: Record<string, unknown>,
      previous: Record<string, unknown>,
    ) {
      const report_data: Record<string, unknown> = {};
      for (const key of ["passport_al_hatim", "passport_al_mudhef"]) {
        const value = input[key];
        if (
          typeof value !== "string" ||
          !/^\d+$/.test(value) ||
          Number(value) > 1000000
        )
          throw new Error(
            "Jumlah setoran wajib bilangan bulat 0 sampai 1.000.000.",
          );
        report_data[key] = Number(value);
      }
      if (typeof input.notes !== "string" || input.notes.length > 2000)
        throw new Error("Catatan maksimal 2.000 karakter.");
      report_data.notes = input.notes.trim();
      return readReport(
        readData(
          await request(
            "patch",
            `/v1/admin/reports/team-reports/${encodeURIComponent(id)}/`,
            {
              report_data,
              previous_report_data: previous,
            },
          ),
        ),
      );
    },
    async list(packageId: number) {
      positive(packageId);
      const rows = new Map<number, VisaJamaah>();
      let page = 1,
        pages = 1;
      do {
        const result = readPackagePage(
          await request("get", "/v1/jamaah/by-paket/", undefined, {
            package_id: packageId,
            page,
            page_size: 100,
          }),
          (value) => readRow(value, packageId),
        );
        for (const row of result.items) rows.set(row.id, row);
        pages = result.pages;
        page++;
      } while (page <= pages);
      return [...rows.values()];
    },
    async detail(packageId: number, id: number) {
      positive(packageId);
      return readDetail(
        await request("get", `/v1/jamaah/${positive(id)}/`),
        positive(packageId),
      );
    },
    async update(
      packageId: number,
      id: number,
      input: Record<string, unknown>,
    ) {
      positive(packageId);
      const data = new FormData();
      for (const key of [
        "full_name",
        "passport_number",
        "phone",
        "visa_number",
      ]) {
        if (typeof input[key] === "string")
          data.append(key, (input[key] as string).trim());
      }
      if (data.has("full_name") && !data.get("full_name"))
        throw new Error("Nama jamaah wajib diisi.");
      if (input.visa_document instanceof Blob)
        data.append("visa_document", input.visa_document);
      return readDetail(
        await request("patch", `/v1/jamaah/${positive(id)}/`, data),
        positive(packageId),
      );
    },
    async issue(packageId: number, id: number, date: string, days: string) {
      positive(packageId);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
      )
        throw new Error("Tanggal mulai visa tidak valid.");
      if (!/^[1-9]\d*$/.test(days) || !Number.isSafeInteger(Number(days)))
        throw new Error("Durasi visa harus bilangan bulat positif.");
      return readDetail(
        await request("patch", `/v1/jamaah/${positive(id)}/visa-issued/`, {
          departure_date: date,
          visa_days: Number(days),
        }),
        positive(packageId),
      );
    },
  };
}
