import React, { useState, useEffect } from "react";
import { Check } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../../services/axios";
import { getMediaUrl } from "../../../../../config/env";
import type { Customer } from "../../../../../types/customer";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../../components/ui/dialog";
import { Button } from "../../../../../components/ui/button";

export const VISA_ONLY_JAMAAH_STATUSES = [
  { value: "data_inputted", label: "Data Inputted", step: "4", dot: "bg-blue-500", color: "bg-blue-50 text-blue-800 border-blue-200" },
  { value: "visa_processing", label: "Visa Processing", step: "5", dot: "bg-indigo-500", color: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  { value: "visa_issued", label: "Visa Issued", step: "6", dot: "bg-emerald-500", color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
];

export interface UpdateVisaStatusModalProps {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
  initialVisaStatus?: string;
}

export function UpdateVisaStatusModal({
  item,
  open,
  onOpenChange,
  onDone,
  initialVisaStatus,
}: UpdateVisaStatusModalProps) {
  const [visaStatus, setVisaStatus] = useState<string>(initialVisaStatus || (item.visa_status as string) || "data_inputted");
  const [visaNumber, setVisaNumber] = useState<string>(item.visa_number ?? "");
  const [visaDays, setVisaDays] = useState<number>(90);
  const [departureDate, setDepartureDate] = useState<string>(item.departure_date ?? new Date().toISOString().split('T')[0]);
  const [visaFile, setVisaFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setVisaStatus(initialVisaStatus || (item.visa_status as string) || "data_inputted");
    setVisaNumber(item.visa_number ?? "");
    setDepartureDate(item.departure_date ?? new Date().toISOString().split('T')[0]);
    setVisaFile(null);
    if (item.departure_date && item.visa_expiry_date) {
      const start = new Date(item.departure_date);
      const end = new Date(item.visa_expiry_date);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setVisaDays(diffDays || 90);
    } else {
      setVisaDays(90);
    }
  }, [item.id, item.departure_date, item.visa_expiry_date, item.visa_number, item.visa_status, initialVisaStatus, open]);

  const isVisaIssued = visaStatus === "visa_issued";
  const hasDoc = !!visaFile || !!item.visa_document;
  const hasNum = !!visaNumber && !!visaNumber.trim();
  const hasDate = !!departureDate;
  const isValid = !isVisaIssued || (hasDoc && hasNum && hasDate);

  const missingFields = [];
  if (isVisaIssued) {
    if (!hasDoc) missingFields.push("Dokumen Visa (PDF) belum diunggah");
    if (!hasNum) missingFields.push("Nomor Visa belum diisi");
    if (!hasDate) missingFields.push("Tanggal Mulai Berlaku belum diisi");
  }

  const handleSubmit = async () => {
    if (!isValid) return;
    setLoading(true);
    try {
      const fd = new FormData();
      if (visaNumber) fd.append("visa_number", visaNumber.trim());

      if (departureDate) {
        fd.append("departure_date", departureDate);
        if (visaDays > 0) {
          const expDate = new Date(departureDate);
          expDate.setDate(expDate.getDate() + Number(visaDays));
          fd.append("visa_expiry_date", expDate.toISOString().split('T')[0]);
        }
      }

      if (visaFile) {
        fd.append("visa_document", visaFile);
      }

      const hasDataChange = visaFile || visaNumber.trim() !== (item.visa_number ?? "") || departureDate !== (item.departure_date ?? "");
      if (hasDataChange) {
        await api.patch(`/v1/jamaah/${item.id}/`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      const currentVisaStatus = item.visa_status || "data_inputted";
      if (visaStatus !== currentVisaStatus) {
        await api.patch(`/v1/jamaah/${item.id}/visa-status/`, {
          visa_status: visaStatus,
        });
      }

      toast.success(`Tahapan visa ${item.full_name} berhasil diperbarui!`);
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      const data = err?.response?.data;
      const errMsg =
        data?.detail ||
        data?.visa_status?.[0] ||
        data?.departure_date?.[0] ||
        data?.visa_number?.[0] ||
        data?.visa_document?.[0] ||
        "Gagal memperbarui tahapan visa.";
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[480px] bg-white rounded-2xl p-6"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="text-xl font-bold tracking-tight text-slate-800">Update Tahapan & Data Visa</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Perbarui tahapan status, unggah dokumen, dan lengkapi data visa untuk <span className="font-semibold text-gray-700">{item.full_name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4 max-h-[75vh] overflow-y-auto">
          {/* Status Jamaah: 3 Tahap Alur Visa */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Tahapan Status Jamaah</label>
            <div className="flex flex-col gap-1.5">
              {VISA_ONLY_JAMAAH_STATUSES.map((s, idx) => {
                const currentIdx = VISA_ONLY_JAMAAH_STATUSES.findIndex(x => x.value === visaStatus);
                const isPast = idx < currentIdx;
                const isActive = s.value === visaStatus;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setVisaStatus(s.value)}
                    className={[
                      "w-full px-3 py-2.5 rounded-lg text-xs font-semibold border-2 transition-all text-left flex items-center gap-2.5",
                      isActive
                        ? `${s.color} ring-2 ring-offset-1 ring-[#7a1f1f] scale-[1.02]`
                        : isPast
                          ? "bg-gray-50 text-gray-400 border-gray-200 line-through"
                          : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    <span className={[
                      "flex-none w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold",
                      isActive ? s.dot + " text-white" : isPast ? "bg-gray-300 text-white" : "bg-gray-200 text-gray-500"
                    ].join(" ")}>
                      {isPast ? "✓" : s.step}
                    </span>
                    {s.label}
                    {isActive && <Check className="ml-auto w-3.5 h-3.5 text-current" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload Dokumen Visa */}
          <div className={`space-y-2 border-t border-slate-100 pt-3 ${isVisaIssued && !hasDoc ? 'bg-red-50/40 -mx-1 px-1 rounded-lg' : ''}`}>
            <label className={`text-xs font-semibold uppercase tracking-wider block ${isVisaIssued && !hasDoc ? 'text-red-600' : 'text-gray-500'}`}>
              Dokumen Visa (PDF){isVisaIssued ? <span className="text-red-500 ml-1">*</span> : <span className="text-gray-400 text-[10px] ml-1 normal-case font-normal">(opsional)</span>}
            </label>
            <div className="flex flex-col gap-2">
              {item.visa_document && !visaFile && (
                <div className="text-xs text-slate-500 font-medium bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-center justify-between">
                  <span className="truncate">✅ Dokumen saat ini sudah ada</span>
                  <a href={getMediaUrl(item.visa_document)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-bold shrink-0 ml-2">Lihat</a>
                </div>
              )}
              {visaFile && (
                <div className="text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                  📎 {visaFile.name} ({(visaFile.size / 1024).toFixed(1)} KB)
                </div>
              )}
              <label className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg border-2 border-dashed cursor-pointer transition-colors text-xs font-semibold ${
                isVisaIssued && !hasDoc
                  ? 'border-red-300 text-red-600 bg-red-50 hover:bg-red-100'
                  : 'border-slate-200 text-gray-500 hover:border-[#7a1f1f]/40 hover:bg-slate-50'
              }`}>
                <span>📂 {visaFile ? 'Ganti File' : 'Pilih File PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => setVisaFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          {/* Visa Settings */}
          <div className="space-y-3 border-t border-slate-100 pt-3">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Pengaturan Data Visa</label>

            <div>
              <label className={`text-[10px] font-medium block mb-1 font-semibold ${isVisaIssued && !hasNum ? 'text-red-500' : 'text-gray-400'}`}>
                Nomor Visa{isVisaIssued ? <span className="text-red-500 ml-0.5">*</span> : <span className="text-gray-400 font-normal ml-1">(opsional)</span>}
              </label>
              <input
                type="text"
                value={visaNumber}
                onChange={(e) => setVisaNumber(e.target.value)}
                placeholder="Masukkan nomor visa..."
                className={`w-full px-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-1 font-medium bg-white transition-colors ${
                  isVisaIssued && !hasNum
                    ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
                    : 'border-slate-200 focus:border-[#7a1f1f] focus:ring-[#7a1f1f]/20'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-medium text-gray-400 block mb-1 font-semibold">Tanggal Mulai Berlaku *</label>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-medium text-gray-400 block mb-1 font-semibold">Durasi Visa (Hari) *</label>
                <input
                  type="number"
                  min="1"
                  value={visaDays}
                  onChange={(e) => setVisaDays(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium"
                  required
                />
              </div>
            </div>

            {departureDate && visaDays > 0 && (
              <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 flex justify-between items-center animate-in fade-in duration-200">
                <span className="text-xs font-medium text-gray-500">Tanggal Exp otomatis:</span>
                <span className="text-xs font-bold text-gray-800">
                  {(() => {
                    const start = new Date(departureDate);
                    start.setDate(start.getDate() + Number(visaDays));
                    return start.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    });
                  })()}
                </span>
              </div>
            )}

            {isVisaIssued && !isValid && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs space-y-1">
                <span className="font-bold block mb-1">Persyaratan Visa Terbit belum lengkap:</span>
                <ul className="list-disc list-inside space-y-0.5">
                  {missingFields.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="pt-3 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading || !isValid} className="bg-[#7a1f1f] hover:bg-[#651818] text-white disabled:bg-gray-300 disabled:text-gray-500 font-bold">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
