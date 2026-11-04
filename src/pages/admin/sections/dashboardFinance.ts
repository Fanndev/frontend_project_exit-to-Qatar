export type DashboardCurrency = "IDR" | "SAR";

type CurrencyValue = {
  value?: number | string | null;
  by_currency?: Partial<Record<DashboardCurrency, { value?: number | string | null }>>;
};

export type PaymentDistributionRow = {
  method: string;
  payment_method?: string;
  amount?: string;
  percentage: number;
};

export type PaymentDistribution = {
  by_currency?: Partial<Record<DashboardCurrency, PaymentDistributionRow[]>>;
  unresolved_count?: number;
};

function finiteAmount(value: unknown): number {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : 0;
  return Number.isFinite(number) ? number : 0;
}

export function dashboardAmount(value: CurrencyValue | number | string | null | undefined, currency: DashboardCurrency): number {
  if (value && typeof value === "object") {
    const selected = value.by_currency?.[currency];
    return finiteAmount(selected ? selected.value : value.value);
  }
  return finiteAmount(value);
}

export function dashboardPaymentRows(value: PaymentDistribution | PaymentDistributionRow[] | null | undefined, currency: DashboardCurrency): PaymentDistributionRow[] {
  const rows = Array.isArray(value) ? value : value?.by_currency?.[currency];
  if (!Array.isArray(rows)) return [];
  return rows.filter((row): row is PaymentDistributionRow =>
    Boolean(row && typeof row.method === "string" && Number.isFinite(Number(row.percentage))));
}

export function dashboardChartRows(rows: Array<{ label: string } & CurrencyValue> | null | undefined, currency: DashboardCurrency): { label: string; value: number }[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => ({ label: row.label, value: dashboardAmount(row, currency) }));
}

type RevenueSummary = {
  highest_peak?: number | string | null;
  average?: number | string | null;
  total_period?: number | string | null;
  by_currency?: Partial<Record<DashboardCurrency, {
    highest_peak?: number | string | null;
    average?: number | string | null;
    total_period?: number | string | null;
  }>>;
};

export function dashboardSummaryAmount(summary: RevenueSummary | null | undefined, key: "highest_peak" | "average" | "total_period", currency: DashboardCurrency): number {
  return finiteAmount(summary?.by_currency?.[currency]?.[key] ?? summary?.[key]);
}

export function formatDashboardMoney(value: number, currency: DashboardCurrency): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "IDR" ? 0 : 2,
  }).format(finiteAmount(value));
}
