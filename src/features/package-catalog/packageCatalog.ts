import type { Service } from "../../types/service";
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
    if (["price_asc", "price_desc"].includes(filters.sort)) {
      const pa = Number(packageServiceType(a) === "visa_only" ? a.visa_price : a.price),
        pb = Number(packageServiceType(b) === "visa_only" ? b.visa_price : b.price);
      if (!Number.isFinite(pa) || !Number.isFinite(pb))
        return (
          Number(!Number.isFinite(pa)) - Number(!Number.isFinite(pb)) ||
          fallback(a, b)
        );
      return (
        (filters.sort === "price_desc" ? pb - pa : pa - pb) || fallback(a, b)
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
