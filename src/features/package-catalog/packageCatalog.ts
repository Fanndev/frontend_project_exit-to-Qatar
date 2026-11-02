import type { Service } from "../../types/service";
import type { Money } from "../../types/currency";
import { formatMoney } from "../../utils/currency";

export function catalogPriceFields(packageType: string, variant = false) {
  const base = !variant && packageType === "visa_only" ? "visa_price" : "price";
  const fields: { name: string; label: string }[] = [];
  for (const currency of ["SAR", "IDR"] as const) {
    const suffix = currency.toLowerCase();
    fields.push({ name: `${base}_${suffix}`, label: `Harga ${currency}` });
    if (!["visa_only", "reactivation_visa"].includes(packageType))
      fields.push({ name: `${variant ? "dp_amount" : "dp"}_${suffix}`, label: `DP ${currency}` });
    if (variant && packageType === "visa_only")
      fields.push({ name: `hotel_aziziyyah_price_${suffix}`, label: `Hotel Aziziyyah ${currency}` });
  }
  return fields;
}

export function catalogPricePayload(
  values: Record<string, unknown>,
  packageType: string,
  variant = false,
  original?: Record<string, unknown>,
): Record<string, Money | null> {
  const prices: Record<string, Money | null> = {};
  const fieldErrors: Record<string, string> = {};
  const fields = catalogPriceFields(packageType, variant);
  for (const field of fields) {
    const raw = values[field.name];
    const value = typeof raw === "string" ? raw.trim() : raw;
    prices[field.name] = value === "" || value == null ? null : String(value);
    if (prices[field.name] !== null &&
        (typeof value !== "string" || !/^\d{1,13}(?:\.\d{1,2})?$/.test(value) || Number(value) <= 0))
      fieldErrors[field.name] = `${field.label} harus positif, maksimal 13 digit sebelum titik dan 2 desimal.`;
  }
  const base = !variant && packageType === "visa_only" ? "visa_price" : "price";
  const dp = variant ? "dp_amount" : "dp";
  if (["visa_only", "reactivation_visa"].includes(packageType)) {
    prices[`${dp}_sar`] = null;
    prices[`${dp}_idr`] = null;
  }
  const payload = Object.fromEntries(Object.entries(prices).filter(([key, value]) => !original || value !== (original[key] ?? null)));
  if (!original || Object.keys(payload).length) {
    if (!prices[`${base}_sar`] && !prices[`${base}_idr`]) {
      for (const suffix of ["sar", "idr"]) fieldErrors[`${base}_${suffix}`] ||= "Isi sekurangnya satu tarif SAR atau IDR.";
    }
    for (const suffix of ["sar", "idr"]) {
      const price = prices[`${base}_${suffix}`];
      const downPayment = prices[`${dp}_${suffix}`];
      if (downPayment && (!price || Number(downPayment) >= Number(price)))
        fieldErrors[`${dp}_${suffix}`] = `DP ${suffix.toUpperCase()} harus lebih kecil dari harga dalam mata uang yang sama.`;
      const hotel = prices[`hotel_aziziyyah_price_${suffix}`];
      if (hotel && !price) fieldErrors[`hotel_aziziyyah_price_${suffix}`] = `Isi harga dasar ${suffix.toUpperCase()} sebelum tarif hotel.`;
    }
  }
  if (Object.keys(fieldErrors).length) throw Object.assign(new Error("Periksa tarif yang ditandai."), { fieldErrors });
  return payload;
}

export function catalogPriceText(values: Record<string, unknown>, prefix: string): string {
  const amounts = (["SAR", "IDR"] as const).flatMap(currency => {
    const value = values[`${prefix}_${currency.toLowerCase()}`];
    if (typeof value !== "string") return [];
    const formatted = formatMoney(value, currency);
    return formatted === "—" ? [] : [formatted];
  });
  return amounts.join(" · ") || "Tarif SAR/IDR belum tersedia";
}

export function catalogRemainingText(values: Record<string, unknown>): string {
  const remaining: Record<string, string> = {};
  for (const currency of ["SAR", "IDR"] as const) {
    const suffix = currency.toLowerCase();
    const price = values[`price_${suffix}`], dp = values[`dp_${suffix}`];
    if (typeof price === "string" && typeof dp === "string" && formatMoney(price, currency) !== "—" && formatMoney(dp, currency) !== "—" && Number(dp) > 0 && Number(price) >= Number(dp))
      remaining[`remaining_${suffix}`] = ((Math.round(Number(price) * 100) - Math.round(Number(dp) * 100)) / 100).toFixed(2);
  }
  return Object.keys(remaining).length ? catalogPriceText(remaining, "remaining") : "—";
}

export function catalogFormErrors(failure: any): Record<string, string> {
  const errors: Record<string, string> = {};
  const visit = (value: unknown, path: string) => {
    if (typeof value === "string") errors[path || "form"] = value;
    else if (Array.isArray(value) && value.every(item => typeof item === "string")) errors[path || "form"] = value.join(" ");
    else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) visit(item, path ? `${path}.${key}` : ["detail", "message", "non_field_errors"].includes(key) ? "form" : key);
    }
  };
  visit(failure?.fieldErrors ?? failure?.response?.data ?? { form: failure?.message || "Paket belum berhasil disimpan. Coba lagi." }, "");
  return Object.keys(errors).length ? errors : { form: "Paket belum berhasil disimpan. Coba lagi." };
}
export type PackageServiceType = "full_package" | "visa_only" | "reactivation_visa" | "paket_la";
export type PackageFilters = {
  service: PackageServiceType;
  archive: "operational" | "archived";
  query: string;
  packageId: string;
  stage: string;
  status: "all" | "active" | "inactive";
  sort: string;
};
export type CatalogPackage = Service & {
  has_visa_only: boolean;
  is_active: boolean;
  registration_end_date?: string | null;
};
export const defaultPackageFilters = (
  service: PackageServiceType = "full_package",
): PackageFilters => ({
  service,
  archive: "operational",
  query: "",
  packageId: "all",
  stage: "all",
  status: "all",
  sort: "nearest",
});

export function packageServiceType(item: CatalogPackage): PackageServiceType {
  if (item.package_type === "reactivation_visa") return "reactivation_visa";
  if (item.package_type === "land_arrangement") return "paket_la";
  if (item.package_type === "visa_only" || item.has_visa_only) return "visa_only";
  return "full_package";
}

export const DEPARTURE_TIMEZONE_OPTIONS = [
  { value: "Asia/Riyadh", label: "Saudi Arabia (Asia/Riyadh - AST)", shortLabel: "Saudi (AST)" },
  { value: "Asia/Jakarta", label: "WIB - Indonesia Barat (Asia/Jakarta - UTC+7)", shortLabel: "WIB" },
  { value: "Asia/Makassar", label: "WITA - Indonesia Tengah (Asia/Makassar - UTC+8)", shortLabel: "WITA" },
  { value: "Asia/Jayapura", label: "WIT - Indonesia Timur (Asia/Jayapura - UTC+9)", shortLabel: "WIT" },
] as const;

export const DEPARTURE_INFO_STAGES = [
  { value: "registration", label: "Masa Pendaftaran", color: "bg-slate-50 text-slate-700 border-slate-200" },
  { value: "hayya_checklist", label: "Checklist/Verifikasi Hayya", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "meeting_point", label: "Info Titik Kumpul", color: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "itinerary", label: "Info Itinerary", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { value: "journey_completed", label: "Perjalanan Selesai", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
] as const;

// Source: PackageStageTransitionService & backend TravelPackageSerializer validation.
export function stageOptions(service: PackageServiceType) {
  const common = [
    { value: "preparation", label: "Persiapan" },
    { value: "data_verification", label: "Verifikasi Data" },
  ];
  if (service === "full_package") {
    return [
      ...common,
      { value: "departure_preparation", label: "Persiapan Keberangkatan" },
      { value: "in_journey", label: "Sedang Dalam Perjalanan" },
      { value: "journey_completed", label: "Perjalanan Telah Selesai" },
    ];
  }
  if (service === "visa_only") {
    return [
      ...common,
      { value: "visa_counting", label: "Hitung Masa Aktif Visa" },
      { value: "journey_completed", label: "Perjalanan Telah Selesai" },
    ];
  }
  // reactivation_visa & paket_la (backend mewajibkan preparation untuk jenis paket non-operasional)
  return [
    { value: "preparation", label: "Persiapan" },
  ];
}
export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function dateKey(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return null;
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
    ? value
    : null;
}
export function packageDate(item: CatalogPackage): string | null {
  const sType = packageServiceType(item);
  return dateKey(
    sType === "visa_only"
      ? item.registration_end_date
      : item.departure_date || item.registration_end_date,
  );
}
export function filterPackages(
  items: CatalogPackage[],
  filters: PackageFilters,
  today: string,
): CatalogPackage[] {
  const query = filters.query.trim().toLocaleLowerCase("id-ID");
  const filtered = items.filter(
    (item) =>
      packageServiceType(item) === filters.service &&
      (item.is_archived === true) === (filters.archive === "archived") &&
      (filters.packageId === "all" || String(item.id) === filters.packageId) &&
      (!query ||
        `${item.name} ${item.group}`
          .toLocaleLowerCase("id-ID")
          .includes(query)) &&
      (filters.stage === "all" || item.package_stage === filters.stage) &&
      (filters.status === "all" ||
        item.is_active === (filters.status === "active")),
  );
  const fallback = (a: CatalogPackage, b: CatalogPackage) =>
    a.name.localeCompare(b.name, "id-ID") ||
    String(a.id).localeCompare(String(b.id), "id-ID", { numeric: true });
  return filtered.sort((a, b) => {
    if (["price_asc", "price_desc", "price_sar_asc", "price_sar_desc"].includes(filters.sort)) {
      const suffix = filters.sort.includes("_sar_") ? "sar" : "idr";
      const price = (item: CatalogPackage) => {
        const value = item[`${packageServiceType(item) === "visa_only" ? "visa_price" : "price"}_${suffix}` as keyof CatalogPackage];
        return typeof value === "string" && formatMoney(value, suffix === "sar" ? "SAR" : "IDR") !== "—" && Number(value) > 0 ? Number(value) : NaN;
      };
      const pa = price(a), pb = price(b);
      if (!Number.isFinite(pa) || !Number.isFinite(pb))
        return (
          Number(!Number.isFinite(pa)) - Number(!Number.isFinite(pb)) ||
          fallback(a, b)
        );
      return (
        (filters.sort.endsWith("_desc") ? pb - pa : pa - pb) || fallback(a, b)
      );
    }
    if (filters.sort === "newest" || filters.sort === "oldest") {
      const ta = a.created_at ? new Date(a.created_at).getTime() : NaN,
        tb = b.created_at ? new Date(b.created_at).getTime() : NaN;
      if (!Number.isFinite(ta) || !Number.isFinite(tb))
        return (
          Number(!Number.isFinite(ta)) - Number(!Number.isFinite(tb)) ||
          fallback(a, b)
        );
      return (filters.sort === "newest" ? tb - ta : ta - tb) || fallback(a, b);
    }
    const da = packageDate(a),
      db = packageDate(b);
    if (!da || !db) return Number(!da) - Number(!db) || fallback(a, b);
    if (filters.sort === "date_desc")
      return db.localeCompare(da) || fallback(a, b);
    const aPast = da < today,
      bPast = db < today;
    return (
      Number(aPast) - Number(bPast) ||
      (aPast ? db.localeCompare(da) : da.localeCompare(db)) ||
      fallback(a, b)
    );
  });
}

/** The current API has no service/stage filter or upcoming-first ordering.
 * Publish only a verified complete authorized collection; never a partial page. */
export async function loadPackageCatalog(
  fetchPage: (page: number) => Promise<unknown>,
  signal?: AbortSignal,
): Promise<{ items: CatalogPackage[]; count: number }> {
  const items: CatalogPackage[] = [],
    seen = new Set<string>();
  let expectedCount: number | null = null,
    expectedPages = 1;
  const checkAbort = () => {
    if (signal?.aborted)
      throw new DOMException("Permintaan dibatalkan", "AbortError");
  };
  for (let page = 1; page <= expectedPages; page++) {
    checkAbort();
    const response = await fetchPage(page);
    checkAbort();
    // TravelPackageViewSet currently returns a complete raw array. Also accept
    // the project's explicit pagination envelope, verifying every page below.
    if (Array.isArray(response) && page !== 1)
      throw Error("Format pagination paket berubah. Coba muat ulang.");
    const body = (
      Array.isArray(response)
        ? {
            status: true,
            data: response,
            pagination: { count: response.length, num_pages: 1 },
          }
        : response
    ) as {
      status?: boolean;
      data?: unknown;
      pagination?: { count?: number; num_pages?: number };
    };
    const count = body?.pagination?.count,
      pages = body?.pagination?.num_pages;
    if (
      body?.status !== true ||
      !Array.isArray(body.data) ||
      !Number.isSafeInteger(count) ||
      count! < 0 ||
      !Number.isSafeInteger(pages) ||
      pages! < 1
    )
      throw Error("Response pagination paket tidak valid. Coba muat ulang.");
    if (expectedCount === null) {
      expectedCount = count!;
      expectedPages = pages!;
    } else if (count !== expectedCount || pages !== expectedPages)
      throw Error("Data paket berubah saat dimuat. Coba muat ulang.");
    for (const raw of body.data) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw))
        throw Error("Response paket tidak valid.");
      const item = raw as Record<string, unknown>;
      if (
        (typeof item.id !== "number" && typeof item.id !== "string") ||
        !String(item.id).trim() ||
        typeof item.name !== "string" ||
        typeof item.is_active !== "boolean"
      )
        throw Error("Response identitas/status paket tidak valid.");
      if (typeof item.has_visa_only !== "boolean")
        throw Error(
          "Kategori resmi paket belum tersedia pada response server.",
        );
      if (
        !dateKey(item.departure_date) ||
        (item.registration_end_date != null &&
          !dateKey(item.registration_end_date))
      )
        throw Error("Response tanggal paket tidak valid.");
      const id = String(item.id);
      if (seen.has(id))
        throw Error(
          "Response paket duplikat. Data mungkin berubah; coba muat ulang.",
        );
      seen.add(id);
      items.push({
        ...item,
        group: typeof item.group === "string" ? item.group : "",
      } as CatalogPackage);
    }
    if (
      items.length > expectedCount ||
      (page < expectedPages && body.data.length === 0)
    )
      throw Error("Pagination paket belum lengkap. Coba muat ulang.");
  }
  if (expectedCount === null || items.length !== expectedCount)
    throw Error("Data paket belum lengkap sesuai total API. Coba muat ulang.");
  return { items, count: expectedCount };
}
