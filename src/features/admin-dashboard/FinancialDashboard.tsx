import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../../services/axios";
import { formatRupiah } from "../../utils/formatRupiah";
import { DashboardSection } from "./OperationalDashboard";
import {
  readPackagePerformance,
  readRevenueReport,
  type FinancialDashboard,
  type PackagePerformance,
  type RevenueReport,
} from "./dashboardData";

type Resource<T> = {
  key: string;
  data: T | null;
  loading: boolean;
  error: string | null;
};
const initial = { key: "", data: null, loading: true, error: null };
const chartColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];
const control =
  "min-h-11 rounded-lg px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";

// This component is mounted only for a verified Super Admin, never for Staff.
export function FinancialDashboardContent({
  data,
  refreshVersion,
}: {
  data: FinancialDashboard | null;
  refreshVersion: number;
}) {
  const [period, setPeriod] = useState("monthly");
  const [service, setService] = useState("all");
  const [page, setPage] = useState(1);
  const [revenueResult, setRevenue] =
    useState<Resource<RevenueReport>>(initial);
  const [packageResult, setPackages] =
    useState<Resource<PackagePerformance[]>>(initial);
  const [revenueRetry, setRevenueRetry] = useState(0);
  const [packageRetry, setPackageRetry] = useState(0);
  const revenueKey = `${period}:${refreshVersion}:${revenueRetry}`;
  const packageKey = `${service}:${refreshVersion}:${packageRetry}`;
  const revenue = revenueResult.key === revenueKey ? revenueResult : initial;
  const packages = packageResult.key === packageKey ? packageResult : initial;

  useEffect(() => {
    const controller = new AbortController();
    void api
      .get("/v1/admin/reports/revenue/", {
        params: { period },
        signal: controller.signal,
      })
      .then((response) => {
        const next = readRevenueReport(response.data);
        if (!controller.signal.aborted)
          setRevenue({
            key: revenueKey,
            data: next,
            loading: false,
            error: null,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setRevenue({
            key: revenueKey,
            data: null,
            loading: false,
            error: "Grafik pendapatan belum dapat dimuat atau akses ditolak.",
          });
      });
    return () => controller.abort();
  }, [period, refreshVersion, revenueRetry, revenueKey]);

  useEffect(() => {
    const controller = new AbortController();
    void api
      .get("/v1/admin/reports/packages/performance/", {
        params:
          service === "all"
            ? { limit: 100 }
            : { service_type: service, limit: 100 },
        signal: controller.signal,
      })
      .then((response) => {
        const next = readPackagePerformance(response.data);
        if (!controller.signal.aborted)
          setPackages({
            key: packageKey,
            data: next,
            loading: false,
            error: null,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setPackages({
            key: packageKey,
            data: null,
            loading: false,
            error: "Pendapatan paket belum dapat dimuat atau akses ditolak.",
          });
      });
    return () => controller.abort();
  }, [service, refreshVersion, packageRetry, packageKey]);

  const totalPages = Math.ceil((packages.data?.length || 0) / 5);
  const currentPage = Math.min(page, Math.max(1, totalPages));
  return (
    <div data-testid="dashboard-finance" className="space-y-6">
      <div className="border-t border-border pt-6">
        <h2 className="text-xl font-semibold">Keuangan Super Admin</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Informasi keuangan existing, terpisah dari ringkasan operasional.
        </p>
      </div>
      {data ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <DashboardSection
            title="Nilai Transaksi"
            description="Pendapatan terkonfirmasi sesuai definisi backend."
          >
            <p className="break-words text-2xl font-semibold tabular-nums">
              {formatRupiah(data.total_revenue.value)}
            </p>
            {data.total_revenue.trend !== undefined && (
              <p className="mt-2 text-sm text-muted-foreground">
                {data.total_revenue.trend > 0 ? "+" : ""}
                {data.total_revenue.trend}% {data.total_revenue.trend_label}
              </p>
            )}
          </DashboardSection>
          <DashboardSection
            title="Pendapatan Periode"
            description="Bulan berjalan, sesuai periode dashboard existing."
          >
            <p className="break-words text-2xl font-semibold tabular-nums">
              {formatRupiah(data.revenue_this_month.value)}
            </p>
          </DashboardSection>
        </div>
      ) : (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-card p-4 text-sm"
        >
          Data keuangan dashboard tidak lengkap. Segarkan data untuk mencoba
          lagi.
        </p>
      )}

      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <DashboardSection
          title="Tren Pendapatan Keuangan"
          description="Pengelompokan pendapatan menurut periode existing."
        >
          <div
            className="mb-4 flex flex-wrap gap-1"
            aria-label="Periode grafik"
          >
            {[
              ["daily", "Hari"],
              ["weekly", "Minggu"],
              ["monthly", "Bulan"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={period === value}
                onClick={() => setPeriod(value)}
                className={`${control} ${period === value ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-accent"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {revenue.loading ? (
            <p
              role="status"
              className="flex min-h-64 items-center justify-center text-sm text-muted-foreground"
            >
              Memuat grafik pendapatan…
            </p>
          ) : revenue.error ? (
            <div role="alert" className="py-6 text-sm">
              <p>{revenue.error}</p>
              <button
                type="button"
                className={`${control} mt-3 bg-primary text-primary-foreground`}
                onClick={() => setRevenueRetry((value) => value + 1)}
              >
                Coba Lagi Grafik
              </button>
            </div>
          ) : (
            revenue.data && (
              <>
                {revenue.data.chart_data.length === 0 ? (
                  <p className="flex min-h-64 items-center justify-center text-sm text-muted-foreground">
                    Belum ada pendapatan pada periode ini.
                  </p>
                ) : (
                  <div
                    className="h-64 min-w-0"
                    aria-label="Grafik tren pendapatan"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={revenue.data.chart_data}
                        margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="var(--border)"
                        />
                        <XAxis
                          dataKey="label"
                          stroke="var(--muted-foreground)"
                          fontSize={12}
                        />
                        <YAxis
                          width={64}
                          stroke="var(--muted-foreground)"
                          fontSize={11}
                          tickFormatter={(value) =>
                            new Intl.NumberFormat("id-ID", {
                              notation: "compact",
                            }).format(Number(value))
                          }
                        />
                        <Tooltip
                          formatter={(value) => formatRupiah(Number(value))}
                        />
                        <Area
                          type="monotone"
                          dataKey="value"
                          stroke="var(--chart-1)"
                          fill="var(--chart-1)"
                          fillOpacity={0.12}
                          strokeWidth={2}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
                <dl className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                  {[
                    ["Total periode", revenue.data.summary.total_period],
                    ["Rata-rata", revenue.data.summary.average],
                    ["Puncak tertinggi", revenue.data.summary.highest_peak],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="mt-1 break-words text-sm font-semibold tabular-nums">
                        {formatRupiah(Number(value))}
                      </dd>
                    </div>
                  ))}
                </dl>
                <details className="mt-4 text-sm">
                  <summary className="cursor-pointer py-2 text-primary focus-visible:outline-2 focus-visible:outline-ring">
                    Lihat data grafik
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {revenue.data.chart_data.map((row, index) => (
                      <li
                        key={index}
                        className="flex flex-wrap justify-between gap-2"
                      >
                        <span>{row.label}</span>
                        <span>{formatRupiah(row.value)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )
          )}
        </DashboardSection>
        <DashboardSection
          title="Metode Pembayaran"
          description="Distribusi pembayaran sesuai periode dashboard."
        >
          {!data ? (
            <p className="py-6 text-sm text-muted-foreground">
              Data distribusi belum tersedia. Segarkan dashboard.
            </p>
          ) : data.payment_distribution.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              Belum ada data pembayaran.
            </p>
          ) : (
            <>
              <div
                className="h-48 min-w-0"
                aria-label="Distribusi metode pembayaran"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.payment_distribution}
                      dataKey="percentage"
                      nameKey="method"
                      innerRadius={50}
                      outerRadius={70}
                      isAnimationActive={false}
                    >
                      {data.payment_distribution.map((item, index) => (
                        <Cell
                          key={item.method}
                          fill={chartColors[index % chartColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-3">
                {data.payment_distribution.map((item, index) => (
                  <li
                    key={item.method}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            chartColors[index % chartColors.length],
                        }}
                      />
                      {item.method}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {item.percentage}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </DashboardSection>
      </div>

      <DashboardSection
        title="Pendapatan per Paket"
        description="Kinerja keuangan paket khusus Super Admin."
      >
        <div className="mb-4 flex flex-wrap gap-1" aria-label="Layanan paket">
          {[
            ["all", "Semua"],
            ["full_package", "Exit to Qatar"],
            ["visa_only", "Visa Only"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={service === value}
              onClick={() => {
                setService(value);
                setPage(1);
              }}
              className={`${control} ${service === value ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-accent"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {packages.loading ? (
          <p role="status" className="py-6 text-sm text-muted-foreground">
            Memuat pendapatan paket…
          </p>
        ) : packages.error ? (
          <div role="alert" className="py-4 text-sm">
            <p>{packages.error}</p>
            <button
              type="button"
              className={`${control} mt-3 bg-primary text-primary-foreground`}
              onClick={() => setPackageRetry((value) => value + 1)}
            >
              Coba Lagi Pendapatan Paket
            </button>
          </div>
        ) : packages.data?.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            Belum ada data pendapatan paket.
          </p>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {packages.data
                ?.slice((currentPage - 1) * 5, currentPage * 5)
                .map((item) => (
                  <li
                    key={item.package_id}
                    className="flex min-w-0 flex-col justify-between gap-2 py-4 sm:flex-row"
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold [overflow-wrap:anywhere]">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {item.jamaah_count} jamaah · {item.cancels} batal
                      </p>
                    </div>
                    <p className="break-words text-base font-semibold tabular-nums">
                      {formatRupiah(item.revenue)}
                    </p>
                  </li>
                ))}
            </ul>
            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <span>
                  Halaman {currentPage} dari {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setPage(currentPage - 1)}
                    className={`${control} bg-muted text-foreground disabled:opacity-50`}
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(currentPage + 1)}
                    className={`${control} bg-muted text-foreground disabled:opacity-50`}
                  >
                    Selanjutnya
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </DashboardSection>
    </div>
  );
}
