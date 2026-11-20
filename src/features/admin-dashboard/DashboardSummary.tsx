import { Bus, Package, TrendingUp, UserRoundX, Users } from "lucide-react";
import type { CSSProperties } from "react";
import type { FinancialDashboard, OperationalDashboard } from "./dashboardData";
import { formatMoney } from "../../utils/currency";

const number = new Intl.NumberFormat("id-ID");

export function DashboardSummary({ operational, financial, cancelledCount = null }: {
  operational: OperationalDashboard;
  financial: FinancialDashboard | null;
  cancelledCount?: number | null;
}) {
  const cards = [
    { label: "Total Jamaah", value: number.format(operational.operational_summary.total_jamaah), note: "Semua layanan dan status, kecuali data dihapus", icon: Users, color: "#2563eb", background: "#edf4ff" },
    { label: "Total Batal", value: cancelledCount === null ? "—" : number.format(cancelledCount), note: cancelledCount === null ? "Hitungan backend belum tersedia" : "Jamaah berstatus batal", icon: UserRoundX, color: "#c2410c", background: "#fff0e8" },
    { label: "Bus Aktif", value: number.format(operational.operational_summary.active_buses), note: "Bus berstatus aktif", icon: Bus, color: "#047857", background: "#ecf9f3" },
    { label: "Paket Aktif", value: number.format(operational.operational_summary.active_packages), note: "Paket aktif, termasuk layanan visa", icon: Package, color: "#a32b50", background: "#fceef2" },
    ...(financial ? [
      ...(["IDR", "SAR"] as const).map(currency => ({ label: `Pendapatan Bulanan ${currency}`, value: formatMoney(financial.revenue_this_month[currency].value, currency), note: "Bulan berjalan · pembayaran terverifikasi", icon: TrendingUp, color: "#b45309", background: "#fff6e7" })),
    ] : []),
  ];
  return (
    <section aria-label="Ringkasan Operasional" className={`grid gap-3 sm:grid-cols-2 ${financial ? "xl:grid-cols-6" : "xl:grid-cols-4"}`}>
      {cards.map(({ label, value, note, icon: Icon, color, background }) => (
        <article key={label} data-testid="dashboard-summary-card" className="admin-panel min-w-0 p-4" style={{ "--metric-color": color, "--metric-bg": background } as CSSProperties}>
          <div className="flex min-w-0 items-center gap-3">
            <span className="admin-metric-icon"><Icon size={20} aria-hidden="true" /></span>
            <div className="min-w-0">
              <h2 className="!font-sans text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">{label}</h2>
            </div>
          </div>
          <p className="mt-3 break-words text-xl font-semibold leading-tight tabular-nums text-foreground">{value}</p>
          <p className="mt-4 text-[0.7rem] text-muted-foreground">{note}</p>
        </article>
      ))}
    </section>
  );
}
