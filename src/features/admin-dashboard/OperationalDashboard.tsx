import {
  ArrowUpRight,
  Bus,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  Package,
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
  "min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6";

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
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      )}
      <div className="mt-5">{children}</div>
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
  const priority = [
    {
      label: "Jamaah menunggu approval",
      value: data.priority.pending_approval,
      icon: ClipboardCheck,
      href: dashboardLinks.approval,
      note: "Tinjau antrean pendaftaran",
    },
    {
      label: "Bukti pembayaran menunggu verifikasi",
      value: data.priority.pending_payment_verification,
      icon: FileCheck2,
      href: dashboardLinks.verification,
      note: "Bukti yang perlu diperiksa",
    },
    {
      label: "Keberangkatan dalam 7 hari",
      value: data.priority.departures_next_7_days,
      icon: CalendarDays,
      href: dashboardLinks.departures,
      note: "Hari ini sampai 6 hari ke depan",
    },
    {
      label: "Jamaah check-in hari ini",
      value: data.priority.checked_in_today,
      icon: CheckCircle2,
      href: dashboardLinks.departures,
      note: "Berdasarkan waktu check-in",
    },
  ];
  const summary = [
    {
      label: "Total Jamaah",
      value: data.operational_summary.total_jamaah,
      note: "Tidak termasuk data dihapus",
      icon: Users,
    },
    {
      label: "Paket Aktif",
      value: data.operational_summary.active_packages,
      note: "Tidak termasuk arsip",
      icon: Package,
    },
    {
      label: "Bus Aktif",
      value: data.operational_summary.active_buses,
      note: "Bus berstatus aktif",
      icon: Bus,
    },
  ];
  return (
    <>
      <section aria-labelledby="dashboard-priority-title">
        <h2
          id="dashboard-priority-title"
          className="mb-3 text-lg font-semibold"
        >
          Pekerjaan Prioritas
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {priority.map(({ label, value, icon: Icon, href, note }) => (
            <Link
              key={label}
              data-testid="dashboard-priority"
              to={href}
              className={`${linkStyle} block min-w-0 border border-border bg-card p-5 text-foreground shadow-sm`}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-xl bg-accent p-2.5 text-primary">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <ArrowUpRight
                  size={18}
                  className="text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
              <p className="text-3xl font-semibold tabular-nums text-foreground">
                {number.format(value)}
              </p>
              <h3 className="mt-2 text-base font-semibold leading-snug">
                {label}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{note}</p>
            </Link>
          ))}
        </div>
      </section>
      <DashboardSection title="Ringkasan Operasional">
        <dl className="grid gap-5 sm:grid-cols-3">
          {summary.map(({ label, value, note, icon: Icon }) => (
            <div key={label} className="flex min-w-0 gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                <Icon size={21} aria-hidden="true" />
              </span>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  {label}
                </dt>
                <dd className="text-2xl font-semibold tabular-nums">
                  {number.format(value)}
                </dd>
                <p className="text-sm text-muted-foreground">{note}</p>
              </div>
            </div>
          ))}
        </dl>
      </DashboardSection>
      <DashboardQuickActions />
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
          <div className="grid gap-4 lg:grid-cols-2">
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
  ];
  return (
    <DashboardSection title="Aksi Cepat" testId="dashboard-quick-actions">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {actions.map(({ label, icon: Icon, href }) => (
          <Link
            key={label}
            to={href}
            className={`${linkStyle} flex min-h-14 min-w-0 items-center gap-3 border border-border px-4 py-3 text-sm font-semibold`}
          >
            <Icon
              className="shrink-0 text-primary"
              size={20}
              aria-hidden="true"
            />
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </DashboardSection>
  );
}
