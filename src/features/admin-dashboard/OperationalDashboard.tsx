import {
  ArrowUpRight,
  Bus,
  CalendarDays,
  Clock3,
  FileCheck2,
  ListTodo,
  ReceiptText,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import {
  dashboardLinks,
  departureDetail,
  stageLabels,
  type OperationalDashboard,
  type OperationalPackage,
} from "./dashboardData";

const number = new Intl.NumberFormat("id-ID");
const linkStyle =
  "rounded-xl !no-underline outline-none transition-colors hover:border-primary/50 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const panelStyle =
  "admin-panel min-w-0 p-4 sm:p-5";

export function DashboardSection({
  title,
  description,
  children,
  testId,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section data-testid={testId} className={panelStyle}>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      {description && (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      )}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function BusOccupancy({ item }: { item: OperationalPackage }) {
  if (item.seats_capacity === null || item.seats_occupied === null)
    return <p className="text-sm text-muted-foreground">Tanpa bus aktif</p>;
  return (
    <div className="min-w-0 space-y-2">
      <p className="text-sm tabular-nums">
        {number.format(item.seats_occupied)} /{" "}
        {number.format(item.seats_capacity)} kursi
      </p>
      {item.seats_capacity > 0 ? (
        <progress
          className="h-2 w-full [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary"
          aria-label={`Keterisian bus ${item.name}`}
          value={item.seats_occupied}
          max={item.seats_capacity}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Kapasitas belum tersedia
        </p>
      )}
    </div>
  );
}

function PackageStatus({ item }: { item: OperationalPackage }) {
  return (
    <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
      {item.is_active ? "Aktif" : "Tidak aktif"} ·{" "}
      {stageLabels[item.package_stage] || item.package_stage}
    </p>
  );
}

export function OperationalDashboardContent({
  data,
}: {
  data: OperationalDashboard;
}) {
  return (
    <>
      <DashboardQuickActions />
      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <DashboardSection
        title="Keberangkatan Terdekat"
        description="Jadwal dalam 7 hari. Check-in ditampilkan untuk keberangkatan hari ini."
        testId="dashboard-departures"
      >
        {data.upcoming_departures.length === 0 ? (
          <p className="py-5 text-sm text-muted-foreground">
            Belum ada keberangkatan dalam 7 hari.
          </p>
        ) : (
          <div className="grid gap-3">
            {data.upcoming_departures.map((item) => (
              <article
                key={item.package_id}
                className="min-w-0 rounded-xl border border-border p-4"
              >
                <p className="mb-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays size={16} aria-hidden="true" />
                  <time dateTime={item.departure_date}>
                    {new Date(
                      `${item.departure_date}T12:00:00`,
                    ).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </time>
                </p>
                <h3 className="text-base font-semibold [overflow-wrap:anywhere]">
                  {item.name}
                </h3>
                <PackageStatus item={item} />
                <div className="my-4 grid grid-cols-2 gap-3 text-sm">
                  <span>{number.format(item.jamaah_count)} jamaah</span>
                  <span>{number.format(item.active_bus_count)} bus aktif</span>
                </div>
                <BusOccupancy item={item} />
                {item.checked_in !== undefined &&
                  item.not_checked_in !== undefined && (
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <span>
                        {number.format(item.checked_in)} sudah check-in
                      </span>
                      <span>
                        {number.format(item.not_checked_in)} belum check-in
                      </span>
                    </div>
                  )}
                <Link
                  to={departureDetail(item.package_id)}
                  aria-label={`Buka detail ${item.name}`}
                  className={`${linkStyle} mt-4 inline-flex min-h-11 items-center gap-2 px-3 text-sm font-semibold text-primary`}
                >
                  Buka detail
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        )}
      </DashboardSection>
      <DashboardSection
        title="Ringkasan Paket"
        description="Jumlah jamaah, tahap, dan keterisian bus pada paket aktif, sesuai urutan keberangkatan dari server."
      >
        {data.active_packages.length === 0 ? (
          <p className="py-5 text-sm text-muted-foreground">
            Belum ada paket aktif.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {data.active_packages.map((item) => (
              <li
                key={item.package_id}
                className="grid min-w-0 gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
              >
                <div>
                  <h3 className="font-semibold [overflow-wrap:anywhere]">
                    {item.name}
                  </h3>
                  <PackageStatus item={item} />
                  <p className="mt-1 text-sm">
                    {number.format(item.jamaah_count)} jamaah ·{" "}
                    {number.format(item.active_bus_count)} bus aktif
                  </p>
                </div>
                <BusOccupancy item={item} />
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>
      </div>
      <DashboardSection
        title="Aktivitas Operasional Terbaru"
        description="Aktivitas operasional yang disediakan backend."
      >
        {data.operational_activity.length === 0 ? (
          <p className="py-5 text-sm text-muted-foreground">
            Belum ada aktivitas operasional.
          </p>
        ) : (
          <ol className="space-y-4">
            {data.operational_activity.map((item) => (
              <li key={item.id} className="flex min-w-0 gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  <Clock3 size={17} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium [overflow-wrap:anywhere]">
                    {item.message}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <time dateTime={item.created_at}>
                      {new Date(item.created_at).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                    {item.user && ` · ${item.user}`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </DashboardSection>
    </>
  );
}

export function DashboardQuickActions() {
  const actions = [
    { label: "Kelola Jamaah", icon: Users, href: dashboardLinks.customers },
    {
      label: "Verifikasi Pembayaran",
      icon: FileCheck2,
      href: dashboardLinks.verification,
    },
    {
      label: "Jadwal Keberangkatan",
      icon: CalendarDays,
      href: dashboardLinks.departures,
    },
    { label: "Kelola Bus", icon: Bus, href: dashboardLinks.buses },
    { label: "Cek Invoice", icon: ReceiptText, href: dashboardLinks.invoices },
    { label: "Tugas & Laporan Tim", icon: ListTodo, href: "/admin/reports?view=team" },
  ];
  return (
    <section data-testid="dashboard-quick-actions" aria-labelledby="dashboard-actions-title">
      <h2 id="dashboard-actions-title" className="admin-section-heading mb-3">Aksi Cepat</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {actions.map(({ label, icon: Icon, href }) => (
          <Link
            key={label}
            to={href}
            className={`${linkStyle} admin-panel flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 px-3 py-3 text-center text-xs font-semibold text-foreground`}
          >
            <span className="admin-priority-icon"><Icon size={19} aria-hidden="true" /></span>
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
