import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Plane,
  ClipboardList,
  CreditCard,
  FileText,
  Bus,
  Ticket,
  Stamp,
  AlertTriangle,
  CalendarCheck,
  Loader2,
  ShieldCheck,
  Calendar,
  MessageCircle,
} from "lucide-react";
import { publicApi } from "../../services/axios";
import { toast } from "react-toastify";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ChecklistData {
  id: number;
  full_name: string;
  package_name: string | null;
  departure_date: string | null;
  service_type: "full_package" | "visa_only";
  variant_type?: string | null;
  bus_number?: number | null;
  seat_number?: number | null;
  checklist_ktp: boolean;
  checklist_passport: boolean;
  checklist_payment: boolean;
  is_paid_online?: boolean;
  checklist_bus_seat: boolean | null;
  checklist_flight_ticket: boolean | null;
  checklist_visa: boolean | null;
  flight_departure_at?: string | null;
  checklist_void_ticket?: boolean | null;
  checklist_hotel_booking?: boolean | null;
  days_to_departure: number | null;
  is_h7_window: boolean;
  all_checklist_complete: boolean;
  departure_confirmation: "pending" | "confirmed" | "unable";
  departure_confirmed_at: string | null;
}

interface DepartureChecklistPanelProps {
  data: ChecklistData;
  onChecklistUpdated: (updatedData: Partial<ChecklistData>) => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const formatDate = (dateStr: string): string => {
  try {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

// ─── ChecklistItem Sub-Component ─────────────────────────────────────────────

const ChecklistItem: React.FC<{
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  checked: boolean;
  isNA: boolean;
  isAutoFilled?: boolean;
  badgeLabel?: string;
  isLoading?: boolean;
  onChange: (val: boolean) => void;
}> = ({ id, label, description, icon, checked, isNA, isAutoFilled = false, badgeLabel, isLoading = false, onChange }) => {
  if (isNA) return null;

  return (
    <div
      className={`flex items-start sm:items-center gap-3.5 p-4 rounded-2xl border transition-all duration-200 ${
        checked
          ? "bg-emerald-50/60 border-emerald-200/80 shadow-2xs"
          : "bg-white border-slate-200/90 hover:border-brand-primary/40 shadow-2xs"
      }`}
    >
      {/* Icon */}
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
          checked ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
        }`}
      >
        {icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pr-2">
        <p className={`text-sm font-bold flex flex-wrap items-center gap-1.5 ${checked ? "text-emerald-950" : "text-slate-800"}`}>
          <span>{label}</span>
          {isAutoFilled ? (
            <span className="text-[10px] font-black bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase tracking-wider">
              Otomatis
            </span>
          ) : badgeLabel && checked ? (
            <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full uppercase tracking-wider">
              {badgeLabel}
            </span>
          ) : null}
        </p>
        <p className={`text-xs mt-0.5 leading-relaxed ${checked ? "text-emerald-800/80" : "text-slate-500 font-light"}`}>
          {description}
        </p>
      </div>

      {/* Toggle Button */}
      <div className="shrink-0">
        {isLoading ? (
          <div className="w-8 h-8 flex items-center justify-center">
            <Loader2 size={18} className="animate-spin text-brand-primary" />
          </div>
        ) : isAutoFilled ? (
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
            <CheckCircle2 size={18} />
          </div>
        ) : (
          <button
            id={id}
            type="button"
            onClick={() => onChange(!checked)}
            className={`!min-h-0 !p-0 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 focus:outline-none cursor-pointer ${
              checked
                ? "!bg-emerald-600 !border-emerald-600 text-white shadow-xs shadow-emerald-600/30"
                : "!bg-white !border-2 !border-slate-300 hover:!border-brand-primary text-slate-300 hover:text-slate-500"
            }`}
            aria-label={checked ? "Batalkan centang" : "Centang"}
          >
            {checked ? (
              <CheckCircle2 size={18} className="stroke-[2.5]" />
            ) : (
              <Circle size={14} className="stroke-[2] opacity-40" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const DepartureChecklistPanel: React.FC<DepartureChecklistPanelProps> = ({ data, onChecklistUpdated }) => {
  const [loadingField, setLoadingField] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [flightTime, setFlightTime] = useState(
    data.flight_departure_at ? data.flight_departure_at.slice(0, 16) : ""
  );

  const isPlaneBus = data.variant_type === "plane_bus";
  const isFullPackage = data.service_type === "full_package" && !isPlaneBus;
  const isVisaOnly = data.service_type === "visa_only" && !isPlaneBus;

  // Tombol Konfirmasi aktif hanya jika: H-7 window terbuka DAN semua checklist sudah ✓
  const canConfirm =
    data.is_h7_window &&
    data.all_checklist_complete &&
    data.departure_confirmation === "pending";

  const handleChecklistChange = async (field: string, value: boolean) => {
    setLoadingField(field);
    try {
      const res = await publicApi.patch(`/v1/guest/departure-checklist/${data.id}/`, {
        [field]: value,
      });
      if (res.data?.status) {
        onChecklistUpdated(res.data.data);
        toast.success(value ? "Item berhasil dicentang ✓" : "Centang dibatalkan.");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Gagal memperbarui checklist.");
    } finally {
      setLoadingField(null);
    }
  };

  const handleFlightTimeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFlightTime(val);
    if (!val) return;
    setLoadingField("flight_departure_at");
    try {
      const res = await publicApi.patch(`/v1/guest/departure-checklist/${data.id}/`, {
        flight_departure_at: val,
      });
      if (res.data?.status) {
        onChecklistUpdated(res.data.data);
        toast.success("Waktu penerbangan berhasil disimpan.");
      }
    } catch (err: any) {
      toast.error("Gagal menyimpan waktu penerbangan.");
    } finally {
      setLoadingField(null);
    }
  };

  const handleFinalConfirm = async () => {
    if (!canConfirm) return;
    setIsConfirming(true);
    try {
      const res = await publicApi.patch(`/v1/guest/departure-checklist/${data.id}/`, {
        departure_confirmation: "confirmed",
      });
      if (res.data?.status) {
        onChecklistUpdated(res.data.data);
        toast.success("🎉 Konfirmasi keberangkatan berhasil! Kami siapkan segalanya untuk Anda.");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Gagal mengkonfirmasi keberangkatan.");
    } finally {
      setIsConfirming(false);
    }
  };

  // ── Render: Sudah Konfirmasi ───────────────────────────────────────────────
  if (data.departure_confirmation === "confirmed") {
    return (
      <div className="mt-6 rounded-3xl border border-emerald-200/80 bg-white overflow-hidden shadow-sm">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#047857] px-6 py-4.5 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-bold text-sm tracking-wide uppercase font-serif">
                Kesiapan Keberangkatan
              </h3>
              <p className="text-emerald-100 text-xs font-light">
                Konfirmasi Keberangkatan Telah Selesai
              </p>
            </div>
          </div>
          <span className="bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-white/30 hidden sm:inline-block">
            Terverifikasi
          </span>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-50 border-2 border-emerald-200 rounded-full flex items-center justify-center mx-auto shadow-inner text-emerald-600">
            <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
          </div>
          <div className="space-y-1">
            <h4 className="font-serif text-2xl font-bold text-slate-900">
              Siap Berangkat!
            </h4>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed font-light">
              Anda telah mengonfirmasi kesiapan seluruh berkas dan dokumen perjalanan Exit by MisyKat.
            </p>
            {data.departure_confirmed_at && (
              <div className="pt-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-600 font-medium">
                  <Calendar size={13} className="text-slate-400" />
                  Dikonfirmasi: {new Date(data.departure_confirmed_at).toLocaleString("id-ID", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            )}
          </div>

          <div className="bg-[#F0FDF4] border border-emerald-200/90 rounded-2xl p-4 text-xs text-emerald-950 leading-relaxed font-medium max-w-lg mx-auto flex items-center justify-center gap-2">
            <MessageCircle size={16} className="text-emerald-600 shrink-0" />
            <span>Pastikan Anda telah bergabung di WhatsApp Group paket untuk koordinasi berkumpul dan keberangkatan.</span>
          </div>
        </div>
      </div>
    );
  }

  // ── Render: Panel Utama Checklist ──────────────────────────────────────────
  return (
    <div className="mt-6 rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#BD0050] to-[#730031] px-6 py-5 flex items-center justify-between text-white">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h3 className="text-white font-bold text-sm tracking-wide uppercase font-serif">
              Checklist Kesiapan Keberangkatan
            </h3>
            <p className="text-white/80 text-xs font-light truncate">
              {data.package_name || "Paket Perjalanan"}
              {data.departure_date && 
               !(data.package_name && data.package_name.includes(new Date(data.departure_date).getFullYear().toString())) && (
                <> — {formatDate(data.departure_date)}</>
              )}
            </p>
          </div>
        </div>
        {data.days_to_departure !== null && (
          <div
            className={`shrink-0 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider whitespace-nowrap shadow-xs ${
              data.is_h7_window
                ? "bg-amber-400 text-slate-950 animate-pulse"
                : "bg-white/20 text-white"
            }`}
          >
            {data.days_to_departure === 0
              ? "HARI H!"
              : data.days_to_departure < 0
              ? "Sudah Berlalu"
              : `H-${data.days_to_departure}`}
          </div>
        )}
      </div>

      {/* Banner Status Kondisional */}
      {data.is_h7_window && !data.all_checklist_complete && (
        <div className="mx-6 mt-5 flex items-start gap-3 p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-900 font-medium leading-relaxed">
            <span className="font-bold">
              Keberangkatan {data.days_to_departure === 0 ? "hari ini" : `dalam ${data.days_to_departure} hari`}!
            </span>{" "}
            Segera lengkapi semua checklist persiapan di bawah agar tombol konfirmasi siap berangkat dapat diaktifkan.
          </p>
        </div>
      )}
      {!data.is_h7_window && data.all_checklist_complete && (
        <div className="mx-6 mt-5 flex items-start gap-3 p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-900 font-medium leading-relaxed">
            <span className="font-bold">Persiapan Anda sudah lengkap! 🎉</span>{" "}
            Tombol Konfirmasi Keberangkatan akan otomatis aktif saat jadwal memasuki H-7.
          </p>
        </div>
      )}
      {!data.is_h7_window && !data.all_checklist_complete && (
        <div className="mx-6 mt-5 flex items-start gap-3 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
          <CalendarCheck className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            Lengkapi persiapan Anda secara bertahap. Konfirmasi kesiapan final akan dibuka pada jendela H-7 keberangkatan.
          </p>
        </div>
      )}

      {/* Checklist Items */}
      <div className="p-6 space-y-3">
        {/* 1. Passpor */}
        <ChecklistItem
          id="checklist-passport"
          label="1. Dokumen Paspor Asli"
          description="Paspor fisik masih berlaku min. 6 bulan dari tanggal keberangkatan."
          icon={<Stamp size={18} />}
          checked={data.checklist_passport}
          isNA={false}
          isLoading={loadingField === "checklist_passport"}
          onChange={(val) => handleChecklistChange("checklist_passport", val)}
        />

        {/* 2. Visa Hayya To Qatar (jika bukan visa_only) */}
        {!isVisaOnly && (
          <ChecklistItem
            id="checklist-visa"
            label="2. Visa Hayya To Qatar"
            description="Dokumen visa Hayya Qatar telah diverifikasi dan siap digunakan."
            icon={<ShieldCheck size={18} />}
            checked={data.checklist_visa ?? false}
            isNA={false}
            isLoading={loadingField === "checklist_visa"}
            onChange={(val) => handleChecklistChange("checklist_visa", val)}
          />
        )}

        {/* 3. Pembayaran */}
        <ChecklistItem
          id="checklist-payment"
          label={isVisaOnly ? "2. Pembayaran" : "3. Pembayaran"}
          description={
            data.is_paid_online
              ? "Invoice tagihan pendaftaran telah lunas otomatis (fully paid)."
              : data.checklist_payment
              ? "Siap melakukan pembayaran Cash di Tempat saat keberangkatan."
              : "Belum lunas online. Centang jika Anda memilih pembayaran Cash di Tempat."
          }
          icon={<CreditCard size={18} />}
          checked={data.checklist_payment}
          isNA={false}
          isAutoFilled={data.is_paid_online ?? false}
          badgeLabel="Cash di Tempat"
          isLoading={loadingField === "checklist_payment"}
          onChange={(val) => handleChecklistChange("checklist_payment", val)}
        />

        {/* 4. Tiket Keberangkatan (Hanya opsi berangkat dengan pesawat) */}
        {isPlaneBus && (
          <div className="flex flex-col gap-2 p-4 rounded-2xl border bg-white border-slate-200/90 shadow-2xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-slate-100 text-slate-500">
                <Calendar size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-800">4. Tiket Keberangkatan ke Qatar</p>
                <p className="text-xs text-slate-500 mt-0.5 font-light">Input tanggal &amp; jam keberangkatan pesawat Anda.</p>
              </div>
            </div>
            <div className="mt-2 pl-13">
              <input
                type="datetime-local"
                value={flightTime}
                onChange={handleFlightTimeChange}
                disabled={loadingField === "flight_departure_at"}
                className="w-full p-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
              />
              {loadingField === "flight_departure_at" && (
                <span className="text-[10px] text-slate-400 mt-1 flex items-center gap-1 font-medium">
                  <Loader2 size={10} className="animate-spin text-brand-primary" /> Menyimpan jadwal...
                </span>
              )}
            </div>
          </div>
        )}

        {/* Render checklist item biasa jika ini visa_only */}
        {isVisaOnly && (
          <ChecklistItem
            id="checklist-flight-ticket"
            label="3. Tiket PP Perjalanan"
            description="Pastikan tiket pesawat/transportasi PP sudah diterima dan sesuai jadwal."
            icon={<Ticket size={18} />}
            checked={data.checklist_flight_ticket ?? false}
            isNA={false}
            isLoading={loadingField === "checklist_flight_ticket"}
            onChange={(val) => handleChecklistChange("checklist_flight_ticket", val)}
          />
        )}

        {/* 5. Item Tambahan opsional khusus variant plane_bus */}
        {isPlaneBus && (
          <>
            <ChecklistItem
              id="checklist-void-ticket"
              label="5. Tiket Void Keluar Qatar"
              description="Konfirmasi kesiapan tiket keluar Qatar (tiket dummy/void)."
              icon={<Ticket size={18} />}
              checked={data.checklist_void_ticket ?? false}
              isNA={false}
              isLoading={loadingField === "checklist_void_ticket"}
              onChange={(val) => handleChecklistChange("checklist_void_ticket", val)}
            />
            <ChecklistItem
              id="checklist-hotel-booking"
              label="6. Bokingan Hotel"
              description="Bokingan hotel siap (mohon minta/tanyakan detail ke Admin)."
              icon={<FileText size={18} />}
              checked={data.checklist_hotel_booking ?? false}
              isNA={false}
              isLoading={loadingField === "checklist_hotel_booking"}
              onChange={(val) => handleChecklistChange("checklist_hotel_booking", val)}
            />
          </>
        )}

        {/* Konfirmasi Bus & Kursi (Hanya jika Full Package) */}
        {isFullPackage && (
          <ChecklistItem
            id="checklist-bus-seat"
            label="4. Konfirmasi Siap Berangkat"
            description={`Bus ${data.bus_number ?? "-"}, Kursi ${data.seat_number ?? "-"}.`}
            icon={<Bus size={18} />}
            checked={data.checklist_bus_seat ?? false}
            isNA={false}
            isLoading={loadingField === "checklist_bus_seat"}
            onChange={(val) => handleChecklistChange("checklist_bus_seat", val)}
          />
        )}

        {/* Progress Bar */}
        <div className="pt-3">
          {(() => {
            const items = isPlaneBus
              ? [
                  data.checklist_passport,
                  data.checklist_visa,
                  data.checklist_payment,
                  !!data.flight_departure_at,
                  data.checklist_void_ticket,
                  data.checklist_hotel_booking,
                ]
              : isFullPackage
              ? [data.checklist_passport, data.checklist_visa, data.checklist_payment, data.checklist_bus_seat]
              : [data.checklist_passport, data.checklist_payment, data.checklist_flight_ticket];
            const total = items.length;
            const done = items.filter(Boolean).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            return (
              <div className="bg-slate-50/70 border border-slate-200/60 rounded-2xl p-4">
                <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-2">
                  <span>Progres Persiapan Berkas</span>
                  <span className={pct === 100 ? "text-emerald-700" : "text-brand-primary"}>
                    {done} dari {total} item ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      pct === 100 
                        ? "bg-gradient-to-r from-emerald-500 to-teal-500" 
                        : "bg-gradient-to-r from-[#BD0050] to-[#730031]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })()}
        </div>

        {/* Tombol Konfirmasi Final */}
        <div className="pt-2">
          <button
            id="btn-confirm-departure"
            type="button"
            onClick={handleFinalConfirm}
            disabled={!canConfirm || isConfirming}
            className={`!min-h-0 w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-black text-sm transition-all duration-300 ${
              canConfirm && !isConfirming
                ? "!bg-gradient-to-r from-[#BD0050] to-[#730031] !text-white shadow-md shadow-[#730031]/20 hover:brightness-105 active:scale-[0.99] cursor-pointer"
                : "!bg-slate-100 !text-slate-400 cursor-not-allowed !border-0"
            }`}
          >
            {isConfirming ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Memproses Konfirmasi...
              </>
            ) : (
              <>
                <Plane size={16} />
                {canConfirm
                  ? "Konfirmasi Siap Berangkat"
                  : data.is_h7_window
                  ? "Lengkapi Semua Checklist Dulu"
                  : "Tersedia pada H-7 Keberangkatan"}
              </>
            )}
          </button>
          {!data.is_h7_window && (
            <p className="text-center text-[11px] text-slate-400 mt-2 font-medium">
              Tombol konfirmasi aktif saat waktu keberangkatan ≤ 7 hari lagi
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DepartureChecklistPanel;
