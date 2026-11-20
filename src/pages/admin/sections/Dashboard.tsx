import { AlertCircle, RefreshCw } from "lucide-react";
import AdminLayout from "../../../layouts/AdminLayout";
import { useAuthStore } from "../../../stores/authStore";
import type { AccountRole } from "../../../types/auth";
import { FinancialDashboardContent } from "../../../features/admin-dashboard/FinancialDashboard";
import {
  DashboardQuickActions,
  OperationalDashboardContent,
} from "../../../features/admin-dashboard/OperationalDashboard";
import { useDashboard } from "../../../features/admin-dashboard/useDashboard";
import { DashboardSummary } from "../../../features/admin-dashboard/DashboardSummary";
import { DashboardMonitoring } from "../../../features/admin-dashboard/DashboardMonitoring";
import { getDashboardPreview } from "../../../features/admin-dashboard/dashboardPreview";
import { StaffNotesMenu } from "../../../features/team-notes/StaffNotesMenu";

export default function DashboardAdminPage() {
  const role = useAuthStore((state) => state.role);
  const token = useAuthStore((state) => state.accessToken);
  const userId = useAuthStore((state) => state.userId);
  // Existing session/guard owns authentication. Remount local data on identity or role change.
  return (
    <AdminLayout>
      {role && token && (
        <DashboardContent key={`${userId}:${role}:${token}`} role={role} />
      )}
    </AdminLayout>
  );
}

function DashboardContent({ role }: { role: AccountRole }) {
  const { snapshot, loading, error, refresh, refreshVersion } =
    useDashboard(role);
  const data = snapshot?.operational;
  const preview = getDashboardPreview(role);
  return (
    <div
      data-testid="dashboard-root"
      className="space-y-5 pb-4 text-foreground"
    >
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-medium text-muted-foreground">
            {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
          <h1 className="font-bold">
            Pusat Informasi & Analitik
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Pantau jamaah, kesiapan perjalanan, dan aktivitas operasional dalam satu dashboard.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void refresh()}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            aria-hidden="true"
            className={loading ? "motion-safe:animate-spin" : ""}
          />
          {loading ? "Memperbarui…" : "Segarkan Data"}
        </button>
      </header>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="text-xs text-muted-foreground"
      >
        {data ? (
          <span>
            Operasional terakhir berhasil diperbarui:{" "}
            <time data-testid="dashboard-updated" dateTime={data.last_updated}>
              {new Date(data.last_updated).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </span>
        ) : (
          <span>Belum ada pembaruan yang berhasil.</span>
        )}
      </div>
      <section data-testid="dashboard-hero" className="admin-dashboard-hero relative overflow-hidden rounded-xl px-6 py-7 shadow-sm sm:px-8 sm:py-8">
        <div className={`relative max-w-xl ${role === "staff" ? "lg:pr-40" : ""}`}>
          <span className="inline-flex rounded-full bg-[#f2c452] px-3 py-1.5 text-[0.6rem] font-bold tracking-wide text-[#491124]">BIRO TRAVEL HAJI & UMRAH</span>
          <h2 className="mt-4 text-3xl font-bold !text-white sm:text-4xl">Marhaban, {role === "admin" ? "Admin" : "Staff"}</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed !text-white/90">Semoga setiap langkah perjalanan jamaah senantiasa dimudahkan.<br className="hidden sm:block" /> Mari terus memberikan layanan terbaik untuk tamu Allah.</p>
        </div>
        {role === "staff" && <div className="relative mt-5 lg:absolute lg:right-6 lg:top-6 lg:mt-0"><StaffNotesMenu hero /></div>}
      </section>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-card p-4"
        >
          <p className="flex items-start gap-2 text-sm font-semibold">
            <AlertCircle
              className="shrink-0 text-destructive"
              size={19}
              aria-hidden="true"
            />
            {error}
          </p>
          {data && (
            <p className="mt-2 text-sm text-muted-foreground">
              Data terakhir masih ditampilkan; pembaruan terbaru gagal.
            </p>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void refresh()}
            className="mt-3 min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
          >
            Coba Lagi
          </button>
        </div>
      )}
      <div aria-busy={loading} className="space-y-6">
        {loading && !data && (
          <div
            role="status"
            className="rounded-2xl border border-border bg-card p-6"
          >
            <p className="text-sm text-muted-foreground">
              Memuat dashboard operasional…
            </p>
            <div
              aria-hidden="true"
              className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-36 rounded-xl bg-muted motion-safe:animate-pulse"
                />
              ))}
            </div>
          </div>
        )}
        {data && <DashboardSummary operational={data} financial={role === "admin" ? snapshot?.financial ?? null : null} cancelledCount={data.cancelled_count ?? preview?.cancelledCount ?? null} />}
        {data && <DashboardMonitoring data={data.monitoring ?? preview?.monitoring ?? null} />}
        {data && <OperationalDashboardContent data={data} />}
        {!data && <DashboardQuickActions />}
        {role === "admin" && snapshot && (
          <FinancialDashboardContent
            data={snapshot.financial}
            refreshVersion={refreshVersion}
          />
        )}
      </div>
    </div>
  );
}
