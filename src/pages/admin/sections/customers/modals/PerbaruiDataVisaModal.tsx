import React, { useState, useEffect, useMemo } from "react";
import { ShieldCheck, Loader2 } from "lucide-react";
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

export interface PerbaruiDataVisaModalProps {
  item: Customer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

export function PerbaruiDataVisaModal({ item, open, onOpenChange, onDone }: PerbaruiDataVisaModalProps) {
  const [visaStatus, setVisaStatus] = useState<string>("visa_issued");
  const [visaNumber, setVisaNumber] = useState<string>(item.visa_number ?? "");
  const [visaDays, setVisaDays] = useState<number>(90);
  const [departureDate, setDepartureDate] = useState<string>(
    item.departure_date || item.package?.departure_date || new Date().toISOString().split("T")[0]
  );
  const [visaFile, setVisaFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setVisaStatus(
        item.visa_status && (item.visa_status as string) !== "pending" && (item.visa_status as string) !== "form_filled"
          ? (item.visa_status as string)
          : "visa_issued"
      );
      setVisaNumber(item.visa_number ?? "");
      setDepartureDate(
        item.departure_date || item.package?.departure_date || new Date().toISOString().split("T")[0]
      );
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
    }
  }, [open, item]);

  const isVisaIssued = visaStatus === "visa_issued";
  const hasDoc = !!visaFile || !!(item as any).visa_document;
  const hasNum = !!visaNumber && !!visaNumber.trim();
  const hasDate = !!departureDate;
  const isValid = !isVisaIssued || (hasDoc && hasNum && hasDate);

  const missingFields: string[] = [];
  if (isVisaIssued) {
    if (!hasDoc) missingFields.push("Dokumen Visa belum diunggah (PDF)");
    if (!hasNum) missingFields.push("Nomor Visa belum diisi");
    if (!hasDate) missingFields.push("Tanggal Mulai Berlaku belum diisi");
  }

  const calculatedExpiryDate = useMemo(() => {
    if (!departureDate || !visaDays) return "-";
    try {
      const d = new Date(departureDate);
      d.setDate(d.getDate() + Number(visaDays));
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return "-";
    }
  }, [departureDate, visaDays]);

  const handleSubmit = async () => {
    if (!departureDate) {
      toast.warn("Tanggal mulai berlaku visa wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("visa_status", visaStatus);
      if (visaNumber.trim()) fd.append("visa_number", visaNumber.trim());

      fd.append("departure_date", departureDate);
      if (visaDays > 0) {
        const start = new Date(departureDate);
        start.setDate(start.getDate() + Number(visaDays));
        fd.append("visa_expiry_date", start.toISOString().split("T")[0]);
      }

      if (visaFile) {
        fd.append("visa_document", visaFile);
      }

      await api.patch(`/v1/jamaah/${item.id}/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success(`Data visa ${item.full_name} berhasil diperbarui! Countdown visa otomatis disesuaikan.`);
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      const errMsg =
        err.response?.data?.detail ||
        err.response?.data?.visa_status?.[0] ||
        err.response?.data?.message ||
        "Gagal memperbarui data visa.";
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const visaStatuses = [
    { value: "pending", label: "Menunggu", color: "bg-amber-100 text-amber-800 border-amber-300" },
    { value: "visa_issued", label: "Sudah Terbit", color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100" onClick={(e) => e.stopPropagation()}>
        <DialogHeader className="pb-3 border-b border-slate-100">
          <DialogTitle className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            Perbarui Data Visa
          </DialogTitle>
          <DialogDescription className="text-xs text-gray-500">
            Pembaruan visa & hitung mundur masa aktif untuk <strong>{item.full_name}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Status Visa</label>
            <div className="grid grid-cols-2 gap-2">
              {visaStatuses.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setVisaStatus(s.value)}
                  className={[
                    "px-3 py-2 rounded-xl text-xs font-semibold border-2 transition-all text-left flex items-center justify-between",
                    visaStatus === s.value
                      ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f]`
                      : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                  ].join(" ")}
                >
                  <span>{s.label}</span>
                  {visaStatus === s.value && <ShieldCheck className="w-3.5 h-3.5 text-[#7a1f1f]" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Dokumen Visa (PDF)</label>
            <div className="flex flex-col gap-2">
              {(item as any).visa_document && !visaFile && (
                <div className="text-xs text-slate-500 font-medium bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="truncate">Dokumen saat ini tersedia</span>
                  <a href={getMediaUrl((item as any).visa_document)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-bold ml-2">Lihat</a>
                </div>
              )}
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setVisaFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Nomor Visa (Opsional)</label>
            <input
              type="text"
              value={visaNumber}
              onChange={(e) => setVisaNumber(e.target.value)}
              placeholder="Masukkan nomor visa..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-gray-500 block mb-1">Tanggal Mulai Berlaku *</label>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-gray-500 block mb-1">Durasi Visa (Hari) *</label>
              <input
                type="number"
                min="1"
                value={visaDays}
                onChange={(e) => setVisaDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium">Tanggal Exp otomatis:</span>
            <span className="font-bold text-gray-800">{calculatedExpiryDate}</span>
          </div>

          {missingFields.length > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              <span className="font-bold block mb-1">Persyaratan Visa Terbit belum lengkap:</span>
              <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                {missingFields.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-3 border-slate-100 flex items-center justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading} className="rounded-xl">Batal</Button>
          </DialogClose>
          <Button
            onClick={handleSubmit}
            disabled={loading || !isValid}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl shadow-md"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Menyimpan...
              </>
            ) : (
              "Simpan Perubahan"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
