import AdminLayout from "../../../../layouts/AdminLayout";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../../../../components/ui/sheet";
import { Button } from "../../../../components/ui/button";
import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  ChevronDown,
  X,
  RefreshCw,
  Users,
  UserCheck,
  UserX,
  Bus,
  QrCode,
  FileDown,
  Eye,
  Phone,
  MessageCircle,
  Clock,
  Plane,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Undo2,
  Sparkles,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface BusInfo {
  id: number;
  bus_number: number;
  capacity: number;
  current_count: number;
  checked_in: number;
  status: "ready" | "boarding" | "departed" | "cancelled";
}

interface JamaahUnchecked {
  id: number;
  name: string;
  seat: number;
  bus_number: number;
  phone: string;
}

interface DepartureSchedule {
  id: number;
  package_name: string;
  package_group: string;
  departure_date: string;
  total_jamaah: number;
  total_buses: number;
  active_buses: number;
  checked_in: number;
  status: "upcoming" | "boarding" | "departed" | "returned" | "cancelled";
  buses: BusInfo[];
  unchecked_jamaah: JamaahUnchecked[];
}

interface ActivityItem {
  id: number;
  time: string;
  message: string;
  type: "info" | "success" | "warning" | "checkin";
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_DEPARTURES: DepartureSchedule[] = [
  {
    id: 1,
    package_name: "Umroh Qatar VIP 2026",
    package_group: "VIP",
    departure_date: "2026-05-08",
    total_jamaah: 90,
    total_buses: 3,
    active_buses: 3,
    checked_in: 70,
    status: "boarding",
    buses: [
      { id: 1, bus_number: 1, capacity: 34, current_count: 34, checked_in: 34, status: "ready" },
      { id: 2, bus_number: 2, capacity: 34, current_count: 34, checked_in: 20, status: "boarding" },
      { id: 3, bus_number: 3, capacity: 22, current_count: 22, checked_in: 16, status: "boarding" },
    ],
    unchecked_jamaah: [
      { id: 101, name: "Ahmad Fauzi", seat: 25, bus_number: 2, phone: "6281234567890" },
      { id: 102, name: "Siti Rahayu", seat: 30, bus_number: 2, phone: "6281234567891" },
      { id: 103, name: "Budi Santoso", seat: 31, bus_number: 2, phone: "6281234567892" },
      { id: 104, name: "Dewi Kartika", seat: 32, bus_number: 2, phone: "6281234567893" },
      { id: 105, name: "Agus Wijaya", seat: 33, bus_number: 2, phone: "6281234567894" },
      { id: 106, name: "Nur Hidayah", seat: 34, bus_number: 2, phone: "6281234567895" },
      { id: 107, name: "Rini Susanti", seat: 1, bus_number: 3, phone: "6281234567896" },
      { id: 108, name: "Hendra Gunawan", seat: 5, bus_number: 3, phone: "6281234567897" },
      { id: 109, name: "Fitri Amalia", seat: 10, bus_number: 3, phone: "6281234567898" },
      { id: 110, name: "Irfan Maulana", seat: 15, bus_number: 3, phone: "6281234567899" },
      { id: 111, name: "Yusuf Hakim", seat: 18, bus_number: 3, phone: "6281234567800" },
      { id: 112, name: "Sri Wahyuni", seat: 20, bus_number: 3, phone: "6281234567801" },
      { id: 113, name: "Rachmat Hidayat", seat: 12, bus_number: 2, phone: "6281234567802" },
      { id: 114, name: "Lestari Putri", seat: 15, bus_number: 2, phone: "6281234567803" },
      { id: 115, name: "Dimas Prasetyo", seat: 18, bus_number: 2, phone: "6281234567804" },
      { id: 116, name: "Anisa Rahma", seat: 20, bus_number: 2, phone: "6281234567805" },
      { id: 117, name: "Bayu Purnomo", seat: 22, bus_number: 2, phone: "6281234567806" },
      { id: 118, name: "Candra Dewi", seat: 28, bus_number: 2, phone: "6281234567807" },
      { id: 119, name: "Dian Permata", seat: 3, bus_number: 3, phone: "6281234567808" },
      { id: 120, name: "Eka Saputra", seat: 7, bus_number: 3, phone: "6281234567809" },
    ],
  },
  {
    id: 2,
    package_name: "Umroh Reguler Mei 2026",
    package_group: "Reguler",
    departure_date: "2026-05-15",
    total_jamaah: 68,
    total_buses: 2,
    active_buses: 2,
    checked_in: 0,
    status: "upcoming",
    buses: [
      { id: 4, bus_number: 1, capacity: 34, current_count: 34, checked_in: 0, status: "boarding" },
      { id: 5, bus_number: 2, capacity: 34, current_count: 34, checked_in: 0, status: "boarding" },
    ],
    unchecked_jamaah: [],
  },
  {
    id: 3,
    package_name: "Umroh Ekonomi April 2026",
    package_group: "Ekonomi",
    departure_date: "2026-04-20",
    total_jamaah: 34,
    total_buses: 1,
    active_buses: 1,
    checked_in: 34,
    status: "departed",
    buses: [
      { id: 6, bus_number: 1, capacity: 34, current_count: 34, checked_in: 34, status: "departed" },
    ],
    unchecked_jamaah: [],
  },
  {
    id: 4,
    package_name: "Umroh Premium Juni 2026",
    package_group: "Premium",
    departure_date: "2026-06-01",
    total_jamaah: 56,
    total_buses: 2,
    active_buses: 2,
    checked_in: 0,
    status: "upcoming",
    buses: [
      { id: 7, bus_number: 1, capacity: 28, current_count: 28, checked_in: 0, status: "boarding" },
      { id: 8, bus_number: 2, capacity: 28, current_count: 28, checked_in: 0, status: "boarding" },
    ],
    unchecked_jamaah: [],
  },
  {
    id: 5,
    package_name: "Umroh Keluarga Maret 2026",
    package_group: "Keluarga",
    departure_date: "2026-03-10",
    total_jamaah: 28,
    total_buses: 1,
    active_buses: 1,
    checked_in: 28,
    status: "returned",
    buses: [
      { id: 9, bus_number: 1, capacity: 28, current_count: 28, checked_in: 28, status: "departed" },
    ],
    unchecked_jamaah: [],
  },
];

const MOCK_ACTIVITIES: ActivityItem[] = [
  { id: 1, time: "09:30", message: "Bus 1 VIP berangkat ke bandara", type: "success" },
  { id: 2, time: "09:15", message: "Bus 1 VIP terisi penuh — 34/34 check-in", type: "success" },
  { id: 3, time: "09:00", message: "Irfan Maulana check-in — Bus 3 Kursi 15", type: "checkin" },
  { id: 4, time: "08:55", message: "Fitri Amalia check-in — Bus 3 Kursi 10", type: "checkin" },
  { id: 5, time: "08:45", message: "20 jamaah belum check-in untuk VIP 2026", type: "warning" },
  { id: 6, time: "08:30", message: "Ahmad Fauzi check-in — Bus 2 Kursi 25", type: "checkin" },
  { id: 7, time: "08:15", message: "Boarding dibuka — Umroh Qatar VIP 2026", type: "info" },
  { id: 8, time: "08:00", message: "Sistem check-in aktif untuk 3 paket hari ini", type: "info" },
];

// ─── Status Config ────────────────────────────────────────────────────────────

const DEPARTURE_STATUS: Record<
  string,
  { label: string; color: string; bg: string; border: string; dot: string; icon: React.ReactNode }
> = {
  upcoming: {
    label: "Akan Datang",
    color: "text-sky-700",
    bg: "bg-sky-50",
    border: "border-sky-200",
    dot: "bg-sky-500",
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  boarding: {
    label: "Boarding",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-500",
    icon: <Sparkles className="w-3.5 h-3.5" />,
  },
  departed: {
    label: "Berangkat",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
    icon: <Plane className="w-3.5 h-3.5" />,
  },
  returned: {
    label: "Kembali",
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    dot: "bg-violet-500",
    icon: <Undo2 className="w-3.5 h-3.5" />,
  },
  cancelled: {
    label: "Dibatalkan",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
    icon: <XCircle className="w-3.5 h-3.5" />,
  },
};

const BUS_STATUS: Record<string, { label: string; cls: string }> = {
  ready: { label: "Siap", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  boarding: { label: "Boarding", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  departed: { label: "Berangkat", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  cancelled: { label: "Batal", cls: "bg-red-50 text-red-600 border-red-200" },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const cfg = DEPARTURE_STATUS[status] ?? {
    label: status,
    color: "text-gray-600",
    bg: "bg-gray-50",
    border: "border-gray-200",
    dot: "bg-gray-400",
    icon: null,
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap border ${cfg.bg} ${cfg.color} ${cfg.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function BusBadge({ status }: { status: string }) {
  const cfg = BUS_STATUS[status] ?? { label: status, cls: "bg-gray-50 text-gray-600 border-gray-200" };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  sub?: string;
  color: string;
}) {
  return (
    <div className={`flex items-center gap-3 px-5 py-4 rounded-2xl border bg-white shadow-sm transition-all hover:shadow-md ${color}`}>
      <div className="shrink-0 opacity-80">{icon}</div>
      <div>
        <div className="text-xl font-bold text-gray-900 leading-none">{value}</div>
        <div className="text-xs text-gray-500 mt-1 font-medium">{label}</div>
        {sub && <div className="text-[10px] text-gray-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function ProgressBar({ current, total, colorClass }: { current: number; total: number; colorClass?: string }) {
  const pct = total > 0 ? Math.min(Math.round((current / total) * 100), 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            colorClass ? colorClass : pct >= 100 ? "bg-emerald-500" : pct >= 50 ? "bg-blue-500" : "bg-amber-500"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-semibold text-gray-700 whitespace-nowrap">{current}/{total}</span>
    </div>
  );
}

// ─── Filter Dropdown ──────────────────────────────────────────────────────────

interface FilterOption {
  value: string;
  label: string;
}

function FilterDropdown({
  label,
  value,
  options,
  onChange,
  icon,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (val: string) => void;
  icon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isActive = value !== "";
  const selectedLabel = options.find((o) => o.value === value)?.label ?? label;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={[
          "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all select-none whitespace-nowrap h-[38px]",
          isActive
            ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
            : "bg-white text-gray-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50",
        ].join(" ")}
      >
        {icon}
        <span className="max-w-[130px] truncate">{isActive ? selectedLabel : label}</span>
        {isActive ? (
          <X
            className="w-3.5 h-3.5 shrink-0 opacity-80 hover:opacity-100 cursor-pointer"
            onClick={(e) => { e.stopPropagation(); onChange(""); setOpen(false); }}
          />
        ) : (
          <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[190px] rounded-xl shadow-xl py-1.5"
            style={{ background: "#fff", border: "1px solid #e2e8f0" }}
          >
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-left transition-colors"
                style={{
                  background: opt.value === value ? "#fff1f2" : "transparent",
                  color: opt.value === value ? "#7a1f1f" : "#374151",
                  fontWeight: opt.value === value ? 600 : 400,
                }}
                onMouseEnter={(e) => { if (opt.value !== value) (e.currentTarget).style.background = "#f8fafc"; }}
                onMouseLeave={(e) => { if (opt.value !== value) (e.currentTarget).style.background = "transparent"; }}
              >
                {opt.value === value && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#7a1f1f] shrink-0" />
                )}
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Activity Timeline ────────────────────────────────────────────────────────

const ACTIVITY_TYPE_ICON: Record<string, { icon: React.ReactNode; cls: string }> = {
  info: { icon: <AlertCircle className="w-3.5 h-3.5" />, cls: "bg-sky-100 text-sky-600 border-sky-200" },
  success: { icon: <CheckCircle2 className="w-3.5 h-3.5" />, cls: "bg-emerald-100 text-emerald-600 border-emerald-200" },
  warning: { icon: <AlertCircle className="w-3.5 h-3.5" />, cls: "bg-amber-100 text-amber-600 border-amber-200" },
  checkin: { icon: <UserCheck className="w-3.5 h-3.5" />, cls: "bg-indigo-100 text-indigo-600 border-indigo-200" },
};

function ActivityPanel({ activities }: { activities: ActivityItem[] }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Aktivitas Real-time</h2>
        </div>
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
        </span>
      </div>
      <div className="divide-y divide-slate-50 max-h-[420px] overflow-y-auto">
        {activities.map((act) => {
          const cfg = ACTIVITY_TYPE_ICON[act.type] ?? ACTIVITY_TYPE_ICON.info;
          return (
            <div
              key={act.id}
              className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50/60 transition-colors"
            >
              <div className={`shrink-0 w-7 h-7 rounded-lg border flex items-center justify-center mt-0.5 ${cfg.cls}`}>
                {cfg.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-800 leading-snug">{act.message}</div>
                <div className="text-[10px] text-gray-400 mt-0.5 font-medium">{act.time}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Detail Drawer ────────────────────────────────────────────────────────────

function DepartureDetailDrawer({
  schedule,
  open,
  onOpenChange,
}: {
  schedule: DepartureSchedule | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  if (!schedule) return null;

  const belumCheckin = schedule.total_jamaah - schedule.checked_in;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[560px] overflow-y-auto p-0">
        {/* Header */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-100 bg-gradient-to-br from-[#7a1f1f] to-[#5a1717]">
          <SheetTitle className="text-white text-lg font-bold">{schedule.package_name}</SheetTitle>
          <SheetDescription className="text-white/60 text-sm">
            {new Date(schedule.departure_date).toLocaleDateString("id-ID", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </SheetDescription>
        </SheetHeader>

        {/* Summary Cards */}
        <div className="px-6 py-5">
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { label: "Total Jamaah", value: schedule.total_jamaah, cls: "bg-slate-50 border-slate-200" },
              { label: "Checked-in", value: schedule.checked_in, cls: "bg-emerald-50 border-emerald-200" },
              { label: "Belum Check-in", value: belumCheckin, cls: "bg-amber-50 border-amber-200" },
            ].map((s) => (
              <div key={s.label} className={`rounded-xl border p-3 text-center ${s.cls}`}>
                <div className="text-lg font-bold text-gray-900">{s.value}</div>
                <div className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Check-in Progress */}
          <div className="mb-6">
            <div className="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>Progress Check-in</span>
              <span className="font-semibold text-gray-700">
                {schedule.total_jamaah > 0 ? Math.round((schedule.checked_in / schedule.total_jamaah) * 100) : 0}%
              </span>
            </div>
            <ProgressBar current={schedule.checked_in} total={schedule.total_jamaah} />
          </div>

          {/* Bus Cards */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Daftar Bus</h3>
            </div>
            <div className="space-y-2.5">
              {schedule.buses.map((bus) => (
                <div key={bus.id} className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-sm transition-shadow">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7a1f1f]/80 to-[#7a1f1f] flex items-center justify-center text-white text-xs font-bold">
                        {bus.bus_number}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-gray-900">Bus {bus.bus_number}</div>
                        <div className="text-[10px] text-gray-400">{bus.current_count}/{bus.capacity} penumpang</div>
                      </div>
                    </div>
                    <BusBadge status={bus.status} />
                  </div>
                  <ProgressBar current={bus.checked_in} total={bus.current_count} />
                  <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                    <span>{bus.checked_in} checked-in</span>
                    <span>{bus.current_count - bus.checked_in} belum</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Unchecked Jamaah */}
          {schedule.unchecked_jamaah.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-1 rounded-full bg-amber-500" />
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Jamaah Belum Check-in</h3>
                </div>
                <span className="text-xs text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  {schedule.unchecked_jamaah.length} orang
                </span>
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                {schedule.unchecked_jamaah.map((j) => (
                  <div key={j.id} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
                        {j.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-gray-900 truncate">{j.name}</div>
                        <div className="text-[10px] text-gray-400">
                          Bus {j.bus_number} · Kursi {j.seat}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      <button
                        onClick={() => window.open(`https://wa.me/${j.phone}?text=${encodeURIComponent(`Assalamu'alaikum ${j.name}, boarding sedang berlangsung. Mohon segera check-in untuk keberangkatan ${schedule.package_name}. Terima kasih.`)}`, "_blank")}
                        className="w-7 h-7 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center transition-colors"
                        title="WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      </button>
                      <button
                        onClick={() => window.open(`tel:${j.phone}`, "_self")}
                        className="w-7 h-7 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 flex items-center justify-center transition-colors"
                        title="Telepon"
                      >
                        <Phone className="w-3.5 h-3.5 text-blue-600" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Status Filter Options ────────────────────────────────────────────────────

const STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status" },
  { value: "upcoming", label: "Akan Datang" },
  { value: "boarding", label: "Boarding" },
  { value: "departed", label: "Berangkat" },
  { value: "returned", label: "Kembali" },
  { value: "cancelled", label: "Dibatalkan" },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminDeparturePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [renderedData, setRenderedData] = useState<DepartureSchedule[]>(MOCK_DEPARTURES);

  // Drawer
  const [selectedSchedule, setSelectedSchedule] = useState<DepartureSchedule | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Apply filters
  const applyFilters = useCallback(
    (status: string, date: string, search: string) => {
      let data = [...MOCK_DEPARTURES];
      if (status) data = data.filter((d) => d.status === status);
      if (date) data = data.filter((d) => d.departure_date === date);
      if (search) {
        const q = search.toLowerCase();
        data = data.filter(
          (d) =>
            d.package_name.toLowerCase().includes(q) ||
            d.package_group.toLowerCase().includes(q)
        );
      }
      setRenderedData(data);
    },
    []
  );

  useEffect(() => {
    applyFilters(filterStatus, filterDate, searchQuery);
  }, [filterStatus, filterDate, searchQuery, applyFilters]);

  const handleRefresh = () => {
    setRefreshing(true);
    setSearchQuery("");
    setFilterStatus("");
    setFilterDate("");
    setTimeout(() => {
      setRenderedData(MOCK_DEPARTURES);
      setRefreshing(false);
    }, 600);
  };

  // KPIs
  const totalJamaah = MOCK_DEPARTURES.reduce((s, d) => s + d.total_jamaah, 0);
  const totalCheckedIn = MOCK_DEPARTURES.reduce((s, d) => s + d.checked_in, 0);
  const totalNotChecked = totalJamaah - totalCheckedIn;
  const totalActiveBuses = MOCK_DEPARTURES.reduce((s, d) => s + d.active_buses, 0);

  // Unique dates for filter
  const dateOptions: FilterOption[] = [
    { value: "", label: "Semua Tanggal" },
    ...Array.from(new Set(MOCK_DEPARTURES.map((d) => d.departure_date))).map((d) => ({
      value: d,
      label: new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
    })),
  ];

  const activeFilterCount = [filterStatus, filterDate].filter(Boolean).length;

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          {/* ── Page Header ── */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Jadwal Keberangkatan</h1>
              <p className="text-sm text-gray-500 mt-1">
                Monitor keberangkatan jamaah, status bus, dan check-in secara real-time.
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                id="departure-scan-qr"
                size="sm"
                className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
              >
                <QrCode className="w-4 h-4" />
                Scan QR Check-in
              </Button>
              <Button
                id="departure-export"
                size="sm"
                variant="outline"
                className="gap-1.5"
              >
                <FileDown className="w-4 h-4" />
                Export
              </Button>
              <button
                id="departure-refresh-btn"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-500 hover:text-[#7a1f1f] transition-colors disabled:opacity-50 border border-slate-200 rounded-lg"
                title="Refresh data"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* ── KPI Cards ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              icon={<Users className="w-6 h-6 text-slate-600" />}
              label="Total Jamaah"
              value={totalJamaah}
              sub={`${MOCK_DEPARTURES.length} paket keberangkatan`}
              color="border-slate-200"
            />
            <StatCard
              icon={<UserCheck className="w-6 h-6 text-emerald-600" />}
              label="Sudah Check-in"
              value={totalCheckedIn}
              sub={`${totalJamaah > 0 ? Math.round((totalCheckedIn / totalJamaah) * 100) : 0}% dari total`}
              color="border-emerald-200"
            />
            <StatCard
              icon={<UserX className="w-6 h-6 text-amber-500" />}
              label="Belum Check-in"
              value={totalNotChecked}
              sub={totalNotChecked > 0 ? "Perlu follow-up" : "Semua sudah check-in"}
              color="border-amber-200"
            />
            <StatCard
              icon={<Bus className="w-6 h-6 text-blue-600" />}
              label="Bus Aktif"
              value={totalActiveBuses}
              sub={`${MOCK_DEPARTURES.reduce((s, d) => s + d.total_buses, 0)} total bus`}
              color="border-blue-200"
            />
          </div>

          {/* ── Main Content: Table + Activity ── */}
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6">
            {/* Left: Filter + Table */}
            <div>
              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
                {/* Search */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="departure-search"
                    className="w-full pl-9 pr-9 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors h-[38px]"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama paket..."
                  />
                  {searchQuery && (
                    <button
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      onClick={() => setSearchQuery("")}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filters */}
                <FilterDropdown
                  label="Status"
                  value={filterStatus}
                  options={STATUS_OPTIONS}
                  onChange={setFilterStatus}
                />
                <FilterDropdown
                  label="Tanggal"
                  value={filterDate}
                  options={dateOptions}
                  onChange={setFilterDate}
                  icon={<Clock className="w-3.5 h-3.5" />}
                />

                {/* Reset + Count */}
                <div className="flex items-center gap-2">
                  {activeFilterCount > 0 && (
                    <button
                      onClick={() => { setFilterStatus(""); setFilterDate(""); setSearchQuery(""); }}
                      className="flex items-center gap-1 text-xs text-[#7a1f1f] font-medium hover:underline"
                    >
                      <X className="w-3 h-3" /> Reset
                    </button>
                  )}
                  <span className="text-xs text-gray-400 whitespace-nowrap px-1">
                    {renderedData.length} ditampilkan
                  </span>
                </div>
              </div>

              {/* Data Table/Cards */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                {/* Table Header */}
                <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1fr_1.5fr_1fr_auto] gap-4 px-5 py-3 border-b border-slate-100 text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                  <span>Paket</span>
                  <span>Keberangkatan</span>
                  <span>Jamaah</span>
                  <span>Bus</span>
                  <span>Check-in</span>
                  <span>Status</span>
                  <span>Aksi</span>
                </div>

                {/* Empty state */}
                {renderedData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                    <Plane className="w-10 h-10 opacity-20 mb-3" />
                    <p className="text-sm font-medium">Tidak ada jadwal ditemukan</p>
                    <p className="text-xs mt-1">Coba ubah filter atau kata kunci pencarian.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {renderedData.map((dep) => (
                      <div
                        key={dep.id}
                        className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1fr_1.5fr_1fr_auto] gap-4 px-5 py-4 hover:bg-slate-50/50 transition-colors items-center"
                      >
                        {/* Package */}
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f] flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
                            {dep.package_group?.charAt(0) ?? "P"}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 text-sm">{dep.package_name}</div>
                            <div className="text-xs text-gray-400">{dep.package_group}</div>
                          </div>
                        </div>

                        {/* Date */}
                        <div className="text-sm text-gray-700 font-medium">
                          {new Date(dep.departure_date).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>

                        {/* Jamaah */}
                        <div className="text-sm font-semibold text-gray-800">
                          {dep.total_jamaah}
                          <span className="text-gray-400 font-normal text-xs ml-1">jamaah</span>
                        </div>

                        {/* Buses */}
                        <div className="flex items-center gap-1.5">
                          <Bus className="w-4 h-4 text-gray-400" />
                          <span className="text-sm font-semibold text-gray-800">
                            {dep.active_buses}/{dep.total_buses}
                          </span>
                        </div>

                        {/* Check-in Progress */}
                        <div>
                          <ProgressBar current={dep.checked_in} total={dep.total_jamaah} />
                        </div>

                        {/* Status */}
                        <StatusBadge status={dep.status} />

                        {/* Actions */}
                        <div className="flex gap-1.5">
                          <Button
                            id={`dep-detail-${dep.id}`}
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
                            title="Lihat Detail"
                            onClick={() => {
                              setSelectedSchedule(dep);
                              setDrawerOpen(true);
                            }}
                          >
                            <Eye className="w-4 h-4 text-emerald-600" />
                          </Button>
                          <Button
                            id={`dep-scan-${dep.id}`}
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 border border-[#7a1f1f]/20 bg-[#7a1f1f]/5 hover:bg-[#7a1f1f]/10 hover:border-[#7a1f1f]/30"
                            title="Scan QR"
                          >
                            <QrCode className="w-4 h-4 text-[#7a1f1f]" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Activity Panel */}
            <div className="hidden xl:block">
              <ActivityPanel activities={MOCK_ACTIVITIES} />
            </div>
          </div>

          {/* Mobile Activity Panel */}
          <div className="xl:hidden mt-6">
            <ActivityPanel activities={MOCK_ACTIVITIES} />
          </div>
        </div>
      </AdminLayout>

      {/* Drawer */}
      <DepartureDetailDrawer
        schedule={selectedSchedule}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </>
  );
}
