import React, { useState, useEffect } from "react";
import { Check } from "lucide-react";
import { toast } from "react-toastify";
import api from "../../../../../services/axios";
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

export const VISA_ONLY_PACKAGE_STATUSES = [
  { value: "active", label: "Aktif", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "inactive", label: "Tidak Aktif", color: "bg-gray-50 text-gray-600 border-gray-200" },
];

export const FULL_PACKAGE_JAMAAH_STATUSES = [
  { value: "pending_approval", label: "Menunggu Persetujuan", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "registered", label: "Disetujui", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "cancelled", label: "Dibatalkan", color: "bg-red-50 text-red-700 border-red-200" },
];

export interface UpdateStatusModalProps {
  item: Customer;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}

export function UpdateStatusModal({
  item,
  open,
  onOpenChange,
  onDone,
}: UpdateStatusModalProps) {
  const [newStatus, setNewStatus] = useState<string>(item.status ?? "active");
  const [cancelReason, setCancelReason] = useState("");
  const [loading, setLoading] = useState(false);

  // Sync state when item changes
  useEffect(() => {
    setNewStatus(item.status ?? "active");
  }, [item.id, item.status]);

  const handleSubmit = async () => {
    if (newStatus === item.status) {
      onOpenChange(false);
      return;
    }
    if (item.service_type !== "visa_only" && newStatus === "cancelled" && !cancelReason.trim()) {
      toast.error("Alasan pembatalan wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      if (item.service_type === "visa_only") {
        await api.patch(`/v1/jamaah/${item.id}/`, { status: newStatus });
      } else if (newStatus === "registered") {
        await api.patch(`/v1/jamaah/${item.id}/approve/`);
      } else if (newStatus === "cancelled") {
        const response = await api.patch(`/v1/jamaah/${item.id}/cancel/`, { reason: cancelReason.trim() });
        if (response.data?.cancelled?.refund_required) {
          toast.warn("Ada pembayaran terverifikasi. Proses pengembalian dana melalui menu Refund.");
        }
      } else {
        toast.error("Status ini memerlukan tindakan khusus pada detail jamaah.");
        return;
      }
      toast.success(`Status ${item.full_name} berhasil diperbarui!`);
      onDone();
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Gagal memperbarui status.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[420px]"
        onPointerDownOutside={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">
            {item.service_type === "visa_only" ? "Update Status Paket" : "Update Status Jamaah"}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            {item.service_type === "visa_only"
              ? "Perbarui status aktif/tidak aktif paket untuk "
              : "Perbarui status jamaah untuk "}
            <span className="font-semibold text-gray-700">{item.full_name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* ── VISA ONLY: Status Paket ─── */}
          {item.service_type === "visa_only" && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Status Paket</label>
              <div className="flex gap-2">
                {VISA_ONLY_PACKAGE_STATUSES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setNewStatus(s.value)}
                    className={[
                      "flex-1 px-3 py-2.5 rounded-lg text-xs font-semibold border-2 transition-all",
                      newStatus === s.value
                        ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f] scale-105`
                        : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    {newStatus === s.value && <Check className="inline w-3 h-3 mr-1" />}
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── FULL PACKAGE ──────────────────────────────── */}
          {item.service_type !== "visa_only" && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">Status Jamaah</label>
              <div className="flex flex-col gap-2">
                {item.status && !FULL_PACKAGE_JAMAAH_STATUSES.some((status) => status.value === item.status) && (
                  <div className="w-full rounded-lg border-2 border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600">
                    {item.status.replaceAll("_", " ")} (saat ini)
                  </div>
                )}
                {FULL_PACKAGE_JAMAAH_STATUSES.filter((s) =>
                  s.value === item.status ||
                  (item.status === "pending_approval" && s.value === "registered") ||
                  (!["cancelled", "rejected", "blacklist", "departed", "returned"].includes(item.status ?? "") && s.value === "cancelled")
                ).map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setNewStatus(s.value)}
                    className={[
                      "w-full px-3 py-2 rounded-lg text-xs font-semibold border-2 transition-all text-left",
                      newStatus === s.value
                        ? `${s.color} ring-2 ring-offset-1 ring-[#7a1f1f] scale-[1.02]`
                        : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                    ].join(" ")}
                  >
                    {newStatus === s.value && <Check className="inline w-3 h-3 mr-1" />}
                    {s.label}
                  </button>
                ))}
              </div>
              {newStatus === "cancelled" && newStatus !== item.status && (
                <textarea
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                  placeholder="Alasan pembatalan *"
                  aria-label="Alasan pembatalan"
                  className="mt-3 min-h-20 w-full rounded-lg border border-slate-200 p-3 text-sm"
                />
              )}
            </div>
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline" disabled={loading}>Batal</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
