import type { AccountRole, Staff, StaffQuery } from "../types/staff";
import decodeToken from "./decodeToken";

export const STAFF_PAGE_SIZE = 25;
export const DEFAULT_STAFF_QUERY: StaffQuery = { search: "", role: "all", status: "all", page: 1 };

export function accountRole(value: unknown): AccountRole | null {
  return value === "admin" || value === "staff" ? value : null;
}

export function accountRoleLabel(value: unknown): string {
  return value === "admin" ? "Super Admin" : value === "staff" ? "Staff" : "Role tidak tersedia";
}

export function readAccountSession(token: string) {
  if (!token) return null;
  const claims = decodeToken(token) as { user_id?: unknown; exp?: unknown; role?: unknown };
  const userId = typeof claims.user_id === "number" ? claims.user_id :
    typeof claims.user_id === "string" && /^\d+$/.test(claims.user_id) ? Number(claims.user_id) : NaN;
  if (typeof claims.exp !== "number" || !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now() ||
      !Number.isSafeInteger(userId) || userId <= 0) return null;
  return { userId, role: accountRole(claims.role) };
}

// Django is_staff/is_superuser flags are not the application's admin/staff roles.
export function canManageAccount(viewerRole: AccountRole | null, target: Staff): boolean {
  return viewerRole === "admin" && !!accountRole(target.role) || viewerRole === "staff" && target.role === "staff";
}

export function staffQueryParams(query: StaffQuery) {
  return {
    page: query.page,
    page_size: STAFF_PAGE_SIZE,
    ...(query.search.trim() ? { search: query.search.trim() } : {}),
    ...(query.role !== "all" ? { role: query.role } : {}),
    ...(query.status !== "all" ? { is_active: query.status === "active" ? "true" : "false" } : {}),
  };
}

export function normalizeStaffDirectory(payload: unknown, query: StaffQuery) {
  const body = payload as { data?: unknown; results?: unknown; count?: unknown; next?: unknown; previous?: unknown; pagination?: { count?: unknown; num_pages?: unknown; next?: unknown; previous?: unknown } } | null;
  const rows = Array.isArray(payload) ? payload : body?.results ?? body?.data;
  if (!Array.isArray(rows) || rows.some(row => !row || typeof row.id !== "number" || typeof row.username !== "string" || typeof row.role !== "string" || typeof row.is_active !== "boolean")) {
    throw new Error("Respons daftar akun tidak valid. Silakan coba lagi.");
  }
  const allRows = rows as Staff[];
  const pagination = body?.pagination;
  const isPaginated = !Array.isArray(payload) && !!body && ("pagination" in body || "count" in body || "next" in body || "previous" in body);
  if (isPaginated) {
    const count = pagination?.count ?? body?.count;
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Jumlah hasil dari server belum tersedia. Silakan coba lagi.");
    }
    const totalPages = pagination?.num_pages ?? Math.ceil(count / STAFF_PAGE_SIZE);
    if (typeof totalPages !== "number" || !Number.isSafeInteger(totalPages) || totalPages < 0) {
      throw new Error("Pagination daftar akun tidak valid. Silakan coba lagi.");
    }
    return { staffs: allRows, allRows, isPaginated: true, count, totalPages: Math.max(1, totalPages), currentPage: query.page,
      nextUrl: typeof (pagination?.next ?? body?.next) === "string" ? String(pagination?.next ?? body?.next) : null,
      prevUrl: typeof (pagination?.previous ?? body?.previous) === "string" ? String(pagination?.previous ?? body?.previous) : null };
  }
  // The current endpoint returns the complete authorized array without pagination.
  // Filter only that complete array, never a partial API page.
  const search = query.search.trim().toLowerCase();
  const filtered = allRows.filter(row =>
    (!search || row.username.toLowerCase().includes(search) || row.email?.toLowerCase().includes(search)) &&
    (query.role === "all" || row.role === query.role) &&
    (query.status === "all" || row.is_active === (query.status === "active")));
  const totalPages = Math.max(1, Math.ceil(filtered.length / STAFF_PAGE_SIZE));
  const currentPage = Math.min(query.page, totalPages);
  return { staffs: filtered.slice((currentPage - 1) * STAFF_PAGE_SIZE, currentPage * STAFF_PAGE_SIZE), allRows, isPaginated: false,
    count: filtered.length, totalPages, currentPage,
    nextUrl: currentPage < totalPages ? "next" : null, prevUrl: currentPage > 1 ? "previous" : null };
}
