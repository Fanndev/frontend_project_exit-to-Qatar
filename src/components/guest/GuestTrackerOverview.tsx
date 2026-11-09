import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stamp,
  Ticket,
  Timer,
  Upload,
  User,
} from "lucide-react";
import {
  trackerCountdown,
  trackerStageProgress,
  visaValidityCountdown,
  type TrackerCountdown,
  type TrackerTiming,
  type TrackerTone,
} from "../../utils/guestTracker";

const TONES: Record<
  TrackerTone,
  {
    card: string;
    badge: string;
    label: string;
    text: string;
    subtext: string;
    iconBg: string;
    iconColor: string;
    numberColor: string;
    progressBg: string;
    progressFill: string;
  }
> = {
  safe: {
    card: "border-slate-200/90 bg-white text-slate-900 shadow-xs",
    badge: "bg-amber-50 text-amber-900 border border-amber-200/80 font-bold",
    label: "Masa Tinggal Aman",
    text: "text-slate-900",
    subtext: "text-slate-600",
    iconBg: "bg-brand-primary/10 border border-brand-primary/20",
    iconColor: "text-brand-primary",
    numberColor: "text-brand-primary",
    progressBg: "bg-slate-100",
    progressFill: "bg-gradient-to-r from-emerald-500 to-teal-600",
  },
  warning: {
    card: "border-amber-300/90 bg-amber-50/40 text-amber-950 shadow-xs",
    badge: "bg-amber-500 text-white font-bold shadow-2xs",
    label: "Perlu Persiapan Exit",
    text: "text-amber-950",
    subtext: "text-amber-900/90",
    iconBg: "bg-amber-100 border border-amber-300",
    iconColor: "text-amber-900",
    numberColor: "text-amber-900",
    progressBg: "bg-amber-100",
    progressFill: "bg-gradient-to-r from-amber-500 to-orange-500",
  },
  urgent: {
    card: "border-orange-300/90 bg-orange-50/40 text-orange-950 shadow-xs",
    badge: "bg-orange-600 text-white font-bold shadow-2xs",
    label: "Waspada Mendekati Batas",
    text: "text-orange-950",
    subtext: "text-orange-900/90",
    iconBg: "bg-orange-100 border border-orange-300",
    iconColor: "text-orange-900",
    numberColor: "text-orange-800",
    progressBg: "bg-orange-100",
    progressFill: "bg-gradient-to-r from-orange-500 to-rose-500",
  },
  critical: {
    card: "border-rose-300/90 bg-rose-50/40 text-rose-950 shadow-xs",
    badge: "bg-rose-600 text-white font-bold shadow-2xs",
    label: "Peringatan Kritis - Segera Exit!",
    text: "text-rose-950",
    subtext: "text-rose-900",
    iconBg: "bg-rose-100 border border-rose-300",
    iconColor: "text-rose-900",
    numberColor: "text-rose-700",
    progressBg: "bg-rose-100",
    progressFill: "bg-gradient-to-r from-rose-500 to-red-600",
  },
  today: {
    card: "border-[#730031] bg-gradient-to-br from-[#BD0050] to-[#730031] text-white shadow-md",
    badge: "bg-white text-rose-700 font-bold shadow-2xs",
    label: "Batas Terakhir Hari Ini!",
    text: "text-white",
    subtext: "text-rose-100",
    iconBg: "bg-white/20 border border-white/30",
    iconColor: "text-white",
    numberColor: "text-rose-700",
    progressBg: "bg-white/20",
    progressFill: "bg-amber-300",
  },
  expired: {
    card: "border-[#4D0021] bg-gradient-to-br from-[#730031] to-[#380018] text-white shadow-md",
    badge: "bg-rose-600 text-white font-bold shadow-2xs",
    label: "Visa Kedaluwarsa (Overstay)",
    text: "text-white",
    subtext: "text-rose-100",
    iconBg: "bg-white/20 border border-white/30",
    iconColor: "text-white",
    numberColor: "text-rose-700",
    progressBg: "bg-white/20",
    progressFill: "bg-rose-400",
  },
  neutral: {
    card: "border-slate-200/90 bg-white text-slate-900 shadow-xs",
    badge: "bg-slate-100 text-slate-700 border border-slate-200 font-bold",
    label: "Informasi Perjalanan",
    text: "text-slate-900",
    subtext: "text-slate-600",
    iconBg: "bg-slate-100 border border-slate-200",
    iconColor: "text-slate-600",
    numberColor: "text-brand-primary",
    progressBg: "bg-slate-100",
    progressFill: "bg-gradient-to-r from-[#BD0050] to-[#730031]",
  },
};

function formatDate(value: string, zone: string) {
  const onlyDate = /^\d{4}-\d{2}-\d{2}$/.test(value);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: onlyDate ? "UTC" : zone,
    ...(onlyDate ? {} : { hour: "2-digit", minute: "2-digit" }),
  }).format(new Date(onlyDate ? value + "T00:00:00Z" : value));
}

export function GuestTrackerCountdownCard({
  countdown,
  visa,
}: {
  countdown: TrackerCountdown;
  visa?: TrackerCountdown | null;
}) {
  const colors = TONES[countdown.tone];
  const isPeriod = countdown.kind === "stay" || countdown.kind === "visa";
  const isExpired = countdown.tone === "expired";
  const isToday = countdown.tone === "today";
  const remaining = countdown.remaining;

  const showUrgentNotice = [
    "warning",
    "urgent",
    "critical",
    "today",
    "expired",
  ].includes(countdown.tone);

  return (
    <section
      aria-labelledby="tracker-countdown-title"
      className={`rounded-2xl border p-6 sm:p-7 relative overflow-hidden transition-all duration-300 ${colors.card}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 sm:gap-6">
        {/* Left: Icon & Text Information */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div
            className={`w-12 h-12 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${colors.iconBg} ${colors.iconColor}`}
          >
            {isExpired ? (
              <ShieldAlert size={24} />
            ) : isToday || countdown.tone === "critical" ? (
              <AlertTriangle size={24} />
            ) : countdown.kind === "departure" ? (
              <Calendar size={24} />
            ) : (
              <Timer size={24} />
            )}
          </div>

          <div className="space-y-1.5 flex-1 min-w-0">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${colors.badge}`}
            >
              {countdown.warningLabel || colors.label}
            </span>

            <h3
              id="tracker-countdown-title"
              className={`font-serif text-xl sm:text-2xl font-bold tracking-tight leading-snug ${colors.text}`}
            >
              {countdown.title}
            </h3>

            <p
              role="status"
              className={`text-xs sm:text-sm leading-relaxed max-w-xl font-normal ${colors.subtext}`}
            >
              {countdown.description}
            </p>

            {countdown.endsAt && (
              <div className="pt-2 flex items-center gap-2 text-xs text-slate-500">
                <span className="font-normal opacity-75">
                  {countdown.kind === "departure"
                    ? "Jadwal Keberangkatan Resmi:"
                    : countdown.kind === "stay"
                      ? "Batas masa tinggal paket:"
                      : "Batas Kedaluwarsa Visa:"}
                </span>
                <strong className="font-semibold text-slate-800">
                  {formatDate(countdown.endsAt, countdown.zone)}
                </strong>
              </div>
            )}
          </div>
        </div>

        {/* Right: Big Counter Badge */}
        {remaining !== null && (
          <div className="shrink-0 self-start sm:self-center">
            {isExpired ? (
              <div className="bg-rose-600 text-white px-5 sm:px-6 py-3.5 sm:py-4 rounded-2xl shadow-sm text-center min-w-[130px] sm:min-w-[140px]">
                <span className="text-2xl font-serif font-black block">
                  KEDALUWARSA
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider block mt-0.5">
                  Batas terlewati
                </span>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl px-5 sm:px-6 py-3.5 sm:py-4 shadow-2xs text-center min-w-[130px] sm:min-w-[140px]">
                <strong
                  className={`text-3xl sm:text-4xl font-serif font-black tracking-tight block leading-none mb-1 ${colors.numberColor}`}
                >
                  {remaining}
                </strong>
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-slate-500 block">
                  {countdown.kind === "departure"
                    ? remaining === 0
                      ? "Hari Ini"
                      : "Hari Lagi"
                    : remaining === 0
                      ? "Batas Hari Ini"
                      : "Hari Tersisa"}
                </span>
                {countdown.total && (
                  <span className="text-[10px] font-medium text-slate-400 block mt-0.5">
                    dari {countdown.total} hari
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Progress Bar for Period (Stay or Visa Validity) */}
      {isPeriod &&
        countdown.total !== null &&
        remaining !== null &&
        !isExpired && (
          <div className="mt-6 pt-5 border-t border-current/10 space-y-2">
            <div className="flex justify-between text-xs font-bold opacity-80">
              <span>Sisa Masa Izin Tinggal</span>
              <span>{Math.round(countdown.percent)}% Tersisa</span>
            </div>
            <div
              role="progressbar"
              aria-label="Sisa masa berlaku"
              aria-valuenow={Math.round(countdown.percent)}
              aria-valuemin={0}
              aria-valuemax={100}
              className={`h-2.5 overflow-hidden rounded-full ${colors.progressBg}`}
            >
              <div
                className={`h-full rounded-full transition-all duration-700 ${colors.progressFill}`}
                style={{
                  width: `${Math.max(0, Math.min(100, countdown.percent))}%`,
                }}
              />
            </div>
          </div>
        )}

      {/* Action / Help Banner if nearing expiry */}
      {countdown.kind === "stay" && visa?.endsAt && (
        <div className="mt-4 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-700">
          <strong>
            Batas visa tercatat: {formatDate(visa.endsAt, visa.zone)}.
          </strong>{" "}
          Tanggal visa resmi terpisah dari masa tinggal paket.
          {visa.remaining !== null && visa.remaining <= 30 && (
            <p className="mt-1">{visa.description}</p>
          )}
        </div>
      )}
      {showUrgentNotice && isPeriod && (
        <div className="mt-5 pt-4 border-t border-current/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-medium opacity-90">
            Memerlukan bantuan perpanjangan visa, tiket exit, atau kendala
            imigrasi?
          </span>
          <a
            href="/kontak"
            target="_blank"
            rel="noopener noreferrer"
            className="!min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white text-slate-900 hover:text-brand-primary rounded-xl text-xs font-bold shadow-xs transition-all border border-slate-200 self-start sm:self-auto cursor-pointer"
          >
            <MessageCircle size={14} className="text-emerald-600" />
            <span>Chat Helpdesk Imigrasi</span>
          </a>
        </div>
      )}
    </section>
  );
}

export function GuestTrackerProgress({ data }: { data: TrackerTiming }) {
  const { steps, current, stepStates, title, source } = trackerStageProgress(data);
  const isAllCompleted = source === "information"
    ? stepStates.every((state) => state === "completed")
    : current >= steps.length - 1;

  return (
    <section
      aria-labelledby="tracker-progress-title"
      className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs"
    >
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-5 mb-8">
        <div>
          <span className="text-[10px] font-bold text-brand-primary uppercase tracking-widest bg-brand-primary/10 border border-brand-primary/20 px-2.5 py-0.5 rounded-md inline-block mb-1.5">
            {source === "information" ? "INFORMASI KEBERANGKATAN" : "PROGRES PERJALANAN"}
          </span>
          <h4
            id="tracker-progress-title"
            className="font-serif text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
          >
            {title}
          </h4>
        </div>
        <div className="sm:text-right shrink-0">
          {isAllCompleted ? (
            <span
              aria-label={`Tahap ${current + 1} dari ${steps.length}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800 whitespace-nowrap shadow-2xs"
            >
              <CheckCircle2 size={14} className="text-emerald-600" />
              <span>Perjalanan Telah Selesai</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/90 px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shadow-2xs">
              {current < 0
                ? "Status tahap belum tersedia"
                : `Tahap ${current + 1} dari ${steps.length} · ${steps[current]?.label}`}
            </span>
          )}
        </div>
      </div>

      {/* Horizontal Steps on Desktop, Vertical on Mobile */}
      <div className="relative">
        <ol className="grid grid-cols-1 md:grid-cols-5 gap-6 md:gap-3 items-stretch">
          {steps.map((step, index) => {
            const isCompleted = stepStates[index] === "completed" || (source !== "information" && isAllCompleted && index === steps.length - 1);
            const isActive = stepStates[index] === "active";

            return (
              <li
                aria-current={isActive ? "step" : undefined}
                key={step.key}
                className="relative flex md:flex-col items-start md:items-center gap-3.5 md:gap-0 text-left md:text-center h-full"
              >
                {/* Connecting Line (Desktop) - tepat di tengah bulatan (top-[18px]) */}
                {index < steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute left-1/2 top-[18px] w-full h-0.5 -z-0"
                  >
                    <div
                      className={`h-full transition-all duration-500 ${
                        isCompleted ? "bg-[#730031]" : "bg-slate-200"
                      }`}
                    />
                  </div>
                )}

                {/* Connecting Line (Mobile) */}
                {index < steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="md:hidden absolute left-[17px] top-9 bottom-0 w-0.5 -z-0"
                  >
                    <div
                      className={`w-full h-full ${
                        isCompleted ? "bg-[#730031]" : "bg-slate-200"
                      }`}
                    />
                  </div>
                )}

                {/* Step Circle Marker */}
                <div
                  className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all shrink-0 md:mb-3 ${
                    isCompleted
                      ? "bg-gradient-to-br from-[#BD0050] to-[#730031] text-white shadow-xs ring-4 ring-[#730031]/10"
                      : isActive
                        ? "bg-gradient-to-br from-amber-400 to-[#D4AF37] text-slate-950 font-black ring-4 ring-amber-100 shadow-xs"
                        : "bg-slate-50 border-2 border-slate-200 text-slate-400"
                  }`}
                >
                  {isCompleted ? (
                    <Check size={16} strokeWidth={2.5} />
                  ) : (
                    index + 1
                  )}
                </div>

                {/* Step Info Wrapper dengan tinggi slot seragam agar semua badge sejajar */}
                <div className="flex-1 min-w-0 md:w-full flex flex-col items-start md:items-center justify-between">
                  {/* Slot 1: Judul Step (Tinggi seragam 36px) */}
                  <h5
                    className={`text-xs sm:text-[13px] font-bold transition-colors md:min-h-[36px] flex items-center md:justify-center leading-snug px-0.5 ${
                      isActive
                        ? "text-brand-primary font-black"
                        : isCompleted
                          ? "text-slate-900"
                          : "text-slate-400"
                    }`}
                  >
                    {step.label}
                  </h5>

                  {/* Slot 2: Deskripsi Step (Tinggi seragam 44px) */}
                  <p className="mt-1 text-[11px] text-slate-500 font-normal leading-relaxed md:min-h-[44px] sm:md:min-h-[48px] flex items-start md:justify-center max-w-[200px] md:mx-auto px-0.5">
                    {step.description}
                  </p>

                  {/* Slot 3: Badge Status Step (Selalu sejajar sempurna di baris bawah tanpa wrap) */}
                  <div className="mt-2.5 pt-0.5 w-full flex md:justify-center">
                    <span
                      className={`inline-flex items-center justify-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                        isActive
                          ? "text-amber-800 bg-amber-50 border border-amber-200 ring-2 ring-amber-200/50"
                          : isCompleted
                            ? "text-emerald-700 bg-emerald-50 border border-emerald-200"
                            : "text-slate-400 bg-slate-100"
                      }`}
                    >
                      {isCompleted
                        ? "Selesai"
                        : isActive
                          ? "Sedang Berjalan"
                          : "Akan Datang"}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {source === "information" && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          <div className="flex items-start gap-2">
            <Calendar size={15} className="mt-0.5 shrink-0 text-brand-primary" />
            <div>
              <p>Tahap operasional paket: <strong>{data.package_stage_display || data.package_stage || "Belum tersedia"}</strong></p>
              <p className="mt-1 text-slate-500">Verifikasi Hayya dicatat petugas pada detail jamaah. Titik kumpul dan itinerary mengikuti informasi keberangkatan paket.</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default function GuestTrackerOverview({
  data,
  passport,
  onRefresh,
  onBack,
  onEdit,
  onPhotos,
}: {
  data: TrackerTiming & {
    id: number;
    full_name: string;
    package_name?: string | null;
    status_display?: string;
    can_edit_data?: boolean;
  };
  passport: string;
  onRefresh: () => void;
  onBack: () => void;
  onEdit: () => void;
  onPhotos: () => void;
}) {
  const [now, setNow] = useState(() => {
    const server = Date.parse(data.server_time ?? "");
    return Number.isFinite(server) ? server : Date.now();
  });

  useEffect(() => {
    const server = Date.parse(data.server_time ?? "");
    const base = Number.isFinite(server) ? server : Date.now();
    const receivedAt = performance.now();
    const update = () => setNow(base + performance.now() - receivedAt);
    const timer = window.setInterval(update, 30_000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [data.server_time]);

  const countdown = trackerCountdown(data, now);
  const visa = visaValidityCountdown(data, now);

  const initials =
    data.full_name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "JM";

  const isFullPackage = (data.type ?? data.service_type) === "full_package";
  const registrationLabel = data.status_display || ({
    pending_approval: "Menunggu Persetujuan",
    registered: "Disetujui",
    active: "Aktif",
    departed: "Sudah Berangkat",
    returned: "Sudah Pulang",
    cancelled: "Batal Keberangkatan",
    rejected: "Ditolak",
  } as Record<string, string>)[data.status ?? ""] || "Status belum tersedia";
  const registrationTone = data.status === "pending_approval"
    ? "border-amber-200 bg-amber-50 text-amber-900"
    : ["registered", "active", "departed", "returned"].includes(data.status ?? "")
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : "border-slate-200 bg-slate-50 text-slate-700";
  const paymentStatus = ({
    pending: { label: "Belum dibayar", tone: "border-amber-200 bg-amber-50 text-amber-900" },
    dp_paid: { label: "DP terbayar", tone: "border-amber-200 bg-amber-50 text-amber-900" },
    fully_paid: { label: "Lunas", tone: "border-emerald-200 bg-emerald-50 text-emerald-800" },
    cancelled: { label: "Dibatalkan", tone: "border-slate-200 bg-slate-50 text-slate-700" },
    refunded: { label: "Dikembalikan", tone: "border-slate-200 bg-slate-50 text-slate-700" },
  } as Record<string, { label: string; tone: string }>)[data.invoice_status ?? ""];

  return (
    <div className="space-y-6">
      {/* ── 1. COUNTDOWN BANNER (90 HARI PAS SELESAI / COUNTDOWN BERJALAN) ── */}
      <GuestTrackerCountdownCard countdown={countdown} visa={visa} />

      {/* ── 2. DETAIL JAMAAH PROFILE HEADER ── */}
      <section
        aria-labelledby="tracker-identity-title"
        className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-xs space-y-4"
      >
        <div className="flex flex-col gap-5 min-w-0">
          {/* Left: Avatar & Identity Details */}
          <div className="flex items-start gap-4 min-w-0 flex-1">
            {/* Avatar Initials Badge */}
            <div
              aria-hidden="true"
              className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#BD0050] to-[#730031] text-amber-300 font-serif font-black text-xl flex items-center justify-center shadow-xs border border-white/20 shrink-0 mt-0.5"
            >
              {initials}
            </div>

            <div className="space-y-1 min-w-0 flex-1">
              <span className="text-[10px] font-bold text-brand-primary uppercase tracking-widest bg-brand-primary/10 border border-brand-primary/20 px-2.5 py-0.5 rounded-md inline-block">
                DETAIL IDENTITAS JAMAAH
              </span>
              <h2
                id="tracker-identity-title"
                className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight break-words"
              >
                {data.full_name || "Nama Jamaah"}
              </h2>

              {/* Identity Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {passport && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80">
                    <Stamp size={13} className="text-slate-400" />
                    <span>{passport}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80">
                  <Ticket size={13} className="text-slate-400" />
                  <span>
                    {data.package_name ||
                      (isFullPackage ? "Full Package" : "Visa Only")}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Status Badge & Horizontal Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-bold shadow-2xs ${registrationTone}`}>
                Pendaftaran: {registrationLabel}
              </span>
              {paymentStatus && <span className={`inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-bold shadow-2xs ${paymentStatus.tone}`}>
                Pembayaran: {paymentStatus.label}
              </span>}
            </div>

            {/* Horizontal Button Group */}
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <button
                type="button"
                onClick={onRefresh}
                className="!min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-brand-primary hover:border-brand-primary shadow-2xs transition-all cursor-pointer whitespace-nowrap"
              >
                <RefreshCw size={13} />
                <span>Refresh</span>
              </button>
              {data.can_edit_data && (
                <>
                  <button
                    type="button"
                    onClick={onEdit}
                    className="!min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 px-3.5 py-2 text-xs font-semibold text-amber-800 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                  >
                    <User size={13} />
                    <span>Ubah Data</span>
                  </button>
                  <button
                    type="button"
                    onClick={onPhotos}
                    className="!min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Upload size={13} />
                    <span>Perbarui Foto</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onBack}
                className="!min-h-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:border-brand-primary bg-white hover:bg-brand-primary/5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-brand-primary shadow-2xs transition-all cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft size={13} />
                <span>Kembali</span>
              </button>
            </div>
          </div>
        </div>

        {!data.can_edit_data && (
          <div className="flex items-center gap-2 text-xs text-slate-500 font-normal bg-slate-50/70 border border-slate-200/60 rounded-xl px-3.5 py-2.5 mt-3">
            <AlertCircle size={14} className="text-slate-400 shrink-0" />
            <span>
              Akses ubah data ditutup. Silakan hubungi admin operasional untuk
              bantuan pembaruan data.
            </span>
          </div>
        )}
      </section>

      {/* ── 3. TAHAPAN & PROGRES KEBERANGKATAN PAKET ── */}
      <GuestTrackerProgress data={data} />
    </div>
  );
}
