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
} from "lucide-react";
import { guestApi } from "../../services/axios";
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
  payment_verified?: boolean;
  cash_ready?: boolean;
  payment_readiness?: string;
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
      className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all duration-200 ${
        checked
          ? "bg-emerald-50 border-emerald-200"
          : "bg-white border-slate-200 hover:border-[#8A1538]/30"
      }`}
    >
      {/* Icon */}
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
          checked ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"
        }`}
      >
        {icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-bold ${checked ? "text-emerald-800" : "text-gray-800"}`}>
          {label}
          {isAutoFilled ? (
            <span className="ml-2 text-[10px] font-bold bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
              otomatis
            </span>
          ) : badgeLabel && checked ? (
            <span className="ml-2 text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
              {badgeLabel}
            </span>
          ) : null}
        </p>
        <p className="text-[11px] text-gray-500 mt-0.5">{description}</p>
      </div>

      {/* Toggle */}
      <div className="shrink-0 mt-0.5">
        {isLoading ? (
          <Loader2 size={20} className="animate-spin text-[#8A1538]" />
        ) : isAutoFilled ? (
          <CheckCircle2 size={22} className="text-blue-500" />
        ) : (
          <button
            id={id}
            onClick={() => onChange(!checked)}
            className="focus:outline-none transition-transform active:scale-90"
            aria-label={checked ? "Batalkan centang" : "Centang"}
          >
            {checked ? (
              <CheckCircle2 size={22} className="text-emerald-500" />
            ) : (
              <Circle size={22} className="text-slate-300" />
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
      const res = await guestApi.patch(`/v1/guest/departure-checklist/${data.id}/`, {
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
      const res = await guestApi.patch(`/v1/guest/departure-checklist/${data.id}/`, {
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
      const res = await guestApi.patch(`/v1/guest/departure-checklist/${data.id}/`, {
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
      <div className="mt-6 rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50 overflow-hidden shadow-sm">
        <div className="bg-gradient-to-r from-emerald-500 to-green-500 px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-white font-black text-sm tracking-wide uppercase">Kesiapan Keberangkatan</h3>
            <p className="text-emerald-100 text-xs font-medium">Konfirmasi Sudah Dilakukan</p>
          </div>
        </div>
        <div className="p-5 text-center space-y-3">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9 text-emerald-500" />
          </div>
          <div>
            <p className="text-lg font-black text-emerald-800">✅ Siap Berangkat!</p>
            <p className="text-sm text-emerald-600 mt-1">Anda telah mengkonfirmasi kesiapan keberangkatan.</p>
            {data.departure_confirmed_at && (
              <p className="text-xs text-emerald-500 mt-2 font-medium">
                Dikonfirmasi pada:{" "}
                {new Date(data.departure_confirmed_at).toLocaleString("id-ID", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>
          <p className="text-xs text-emerald-600 bg-emerald-100 rounded-xl p-3 font-medium">
            Pastikan Anda sudah bergabung di group WhatsApp paket untuk info lebih lanjut.
          </p>
        </div>
      </div>
    );
  }

  // ── Render: Panel Utama ────────────────────────────────────────────────────
  return (
    <div className="mt-6 rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#8A1538] to-[#6d1030] px-5 py-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
          <ClipboardList className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-black text-sm tracking-wide uppercase">Checklist Kesiapan Keberangkatan</h3>
          <p className="text-white/70 text-xs font-medium truncate">
            {data.package_name || "Paket Perjalanan"}
            {data.departure_date && 
             !(data.package_name && data.package_name.includes(new Date(data.departure_date).getFullYear().toString())) && (
              <> — {formatDate(data.departure_date)}</>
            )}
          </p>
        </div>
        {data.days_to_departure !== null && (
          <div
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-black whitespace-nowrap ${
              data.is_h7_window
                ? "bg-amber-400 text-amber-900 animate-pulse"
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
        <div className="mx-4 mt-4 flex items-start gap-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 font-medium">
            <span className="font-black">
              Keberangkatan {data.days_to_departure === 0 ? "hari ini" : `dalam ${data.days_to_departure} hari`}!
            </span>{" "}
            Segera lengkapi semua item persiapan di bawah agar Anda bisa melakukan konfirmasi keberangkatan.
          </p>
        </div>
      )}
      {!data.is_h7_window && data.all_checklist_complete && (
        <div className="mx-4 mt-4 flex items-start gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium">
            <span className="font-black">Persiapan Anda sudah lengkap! 🎉</span>{" "}
            Tombol Konfirmasi Keberangkatan akan aktif saat memasuki H-7.
          </p>
        </div>
      )}
      {!data.is_h7_window && !data.all_checklist_complete && (
        <div className="mx-4 mt-4 flex items-start gap-2.5 p-3.5 bg-blue-50 border border-blue-200 rounded-2xl">
          <CalendarCheck className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <p className="text-xs text-blue-800 font-medium">
            Lengkapi persiapan Anda secara bertahap. Konfirmasi keberangkatan akan tersedia pada H-7.
          </p>
        </div>
      )}

      {/* Checklist Items */}
      <div className="p-4 space-y-2.5">
        {/* KTP disembunyikan secara global dari semua variant/service_type sesuai request baru */}

        {/* 1. Passpor */}
        <ChecklistItem
          id="checklist-passport"
          label="1. Dokumen Paspor"
          description="Paspor masih berlaku min. 6 bulan dari tanggal keberangkatan."
          icon={<Stamp size={17} />}
          checked={data.checklist_passport}
          isNA={false}
          isLoading={loadingField === "checklist_passport"}
          onChange={(val) => handleChecklistChange("checklist_passport", val)}
        />

        {/* 2. Visa Hayya To Qatar */}
        {!isVisaOnly && (
          <ChecklistItem
            id="checklist-visa"
            label="2. Visa Hayya To Qatar"
            description="Dokumen visa Hayya Qatar sudah diterima dan diperiksa."
            icon={<ShieldCheck size={17} />}
            checked={data.checklist_visa ?? false}
            isNA={false}
            isLoading={loadingField === "checklist_visa"}
            onChange={(val) => handleChecklistChange("checklist_visa", val)}
          />
        )}

        {/* 3. Pembayaran (Pemisahan Otoritatif Lunas vs Kesiapan Cash) */}
        {(() => {
          const isVerified = Boolean(data.payment_verified ?? data.is_paid_online);
          const isCashReady = Boolean(data.cash_ready ?? (!isVerified && data.checklist_payment));

          return (
            <ChecklistItem
              id="checklist-payment"
              label={
                isVerified
                  ? (isVisaOnly ? "2. Pembayaran (Terverifikasi Lunas)" : "3. Pembayaran (Terverifikasi Lunas)")
                  : (isVisaOnly ? "2. Kesiapan Pembayaran (Cash di Tempat)" : "3. Kesiapan Pembayaran (Cash di Tempat)")
              }
              description={
                isVerified
                  ? "Invoice tagihan pendaftaran telah diverifikasi lunas oleh sistem (fully paid)."
                  : isCashReady
                  ? "Siap melakukan pelunasan Cash di Tempat saat keberangkatan (tagihan belum lunas)."
                  : "Belum lunas online. Centang jika Anda memilih kesiapan bayar Cash di Tempat saat keberangkatan."
              }
              icon={<CreditCard size={17} />}
              checked={data.checklist_payment}
              isNA={false}
              isAutoFilled={isVerified}
              badgeLabel={isVerified ? "LUNAS" : isCashReady ? "SIAP CASH" : undefined}
              isLoading={loadingField === "checklist_payment"}
              onChange={(val) => handleChecklistChange("checklist_payment", val)}
            />
          );
        })()}

        {/* 4. Tiket Keberangkatan (Hanya opsi berangkat dengan pesawat) */}
        {/* Render input datetime jika ini variant plane_bus */}
        {isPlaneBus && (
          <div className="flex flex-col gap-2 p-3.5 rounded-2xl border bg-white border-slate-200">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-slate-100 text-slate-500">
                <Calendar size={17} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-800">4. Tiket Keberangkatan ke Qatar</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Input tanggal &amp; jam keberangkatan pesawat Anda.</p>
              </div>
            </div>
            <div className="mt-2 pl-12">
              <input
                type="datetime-local"
                value={flightTime}
                onChange={handleFlightTimeChange}
                disabled={loadingField === "flight_departure_at"}
                className="w-full p-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#8A1538]"
              />
              {loadingField === "flight_departure_at" && (
                <span className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                  <Loader2 size={10} className="animate-spin text-[#8A1538]" /> Menyimpan...
                </span>
              )}
            </div>
          </div>
        )}

        {/* Render checklist item biasa jika ini visa_only */}
        {isVisaOnly && (
          <ChecklistItem
            id="checklist-flight-ticket"
            label="3. Tiket PP"
            description="Pastikan tiket pesawat sudah diterima dan sesuai tanggal keberangkatan."
            icon={<Ticket size={17} />}
            checked={data.checklist_flight_ticket ?? false}
            isNA={false}
            isLoading={loadingField === "checklist_flight_ticket"}
            onChange={(val) => handleChecklistChange("checklist_flight_ticket", val)}
          />
        )}

        {/* 5. Item Tambahan opsional khusus variant plane_bus: Void Ticket & Hotel Booking */}
        {isPlaneBus && (
          <>
            <ChecklistItem
              id="checklist-void-ticket"
              label="5. Tiket Void Keluar Qatar"
              description="Konfirmasi kesiapan tiket keluar Qatar (tiket dummy/void)."
              icon={<Ticket size={17} />}
              checked={data.checklist_void_ticket ?? false}
              isNA={false}
              isLoading={loadingField === "checklist_void_ticket"}
              onChange={(val) => handleChecklistChange("checklist_void_ticket", val)}
            />
            <ChecklistItem
              id="checklist-hotel-booking"
              label="6. Bokingan Hotel"
              description="Bokingan hotel siap (mohon minta/tanyakan detail ke Admin)."
              icon={<FileText size={17} />}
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
            icon={<Bus size={17} />}
            checked={data.checklist_bus_seat ?? false}
            isNA={false}
            isLoading={loadingField === "checklist_bus_seat"}
            onChange={(val) => handleChecklistChange("checklist_bus_seat", val)}
          />
        )}

        {/* Progress Bar */}
        <div className="pt-2">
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
              <div>
                <div className="flex justify-between text-[11px] font-bold text-gray-500 mb-1.5">
                  <span>Progress Persiapan</span>
                  <span className={pct === 100 ? "text-emerald-600" : "text-[#8A1538]"}>
                    {done}/{total} item
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      pct === 100 ? "bg-emerald-500" : "bg-[#8A1538]"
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
            onClick={handleFinalConfirm}
            disabled={!canConfirm || isConfirming}
            className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-black text-sm transition-all duration-300 ${
              canConfirm && !isConfirming
                ? "bg-gradient-to-r from-[#8A1538] to-[#6d1030] text-white shadow-lg shadow-[#8A1538]/30 hover:shadow-xl hover:scale-[1.01] active:scale-[0.99]"
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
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
            <p className="text-center text-[11px] text-gray-400 mt-2 font-medium">
              Tombol ini akan aktif saat keberangkatan ≤ 7 hari lagi
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DepartureChecklistPanel;
