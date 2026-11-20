import React, { useState, useEffect, useMemo } from "react";
import { CalendarDays, Check, Timer, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../../services/axios";
import type { Customer } from "../../../../../types/customer";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "../../../../../components/ui/dialog";
import { Button } from "../../../../../components/ui/button";

export interface BulkVisaUpdateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: Customer[];
  onDone: () => void;
}

export function BulkVisaUpdateModal({ open, onOpenChange, items, onDone }: BulkVisaUpdateModalProps) {
  const [dateMode, setDateMode] = useState<"package_date" | "custom_date">("package_date");
  const [customDate, setCustomDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [visaDays, setVisaDays] = useState<number>(90);
  const [visaStatus, setVisaStatus] = useState<string>("visa_issued");
  const [loading, setLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);

  useEffect(() => {
    if (open) {
      setDateMode("package_date");
      setCustomDate(new Date().toISOString().split("T")[0]);
      setVisaDays(90);
      setVisaStatus("visa_issued");
      setProgress(null);
    }
  }, [open]);

  const customExpiryPreview = useMemo(() => {
    if (!customDate || !visaDays) return "-";
    try {
      const d = new Date(customDate);
      d.setDate(d.getDate() + Number(visaDays));
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return "-";
    }
  }, [customDate, visaDays]);

  const handleBulkSubmit = async () => {
    if (items.length === 0) return;
    if (dateMode === "custom_date" && !customDate) {
      toast.warn("Silakan pilih tanggal mulai berlaku visa.");
      return;
    }

    setLoading(true);
    setProgress({ current: 0, total: items.length });

    let successCount = 0;
    const errors: { name: string; error: string }[] = [];

    for (let i = 0; i < items.length; i++) {
      const j = items[i];
      setProgress({ current: i + 1, total: items.length });

      let startDateStr = "";
      if (dateMode === "package_date") {
        startDateStr = j.package?.departure_date || j.departure_date || customDate;
      } else {
        startDateStr = customDate;
      }

      const start = new Date(startDateStr);
      const expDate = new Date(start);
      expDate.setDate(expDate.getDate() + Number(visaDays));
      const expDateStr = expDate.toISOString().split("T")[0];

      try {
        await api.patch(`/v1/jamaah/${j.id}/`, {
          departure_date: startDateStr,
          visa_expiry_date: expDateStr,
          visa_status: visaStatus,
        });
        successCount++;
      } catch (err: any) {
        const errorMsg =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Gagal memperbarui visa.";
        errors.push({ name: j.full_name, error: errorMsg });
      }
    }

    setLoading(false);
    setProgress(null);

    if (successCount > 0) {
      toast.success(`Berhasil memperbarui & menghitung ulang masa aktif visa untuk ${successCount} jamaah!`);
    }
    if (errors.length > 0) {
      errors.slice(0, 3).forEach((e) => {
        toast.error(`Gagal (${e.name}): ${e.error}`);
      });
      if (errors.length > 3) {
        toast.error(`Dan ${errors.length - 3} jamaah lainnya gagal.`);
      }
    }

    onDone();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] bg-white rounded-3xl p-0 overflow-hidden shadow-2xl border border-slate-100" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#7a1f1f] to-[#5a1414] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
              <CalendarDays className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                Set & Hitung Ulang Visa Massal
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/20 text-white">
                  {items.length} Jamaah
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-white/80 mt-0.5">
                Perbarui tanggal mulai, durasi visa, dan countdown untuk jamaah terpilih.
              </DialogDescription>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Target Summary */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-gray-800">
                🎯 {items.length} Jamaah Terpilih
              </div>
              <div className="text-[11px] text-gray-500 truncate max-w-[340px] mt-0.5">
                {items.slice(0, 3).map((it) => it.full_name).join(", ")}
                {items.length > 3 ? ` +${items.length - 3} lainnya` : ""}
              </div>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
              Siap Diproses
            </span>
          </div>

          {/* Date Source Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
              Sumber Tanggal Mulai Berlaku Visa
            </label>
            <div className="space-y-2">
              <label
                onClick={() => setDateMode("package_date")}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  dateMode === "package_date"
                    ? "bg-[#7a1f1f]/5 border-[#7a1f1f] ring-1 ring-[#7a1f1f]/20"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="dateMode"
                  checked={dateMode === "package_date"}
                  onChange={() => setDateMode("package_date")}
                  className="mt-0.5 text-[#7a1f1f] focus:ring-[#7a1f1f]"
                />
                <div>
                  <div className="text-xs font-bold text-gray-900">
                    Sesuai Tanggal Keberangkatan Paket Masing-Masing (Rekomendasi Owner)
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                    Sistem otomatis membaca jadwal tanggal keberangkatan paket dari masing-masing jamaah (cocok untuk paket yang sudah selesai).
                  </div>
                </div>
              </label>

              <label
                onClick={() => setDateMode("custom_date")}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  dateMode === "custom_date"
                    ? "bg-[#7a1f1f]/5 border-[#7a1f1f] ring-1 ring-[#7a1f1f]/20"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="dateMode"
                  checked={dateMode === "custom_date"}
                  onChange={() => setDateMode("custom_date")}
                  className="mt-0.5 text-[#7a1f1f] focus:ring-[#7a1f1f]"
                />
                <div className="flex-1">
                  <div className="text-xs font-bold text-gray-900">
                    Tentukan Tanggal Seragam / Tanggal Selesai Perjalanan
                  </div>
                  <div className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                    Seluruh {items.length} jamaah akan diset dengan tanggal mulai yang sama persis.
                  </div>

                  {dateMode === "custom_date" && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200/60">
                      <input
                        type="date"
                        value={customDate}
                        onChange={(e) => setCustomDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-[#7a1f1f] font-medium bg-white"
                        required
                      />
                      <div className="text-[11px] text-gray-500 mt-1">
                        Estimasi Kedaluwarsa: <strong className="text-[#7a1f1f]">{customExpiryPreview}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </label>
            </div>
          </div>

          {/* Visa Duration */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
              Durasi Masa Aktif Visa (Hari)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={visaDays}
                onChange={(e) => setVisaDays(Number(e.target.value))}
                className="w-28 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] font-bold text-gray-900 bg-white"
                required
              />
              <div className="flex items-center gap-1.5">
                {[30, 60, 90, 180].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setVisaDays(days)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                      visaDays === days
                        ? "bg-[#7a1f1f] text-white border-[#7a1f1f]"
                        : "bg-white text-gray-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {days} Hari
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visa Status */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
              Status Visa yang Ditetapkan
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisaStatus("visa_issued")}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border-2 transition-all flex items-center justify-between ${
                  visaStatus === "visa_issued"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-500 ring-2 ring-emerald-200"
                    : "bg-white text-gray-600 border-slate-200"
                }`}
              >
                <span>Sudah Terbit (Aktifkan Countdown)</span>
                {visaStatus === "visa_issued" && <Check className="w-4 h-4 text-emerald-600" />}
              </button>
              <button
                type="button"
                onClick={() => setVisaStatus("pending")}
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border-2 transition-all flex items-center justify-between ${
                  visaStatus === "pending"
                    ? "bg-amber-50 text-amber-800 border-amber-500 ring-2 ring-amber-200"
                    : "bg-white text-gray-600 border-slate-200"
                }`}
              >
                <span>Menunggu (Pending)</span>
                {visaStatus === "pending" && <Check className="w-4 h-4 text-amber-600" />}
              </button>
            </div>
          </div>

          {/* Info Banner */}
          <div className="p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-blue-900">
            <Timer className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span>Setelah disimpan, countdown masa aktif visa jamaah pada portal jamaah dan kalkulator akan otomatis aktif dan terhitung mundur dari tanggal keberangkatan hingga kedaluwarsa.</span>
            </div>
          </div>

          {/* Live Progress Bar if Submitting */}
          {progress && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
              <div className="flex justify-between text-xs font-bold text-gray-700">
                <span>Memproses Jamaah...</span>
                <span>{progress.current} / {progress.total}</span>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#7a1f1f] h-full transition-all duration-200"
                  style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2 shrink-0">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading} className="rounded-xl">
              Batal
            </Button>
          </DialogClose>
          <Button
            onClick={handleBulkSubmit}
            disabled={loading || items.length === 0}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl shadow-md px-5 flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <CalendarDays className="w-4 h-4" />
                Terapkan ke {items.length} Jamaah
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
