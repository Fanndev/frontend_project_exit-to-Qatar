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
  FileDown,
  Eye,
  MessageCircle,
  Phone,
  Clock,
  Plus,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  ArrowRightLeft,
  UserCheck,
  Hourglass,
  Banknote,
  FileText,
  ChevronRight,
  Bell,
  CircleDot,
  Send,
} from "lucide-react";
import { formatRupiah } from "../../../../utils/formatRupiah";

// ─── Types ────────────────────────────────────────────────────────────────────

type RefundStatus =
  | "pending_contact"
  | "waiting_decision"
  | "refund_process"
  | "rescheduled"
  | "completed"
  | "cancelled";

type JamaahDecision = "refund" | "reschedule" | "undecided";

interface RefundTimelineItem {
  date: string;
  label: string;
  type: "info" | "contact" | "decision" | "process" | "done";
}

interface RefundCase {
  id: number;
  jamaah_name: string;
  jamaah_phone: string;
  invoice_number: string;
  invoice_status: string;
  package_name: string;
  total_paid: number;
  refund_amount: number;
  status: RefundStatus;
  decision: JamaahDecision;
  reason: string;
  new_package?: string;
  created_at: string;
  timeline: RefundTimelineItem[];
  admin_notes: string;
}

interface ReminderItem {
  id: number;
  message: string;
  count: number;
  type: "warning" | "urgent" | "info";
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

const MOCK_REFUNDS: RefundCase[] = [
  {
    id: 1,
    jamaah_name: "Citra Dewi",
    jamaah_phone: "6281234567890",
    invoice_number: "INV-20260408-C0B8EE",
    invoice_status: "paid",
    package_name: "Umroh Qatar VIP 2026",
    total_paid: 20000000,
    refund_amount: 17000000,
    status: "waiting_decision",
    decision: "undecided",
    reason: "Tidak bisa berangkat karena alasan keluarga",
    created_at: "2026-04-08",
    timeline: [
      { date: "2026-04-08", label: "Pengajuan refund diterima", type: "info" },
      { date: "2026-04-09", label: "Admin menghubungi jamaah via WhatsApp", type: "contact" },
      { date: "2026-04-10", label: "Menunggu keputusan jamaah", type: "info" },
    ],
    admin_notes: "Jamaah meminta waktu 2 hari untuk diskusi keluarga. Follow up tanggal 12.",
  },
  {
    id: 2,
    jamaah_name: "Alex Rahman",
    jamaah_phone: "6281234567891",
    invoice_number: "INV-20260408-236598",
    invoice_status: "paid",
    package_name: "Umroh Qatar VIP 2026",
    total_paid: 20000000,
    refund_amount: 17000000,
    status: "refund_process",
    decision: "refund",
    reason: "Masalah kesehatan, tidak diizinkan dokter",
    created_at: "2026-04-05",
    timeline: [
      { date: "2026-04-05", label: "Pengajuan refund diterima", type: "info" },
      { date: "2026-04-06", label: "Admin menghubungi jamaah", type: "contact" },
      { date: "2026-04-07", label: "Jamaah memilih refund uang", type: "decision" },
      { date: "2026-04-08", label: "Refund diproses oleh finance", type: "process" },
    ],
    admin_notes: "Surat dokter sudah diterima. Potongan admin 15%. Dana dikembalikan via transfer bank.",
  },
  {
    id: 3,
    jamaah_name: "Budi Santoso",
    jamaah_phone: "6281234567892",
    invoice_number: "INV-20260320-F1A2B3",
    invoice_status: "paid",
    package_name: "Umroh Reguler Mei 2026",
    total_paid: 15000000,
    refund_amount: 0,
    status: "rescheduled",
    decision: "reschedule",
    reason: "Jadwal bentrok dengan pekerjaan",
    new_package: "Umroh Premium Juni 2026",
    created_at: "2026-04-01",
    timeline: [
      { date: "2026-04-01", label: "Pengajuan refund diterima", type: "info" },
      { date: "2026-04-02", label: "Admin menghubungi jamaah", type: "contact" },
      { date: "2026-04-03", label: "Jamaah memilih reschedule ke Juni 2026", type: "decision" },
      { date: "2026-04-04", label: "Paket baru dikonfirmasi", type: "done" },
    ],
    admin_notes: "Jamaah dipindahkan ke paket Juni. Selisih harga Rp2.000.000 sudah dibayar.",
  },
  {
    id: 4,
    jamaah_name: "Dewi Kartika",
    jamaah_phone: "6281234567893",
    invoice_number: "INV-20260315-D4E5F6",
    invoice_status: "paid",
    package_name: "Umroh Ekonomi April 2026",
    total_paid: 12000000,
    refund_amount: 10200000,
    status: "completed",
    decision: "refund",
    reason: "Keluarga mendadak tidak bisa ikut",
    created_at: "2026-03-20",
    timeline: [
      { date: "2026-03-20", label: "Pengajuan refund diterima", type: "info" },
      { date: "2026-03-21", label: "Admin menghubungi jamaah", type: "contact" },
      { date: "2026-03-22", label: "Jamaah memilih refund uang", type: "decision" },
      { date: "2026-03-25", label: "Refund diproses finance", type: "process" },
      { date: "2026-03-28", label: "Dana refund sudah ditransfer", type: "done" },
    ],
    admin_notes: "Refund selesai. Bukti transfer sudah dikirim via WA.",
  },
  {
    id: 5,
    jamaah_name: "Eko Prasetyo",
    jamaah_phone: "6281234567894",
    invoice_number: "INV-20260410-G7H8I9",
    invoice_status: "paid",
    package_name: "Umroh Qatar VIP 2026",
    total_paid: 20000000,
    refund_amount: 0,
    status: "pending_contact",
    decision: "undecided",
    reason: "Visa ditolak",
    created_at: "2026-04-10",
    timeline: [
      { date: "2026-04-10", label: "Pengajuan refund diterima", type: "info" },
    ],
    admin_notes: "",
  },
  {
    id: 6,
    jamaah_name: "Fitri Amalia",
    jamaah_phone: "6281234567895",
    invoice_number: "INV-20260412-J0K1L2",
    invoice_status: "paid",
    package_name: "Umroh Premium Juni 2026",
    total_paid: 18000000,
    refund_amount: 0,
    status: "pending_contact",
    decision: "undecided",
    reason: "Alasan pribadi",
    created_at: "2026-04-12",
    timeline: [
      { date: "2026-04-12", label: "Pengajuan refund diterima", type: "info" },
    ],
    admin_notes: "",
  },
  {
    id: 7,
    jamaah_name: "Gunawan Hadi",
    jamaah_phone: "6281234567896",
    invoice_number: "INV-20260225-M3N4O5",
    invoice_status: "cancelled",
    package_name: "Umroh Keluarga Maret 2026",
    total_paid: 14000000,
    refund_amount: 0,
    status: "cancelled",
    decision: "undecided",
    reason: "Jamaah membatalkan pengajuan refund",
    created_at: "2026-03-01",
    timeline: [
      { date: "2026-03-01", label: "Pengajuan refund diterima", type: "info" },
      { date: "2026-03-02", label: "Admin menghubungi jamaah", type: "contact" },
      { date: "2026-03-04", label: "Jamaah membatalkan — tetap berangkat", type: "done" },
    ],
    admin_notes: "Jamaah memutuskan tetap berangkat sesuai jadwal.",
  },
];

const MOCK_REMINDERS: ReminderItem[] = [
  { id: 1, message: "jamaah belum dihubungi", count: 2, type: "urgent" },
  { id: 2, message: "refund belum diproses finance", count: 1, type: "warning" },
  { id: 3, message: "jamaah belum memilih keputusan", count: 1, type: "info" },
  { id: 4, message: "reschedule perlu konfirmasi paket baru", count: 0, type: "info" },
];

const AVAILABLE_PACKAGES = [
  "Umroh Reguler Mei 2026",
  "Umroh Premium Juni 2026",
  "Umroh Qatar VIP Juli 2026",
  "Umroh Ekonomi Agustus 2026",
  "Umroh Keluarga September 2026",
];

// ─── Status Config ────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  RefundStatus,
  { label: string; color: string; bg: string; border: string; dot: string }
> = {
  pending_contact: {
    label: "Pending Contact",
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
  waiting_decision: {
    label: "Waiting Decision",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  refund_process: {
    label: "Refund Process",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  rescheduled: {
    label: "Rescheduled",
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    dot: "bg-violet-500",
  },
  completed: {
    label: "Completed",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  cancelled: {
    label: "Cancelled",
    color: "text-gray-600",
    bg: "bg-gray-50",
    border: "border-gray-200",
    dot: "bg-gray-400",
  },
};

const DECISION_CONFIG: Record<
  JamaahDecision,
  { label: string; color: string; bg: string; border: string; icon: React.ReactNode }
> = {
  refund: {
    label: "Refund",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: <RotateCcw className="w-3 h-3" />,
  },
  reschedule: {
    label: "Reschedule",
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    icon: <ArrowRightLeft className="w-3 h-3" />,
  },
  undecided: {
    label: "Belum Memilih",
    color: "text-gray-500",
    bg: "bg-gray-50",
    border: "border-gray-200",
    icon: <Hourglass className="w-3 h-3" />,
  },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: RefundStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap border ${cfg.bg} ${cfg.color} ${cfg.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function DecisionBadge({ decision }: { decision: JamaahDecision }) {
  const cfg = DECISION_CONFIG[decision];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${cfg.bg} ${cfg.color} ${cfg.border}`}
    >
      {cfg.icon}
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
          <div className="absolute top-[calc(100%+6px)] left-0 z-50 min-w-[190px] rounded-xl shadow-xl py-1.5 bg-white border border-slate-200">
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
                onMouseEnter={(e) => { if (opt.value !== value) e.currentTarget.style.background = "#f8fafc"; }}
                onMouseLeave={(e) => { if (opt.value !== value) e.currentTarget.style.background = "transparent"; }}
              >
                {opt.value === value && <span className="w-1.5 h-1.5 rounded-full bg-[#7a1f1f] shrink-0" />}
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Reminder Panel ───────────────────────────────────────────────────────────

const REMINDER_ICON: Record<string, { cls: string }> = {
  urgent: { cls: "bg-rose-100 text-rose-600 border-rose-200" },
  warning: { cls: "bg-amber-100 text-amber-600 border-amber-200" },
  info: { cls: "bg-sky-100 text-sky-600 border-sky-200" },
};

function ReminderPanel({ reminders }: { reminders: ReminderItem[] }) {
  const active = reminders.filter((r) => r.count > 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Reminder</h2>
        </div>
        <div className="flex items-center gap-1">
          <Bell className="w-4 h-4 text-amber-500" />
          {active.length > 0 && (
            <span className="text-[10px] font-bold bg-rose-100 text-rose-600 px-1.5 py-0.5 rounded-full border border-rose-200">
              {active.length}
            </span>
          )}
        </div>
      </div>
      <div className="divide-y divide-slate-50">
        {reminders.map((rem) => {
          const cfg = REMINDER_ICON[rem.type] ?? REMINDER_ICON.info;
          return (
            <div
              key={rem.id}
              className={`flex items-start gap-3 px-5 py-3.5 transition-colors ${rem.count > 0 ? "hover:bg-slate-50/60" : "opacity-40"}`}
            >
              <div className={`shrink-0 w-7 h-7 rounded-lg border flex items-center justify-center mt-0.5 ${cfg.cls}`}>
                {rem.type === "urgent" ? <AlertCircle className="w-3.5 h-3.5" /> :
                 rem.type === "warning" ? <Clock className="w-3.5 h-3.5" /> :
                 <CircleDot className="w-3.5 h-3.5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-800 leading-snug">
                  {rem.count > 0 ? (
                    <>
                      <span className="font-bold text-gray-900">{rem.count}</span>{" "}
                      {rem.message}
                    </>
                  ) : (
                    <span className="text-gray-400">Tidak ada {rem.message}</span>
                  )}
                </div>
              </div>
              {rem.count > 0 && (
                <ChevronRight className="w-4 h-4 text-gray-300 shrink-0 mt-0.5" />
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Stats */}
      <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-100">
        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Ringkasan Cepat</div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Total Aktif", value: MOCK_REFUNDS.filter((r) => !["completed", "cancelled"].includes(r.status)).length },
            { label: "Selesai Bulan Ini", value: MOCK_REFUNDS.filter((r) => r.status === "completed").length },
          ].map((s) => (
            <div key={s.label} className="text-center bg-white rounded-lg border border-slate-100 p-2">
              <div className="text-base font-bold text-gray-900">{s.value}</div>
              <div className="text-[10px] text-gray-400 font-medium">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Timeline Component ───────────────────────────────────────────────────────

const TIMELINE_TYPE_CFG: Record<string, { cls: string; icon: React.ReactNode }> = {
  info: { cls: "bg-slate-100 text-slate-500 border-slate-200", icon: <FileText className="w-3 h-3" /> },
  contact: { cls: "bg-sky-100 text-sky-600 border-sky-200", icon: <Phone className="w-3 h-3" /> },
  decision: { cls: "bg-amber-100 text-amber-600 border-amber-200", icon: <UserCheck className="w-3 h-3" /> },
  process: { cls: "bg-blue-100 text-blue-600 border-blue-200", icon: <RotateCcw className="w-3 h-3" /> },
  done: { cls: "bg-emerald-100 text-emerald-600 border-emerald-200", icon: <CheckCircle2 className="w-3 h-3" /> },
};

function Timeline({ items }: { items: RefundTimelineItem[] }) {
  return (
    <div className="relative pl-6">
      <div className="absolute left-[11px] top-2 bottom-2 w-px bg-slate-200" />
      {items.map((item, i) => {
        const cfg = TIMELINE_TYPE_CFG[item.type] ?? TIMELINE_TYPE_CFG.info;
        return (
          <div key={i} className="relative pb-4 last:pb-0">
            <div className={`absolute left-[-17px] top-0.5 w-6 h-6 rounded-full border flex items-center justify-center ${cfg.cls}`}>
              {cfg.icon}
            </div>
            <div className="ml-3">
              <div className="text-sm text-gray-800 font-medium leading-snug">{item.label}</div>
              <div className="text-[10px] text-gray-400 mt-0.5">
                {new Date(item.date).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Refund Detail Drawer ─────────────────────────────────────────────────────

function RefundDetailDrawer({
  refundCase,
  open,
  onOpenChange,
}: {
  refundCase: RefundCase | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [localDecision, setLocalDecision] = useState<JamaahDecision>("undecided");
  const [selectedPackage, setSelectedPackage] = useState("");
  const [adminNote, setAdminNote] = useState("");

  useEffect(() => {
    if (refundCase) {
      setLocalDecision(refundCase.decision);
      setSelectedPackage(refundCase.new_package ?? "");
      setAdminNote(refundCase.admin_notes);
    }
  }, [refundCase]);

  if (!refundCase) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-[580px] overflow-y-auto p-0">
        {/* Header */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-slate-100 bg-gradient-to-br from-[#7a1f1f] to-[#5a1717]">
          <SheetTitle className="text-white text-lg font-bold">Detail Refund</SheetTitle>
          <SheetDescription className="text-white/60 text-sm">
            {refundCase.invoice_number} · {refundCase.jamaah_name}
          </SheetDescription>
        </SheetHeader>

        <div className="px-6 py-5 space-y-6">
          {/* Status Header */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div>
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Status</div>
              <div className="mt-1"><StatusBadge status={refundCase.status} /></div>
            </div>
            <div>
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Keputusan</div>
              <div className="mt-1"><DecisionBadge decision={refundCase.decision} /></div>
            </div>
          </div>

          {/* Jamaah Information */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Informasi Jamaah</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Nama", value: refundCase.jamaah_name },
                { label: "No. HP", value: refundCase.jamaah_phone.replace("62", "+62 ") },
                { label: "Paket Awal", value: refundCase.package_name },
                { label: "Total Dibayar", value: formatRupiah(refundCase.total_paid) },
                { label: "Invoice", value: refundCase.invoice_number, mono: true },
                { label: "Status Invoice", value: refundCase.invoice_status.toUpperCase() },
              ].map((item, i) => (
                <div key={i} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{item.label}</div>
                  <div className={`text-sm font-semibold text-gray-800 mt-0.5 ${(item as any).mono ? "font-mono text-xs" : ""}`}>
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
            {/* Reason */}
            <div className="mt-3 bg-amber-50 border border-amber-100 rounded-xl p-3">
              <div className="text-[10px] text-amber-600 font-semibold uppercase tracking-wider">Alasan Pembatalan</div>
              <div className="text-sm text-amber-800 mt-1">{refundCase.reason}</div>
            </div>
          </div>

          {/* Refund Decision Section */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-4 w-1 rounded-full bg-amber-500" />
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Keputusan Jamaah</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setLocalDecision("refund")}
                className={`rounded-xl border-2 p-4 text-left transition-all ${
                  localDecision === "refund"
                    ? "border-blue-400 bg-blue-50 shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <RotateCcw className={`w-4 h-4 ${localDecision === "refund" ? "text-blue-600" : "text-gray-400"}`} />
                  <span className={`text-sm font-bold ${localDecision === "refund" ? "text-blue-700" : "text-gray-700"}`}>
                    Refund Uang
                  </span>
                </div>
                <p className="text-[10px] text-gray-400">Kembalikan dana ke jamaah sesuai kebijakan</p>
                {localDecision === "refund" && refundCase.refund_amount > 0 && (
                  <div className="mt-2 text-xs font-bold text-blue-600">
                    Est. {formatRupiah(refundCase.refund_amount)}
                  </div>
                )}
              </button>
              <button
                onClick={() => setLocalDecision("reschedule")}
                className={`rounded-xl border-2 p-4 text-left transition-all ${
                  localDecision === "reschedule"
                    ? "border-violet-400 bg-violet-50 shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <ArrowRightLeft className={`w-4 h-4 ${localDecision === "reschedule" ? "text-violet-600" : "text-gray-400"}`} />
                  <span className={`text-sm font-bold ${localDecision === "reschedule" ? "text-violet-700" : "text-gray-700"}`}>
                    Reschedule
                  </span>
                </div>
                <p className="text-[10px] text-gray-400">Pindahkan ke paket keberangkatan lain</p>
              </button>
            </div>

            {/* Reschedule package selector */}
            {localDecision === "reschedule" && (
              <div className="mt-3 bg-violet-50/50 border border-violet-100 rounded-xl p-4 animate-in slide-in-from-top-2 duration-200">
                <label className="text-xs font-semibold text-violet-700 block mb-2">Pilih Paket Baru</label>
                <select
                  value={selectedPackage}
                  onChange={(e) => setSelectedPackage(e.target.value)}
                  className="w-full border border-violet-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-200 transition-colors"
                >
                  <option value="">— Pilih paket —</option>
                  {AVAILABLE_PACKAGES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-4 w-1 rounded-full bg-emerald-500" />
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Riwayat Proses</h3>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <Timeline items={refundCase.timeline} />
            </div>
          </div>

          {/* Admin Notes */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-4 w-1 rounded-full bg-slate-400" />
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Catatan Internal</h3>
            </div>
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Tulis catatan internal untuk staf..."
              rows={3}
              className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 resize-none transition-colors"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t border-slate-100">
            <Button
              onClick={() => {
                window.open(
                  `https://wa.me/${refundCase.jamaah_phone}?text=${encodeURIComponent(
                    `Assalamu'alaikum ${refundCase.jamaah_name}, kami dari Exit to Qatar ingin menghubungi Anda terkait pengajuan pembatalan untuk paket ${refundCase.package_name}. Apakah berkenan untuk berdiskusi? Terima kasih.`
                  )}`,
                  "_blank"
                );
              }}
              variant="outline"
              className="gap-1.5 flex-1"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              WhatsApp
            </Button>
            <Button className="gap-1.5 flex-1 bg-[#7a1f1f] hover:bg-[#651818] text-white">
              <Send className="w-4 h-4" />
              Simpan Perubahan
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Filter Options ───────────────────────────────────────────────────────────

const STATUS_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Status" },
  { value: "pending_contact", label: "Pending Contact" },
  { value: "waiting_decision", label: "Waiting Decision" },
  { value: "refund_process", label: "Refund Process" },
  { value: "rescheduled", label: "Rescheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const DECISION_OPTIONS: FilterOption[] = [
  { value: "", label: "Semua Keputusan" },
  { value: "refund", label: "Refund" },
  { value: "reschedule", label: "Reschedule" },
  { value: "undecided", label: "Belum Memilih" },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminRefundPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDecision, setFilterDecision] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [renderedData, setRenderedData] = useState<RefundCase[]>(MOCK_REFUNDS);

  // Drawer
  const [selectedCase, setSelectedCase] = useState<RefundCase | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filters
  const applyFilters = useCallback(
    (status: string, decision: string, search: string) => {
      let data = [...MOCK_REFUNDS];
      if (status) data = data.filter((d) => d.status === status);
      if (decision) data = data.filter((d) => d.decision === decision);
      if (search) {
        const q = search.toLowerCase();
        data = data.filter(
          (d) =>
            d.jamaah_name.toLowerCase().includes(q) ||
            d.invoice_number.toLowerCase().includes(q) ||
            d.jamaah_phone.includes(q)
        );
      }
      setRenderedData(data);
    },
    []
  );

  useEffect(() => {
    applyFilters(filterStatus, filterDecision, searchQuery);
  }, [filterStatus, filterDecision, searchQuery, applyFilters]);

  const handleRefresh = () => {
    setRefreshing(true);
    setSearchQuery("");
    setFilterStatus("");
    setFilterDecision("");
    setTimeout(() => {
      setRenderedData(MOCK_REFUNDS);
      setRefreshing(false);
    }, 600);
  };

  // KPIs
  const totalCases = MOCK_REFUNDS.length;
  const waitingContact = MOCK_REFUNDS.filter((r) => r.status === "pending_contact" || r.status === "waiting_decision").length;
  const refundProcess = MOCK_REFUNDS.filter((r) => r.status === "refund_process").length;
  const rescheduled = MOCK_REFUNDS.filter((r) => r.status === "rescheduled").length;

  const activeFilterCount = [filterStatus, filterDecision].filter(Boolean).length;

  return (
    <>
      <AdminLayout>
        <div className="container mx-auto py-10">
          {/* ── Page Header ── */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Refund Management</h1>
              <p className="text-sm text-gray-500 mt-1">
                Kelola jamaah batal berangkat, proses refund manual, atau pindah paket.
              </p>
            </div>
            <div className="flex gap-2 shrink-0 flex-wrap">
              <Button
                id="refund-create-btn"
                size="sm"
                className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
              >
                <Plus className="w-4 h-4" />
                Create Manual Refund
              </Button>
              <Button
                id="refund-export-btn"
                size="sm"
                variant="outline"
                className="gap-1.5"
              >
                <FileDown className="w-4 h-4" />
                Export
              </Button>
              <button
                id="refund-refresh-btn"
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
              icon={<FileText className="w-6 h-6 text-slate-600" />}
              label="Total Pengajuan"
              value={totalCases}
              sub={`${MOCK_REFUNDS.filter((r) => !["completed", "cancelled"].includes(r.status)).length} masih aktif`}
              color="border-slate-200"
            />
            <StatCard
              icon={<Hourglass className="w-6 h-6 text-amber-500" />}
              label="Menunggu Konfirmasi"
              value={waitingContact}
              sub="Perlu ditindaklanjuti"
              color="border-amber-200"
            />
            <StatCard
              icon={<Banknote className="w-6 h-6 text-blue-600" />}
              label="Refund Diproses"
              value={refundProcess}
              sub="Sedang di-handle finance"
              color="border-blue-200"
            />
            <StatCard
              icon={<ArrowRightLeft className="w-6 h-6 text-violet-600" />}
              label="Reschedule Paket"
              value={rescheduled}
              sub="Dipindahkan ke paket lain"
              color="border-violet-200"
            />
          </div>

          {/* ── Main Content: Table + Reminders ── */}
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
            {/* Left: Filters + Table */}
            <div>
              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="refund-search"
                    className="w-full pl-9 pr-9 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 transition-colors h-[38px]"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, invoice, nomor HP..."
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
                <FilterDropdown label="Status" value={filterStatus} options={STATUS_OPTIONS} onChange={setFilterStatus} />
                <FilterDropdown label="Keputusan" value={filterDecision} options={DECISION_OPTIONS} onChange={setFilterDecision} />
                <div className="flex items-center gap-2">
                  {activeFilterCount > 0 && (
                    <button
                      onClick={() => { setFilterStatus(""); setFilterDecision(""); setSearchQuery(""); }}
                      className="flex items-center gap-1 text-xs text-[#7a1f1f] font-medium hover:underline"
                    >
                      <X className="w-3 h-3" /> Reset
                    </button>
                  )}
                  <span className="text-xs text-gray-400 whitespace-nowrap px-1">{renderedData.length} ditampilkan</span>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                {/* Table Header */}
                <div className="hidden md:grid grid-cols-[1.8fr_1fr_1.2fr_1fr_1fr_0.9fr_0.8fr_auto] gap-3 px-5 py-3 border-b border-slate-100 text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                  <span>Jamaah</span>
                  <span>Invoice</span>
                  <span>Paket Awal</span>
                  <span>Total Dibayar</span>
                  <span>Status</span>
                  <span>Keputusan</span>
                  <span>Tanggal</span>
                  <span>Aksi</span>
                </div>

                {/* Empty */}
                {renderedData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                    <RotateCcw className="w-10 h-10 opacity-20 mb-3" />
                    <p className="text-sm font-medium">Tidak ada data refund</p>
                    <p className="text-xs mt-1">Coba ubah filter atau kata kunci.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {renderedData.map((r) => (
                      <div
                        key={r.id}
                        className="grid grid-cols-1 md:grid-cols-[1.8fr_1fr_1.2fr_1fr_1fr_0.9fr_0.8fr_auto] gap-3 px-5 py-4 hover:bg-slate-50/50 transition-colors items-center"
                      >
                        {/* Jamaah */}
                        <div className="flex items-center gap-2.5">
                          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7a1f1f]/70 to-[#7a1f1f] flex items-center justify-center text-white text-xs font-bold uppercase shrink-0">
                            {r.jamaah_name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-gray-900 text-sm truncate">{r.jamaah_name}</div>
                            <div className="text-[10px] text-gray-400">{r.jamaah_phone.replace("62", "+62 ")}</div>
                          </div>
                        </div>

                        {/* Invoice */}
                        <div className="font-mono text-xs text-gray-600 truncate">{r.invoice_number}</div>

                        {/* Package */}
                        <div className="text-sm text-gray-700 truncate">{r.package_name}</div>

                        {/* Amount */}
                        <div className="text-sm font-semibold text-gray-900">{formatRupiah(r.total_paid)}</div>

                        {/* Status */}
                        <StatusBadge status={r.status} />

                        {/* Decision */}
                        <DecisionBadge decision={r.decision} />

                        {/* Date */}
                        <span className="text-sm text-gray-600">
                          {new Date(r.created_at).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>

                        {/* Actions */}
                        <div className="flex gap-1.5 shrink-0">
                          <Button
                            id={`refund-detail-${r.id}`}
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300"
                            title="Lihat Detail"
                            onClick={() => { setSelectedCase(r); setDrawerOpen(true); }}
                          >
                            <Eye className="w-4 h-4 text-emerald-600" />
                          </Button>
                          <Button
                            id={`refund-wa-${r.id}`}
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 hover:border-emerald-300"
                            title="WhatsApp"
                            onClick={() => {
                              window.open(
                                `https://wa.me/${r.jamaah_phone}?text=${encodeURIComponent(
                                  `Assalamu'alaikum ${r.jamaah_name}, kami ingin menghubungi terkait pengajuan pembatalan Anda untuk paket ${r.package_name}. Terima kasih.`
                                )}`,
                                "_blank"
                              );
                            }}
                          >
                            <MessageCircle className="w-4 h-4 text-emerald-600" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Reminder Panel */}
            <div className="hidden xl:block">
              <ReminderPanel reminders={MOCK_REMINDERS} />
            </div>
          </div>

          {/* Mobile Reminders */}
          <div className="xl:hidden mt-6">
            <ReminderPanel reminders={MOCK_REMINDERS} />
          </div>
        </div>
      </AdminLayout>

      {/* Drawer */}
      <RefundDetailDrawer
        refundCase={selectedCase}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
      />
    </>
  );
}
