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
  return (
    <div
      data-testid="dashboard-root"
      className="mr-auto max-w-7xl space-y-6 pb-8 text-foreground [&_p]:mb-0 [&_ul]:m-0 [&_ul]:p-0 [&_ol]:m-0 [&_ol]:p-0 [&_li]:m-0 [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:font-sans [&_h3]:text-base [&_h3]:text-foreground"
    >
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <p className="mb-1 text-sm text-muted-foreground">
            Pusat Informasi & Analitik
          </p>
          <h1 className="text-2xl font-bold sm:text-3xl">
            Dashboard Operasional
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Prioritaskan pekerjaan hari ini dan pantau kesiapan keberangkatan
            jamaah.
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
        className="text-sm text-muted-foreground"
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
