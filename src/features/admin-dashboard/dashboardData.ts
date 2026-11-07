import type { AccountRole } from "../../types/auth";
import type { DashboardMonitoringData } from "./dashboardPreview";

export interface OperationalPackage {
  package_id: number | string;
  name: string;
  departure_date: string;
  jamaah_count: number;
  package_stage: string;
  is_active: boolean;
  active_bus_count: number;
  seats_occupied: number | null;
  seats_capacity: number | null;
  checked_in?: number;
  not_checked_in?: number;
}
export interface OperationalActivity {
  id: string | number;
  type: string;
  type_label: string;
  message: string;
  user: string;
  time: string;
  created_at: string;
}
export interface OperationalDashboard {
  cancelled_count?: number;
  monitoring?: DashboardMonitoringData;
  priority: {
    pending_approval: number;
    pending_payment_verification: number;
    departures_next_7_days: number;
    checked_in_today: number;
  };
  operational_summary: {
    total_jamaah: number;
    active_packages: number;
    active_buses: number;
  };
  upcoming_departures: OperationalPackage[];
  active_packages: OperationalPackage[];
  operational_activity: OperationalActivity[];
  last_updated: string;
}
export type DashboardCurrency = "IDR" | "SAR";
export type CurrencyAmounts = Record<DashboardCurrency, { value: string; trend?: number | null; trend_label?: string | null }>;
export interface FinancialDashboard {
  total_revenue: CurrencyAmounts;
  revenue_this_month: CurrencyAmounts;
  payment_distribution: Record<DashboardCurrency, { method: string; percentage: number }[]>;
  unresolved_count: number;
}
export interface DashboardSnapshot {
  operational: OperationalDashboard;
  financial: FinancialDashboard | null;
}
export interface RevenueReport {
  period: string;
  chart_data: { label: string; by_currency: CurrencyAmounts }[];
  summary: Record<DashboardCurrency, { highest_peak: string; average: string; total_period: string }>;
  unresolved_count: number;
}
export interface PackagePerformance {
  package_id: number | string;
  name: string;
  jamaah_count: number;
  by_currency: CurrencyAmounts;
  unresolved_count: number;
  cancels: number;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Response dashboard tidak lengkap.");
  return value as Record<string, unknown>;
}
function text(value: unknown): string {
  if (typeof value !== "string")
    throw new Error("Response dashboard tidak lengkap.");
  return value;
}
function amount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new Error("Nilai dashboard tidak valid.");
  return value;
}
function count(value: unknown): number {
  const number = amount(value);
  if (!Number.isInteger(number) || number < 0)
    throw new Error("Hitungan dashboard tidak valid.");
  return number;
}
function signedDays(value: unknown): number {
  const result = amount(value);
  if (!Number.isInteger(result)) throw new Error("Countdown visa tidak valid.");
  return result;
}
function readMonitoring(value: unknown): DashboardMonitoringData {
  const data = record(value);
  const stayCounts = list(data.stayCounts, count);
  if (stayCounts.length !== 6) throw new Error("Kelompok masa tinggal tidak lengkap.");
  return {
    stayCounts,
    services: list(data.services, item => {
      const service = record(item);
      return { name: text(service.name), jamaahCount: count(service.jamaahCount),
        packages: list(service.packages, packageItem => {
          const entry = record(packageItem);
          return { name: text(entry.name), jamaahCount: count(entry.jamaahCount), status: text(entry.status) };
        }) };
    }),
    visaCountdown: list(data.visaCountdown, item => {
      const row = record(item), expiresOn = text(row.expiresOn);
      if (!Number.isSafeInteger(row.id) || !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn))
        throw new Error("Countdown visa tidak valid.");
      return { id: row.id as number, name: text(row.name), packageName: text(row.packageName),
        expiresOn, remainingDays: signedDays(row.remainingDays) };
    }),
  };
}
function money(value: unknown): string {
  const result = text(value);
  if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(result)) throw new Error("Nilai mata uang dashboard tidak valid.");
  return result;
}
function currencyAmounts(value: unknown): CurrencyAmounts {
  const rows = record(value);
  const read = (currency: DashboardCurrency) => {
    const row = record(rows[currency]);
    return { value: money(row.value),
      trend: row.trend === null || row.trend === undefined ? null : amount(row.trend),
      trend_label: row.trend_label === null || row.trend_label === undefined ? null : text(row.trend_label) };
  };
  return { IDR: read("IDR"), SAR: read("SAR") };
}
function list<T>(value: unknown, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw new Error("Daftar dashboard tidak lengkap.");
  return value.map(read);
}
function readPackage(value: unknown): OperationalPackage {
  const row = record(value);
  if (
    (typeof row.package_id !== "string" &&
      typeof row.package_id !== "number") ||
    !String(row.package_id) ||
    typeof row.is_active !== "boolean"
  )
    throw new Error("Paket dashboard tidak valid.");
  const result: OperationalPackage = {
    package_id: row.package_id,
    name: text(row.name),
    departure_date: text(row.departure_date),
    package_stage: text(row.package_stage),
    is_active: row.is_active,
    jamaah_count: count(row.jamaah_count),
    active_bus_count: count(row.active_bus_count),
    seats_occupied:
      row.seats_occupied === null ? null : count(row.seats_occupied),
    seats_capacity:
      row.seats_capacity === null ? null : count(row.seats_capacity),
  };
  if ((result.seats_occupied === null) !== (result.seats_capacity === null))
    throw new Error("Kapasitas bus tidak lengkap.");
  if (row.checked_in !== undefined || row.not_checked_in !== undefined) {
    result.checked_in = count(row.checked_in);
    result.not_checked_in = count(row.not_checked_in);
  }
  return result;
}
function readActivity(value: unknown): OperationalActivity {
  const row = record(value);
  if (typeof row.id !== "string" && typeof row.id !== "number")
    throw new Error("Aktivitas tidak valid.");
  return {
    id: row.id,
    type: text(row.type),
    type_label: text(row.type_label),
    message: text(row.message),
    user: text(row.user),
    time: text(row.time),
    created_at: text(row.created_at),
  };
}
function responseData(value: unknown): unknown {
  const response = record(value);
  if (response.status !== "success")
    throw new Error("Pengambilan dashboard belum berhasil.");
  return response.data;
}

// Whitelist the operational contract. Staff never retains financial payloads in dashboard state.
export function readDashboardSnapshot(
  value: unknown,
  role: AccountRole,
): DashboardSnapshot {
  const data = record(responseData(value));
  const priority = record(data.priority),
    summary = record(data.operational_summary);
  const updated = text(data.last_updated);
  if (!Number.isFinite(Date.parse(updated)))
    throw new Error("Waktu pembaruan dashboard tidak valid.");
  const operational: OperationalDashboard = {
    ...(data.cancelled_count === undefined ? {} : { cancelled_count: count(data.cancelled_count) }),
    ...(data.monitoring === undefined ? {} : { monitoring: readMonitoring(data.monitoring) }),
    priority: {
      pending_approval: count(priority.pending_approval),
      pending_payment_verification: count(
        priority.pending_payment_verification,
      ),
      departures_next_7_days: count(priority.departures_next_7_days),
      checked_in_today: count(priority.checked_in_today),
    },
    operational_summary: {
      total_jamaah: count(summary.total_jamaah),
      active_packages: count(summary.active_packages),
      active_buses: count(summary.active_buses),
    },
    upcoming_departures: list(data.upcoming_departures, readPackage),
    active_packages: list(data.active_packages, readPackage),
    operational_activity: list(data.operational_activity, readActivity).filter(
      (item) => item.type === "ops" || item.type === "jamaah",
    ),
    last_updated: updated,
  };
  let financial: FinancialDashboard | null = null;
  if (role === "admin" && data.payment_distribution !== undefined) {
      const kpi = record(data.kpi);
      const revenue = record(kpi.total_revenue),
        monthly = record(kpi.revenue_this_month);
      const distribution = record(data.payment_distribution);
      const byCurrency = record(distribution.by_currency);
      const readDistribution = (currency: DashboardCurrency) => list(byCurrency[currency], (item) => {
        const row = record(item);
        return { method: text(row.method), percentage: amount(row.percentage) };
      });
      financial = {
        total_revenue: currencyAmounts(record(revenue.by_currency)),
        revenue_this_month: currencyAmounts(record(monthly.by_currency)),
        payment_distribution: { IDR: readDistribution("IDR"), SAR: readDistribution("SAR") },
        unresolved_count: count(distribution.unresolved_count),
      };
  }
  return { operational, financial };
}

export function readRevenueReport(value: unknown): RevenueReport {
  const data = record(responseData(value)),
    summary = record(record(data.summary).by_currency);
  const readSummary = (currency: DashboardCurrency) => {
    const row = record(summary[currency]);
    return { highest_peak: money(row.highest_peak), average: money(row.average), total_period: money(row.total_period) };
  };
  return {
    period: text(data.period),
    chart_data: list(data.chart_data, (item) => {
      const row = record(item);
      return { label: text(row.label), by_currency: currencyAmounts(record(row.by_currency)) };
    }),
    summary: { IDR: readSummary("IDR"), SAR: readSummary("SAR") },
    unresolved_count: count(data.unresolved_count),
  };
}
export function readPackagePerformance(value: unknown): PackagePerformance[] {
  return list(responseData(value), (item) => {
    const row = record(item);
    if (
      typeof row.package_id !== "string" &&
      typeof row.package_id !== "number"
    )
      throw new Error("Paket keuangan tidak valid.");
    return {
      package_id: row.package_id,
      name: text(row.name),
      jamaah_count: count(row.jamaah_count),
      by_currency: currencyAmounts(record(row.by_currency)),
      unresolved_count: count(row.unresolved_count),
      cancels: count(row.cancels),
    };
  });
}

export const dashboardLinks = {
  approval: "/admin/customers?status=pending_approval",
  verification: "/admin/payments?status=pending",
  departures: "/admin/departures",
  customers: "/admin/customers",
  buses: "/admin/buses",
  invoices: "/admin/invoices",
};
export const departureDetail = (id: number | string) =>
  `/admin/departures/${encodeURIComponent(String(id))}`;
export const stageLabels: Record<string, string> = {
  preparation: "Persiapan",
  data_verification: "Verifikasi Data",
  departure_preparation: "Persiapan Keberangkatan",
  in_journey: "Dalam Perjalanan",
  journey_completed: "Perjalanan Selesai",
  visa_counting: "Counting Visa",
};
