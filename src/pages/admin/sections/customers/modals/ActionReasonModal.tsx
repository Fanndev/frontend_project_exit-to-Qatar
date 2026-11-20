import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../../../components/ui/dialog";
import { Button } from "../../../../../components/ui/button";

export function ActionReasonModal({
  open,
  onOpenChange,
  data,
  onConfirm,
  isSubmitting,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  data: { id: number; name: string; action: string } | null;
  onConfirm: (reason: string) => Promise<void>;
  isSubmitting: boolean;
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  if (!data) return null;

  const actionLabels: Record<string, string> = {
    cancelled: "Pembatalan",
    blacklist: "Blacklist",
    rejected: "Penolakan",
  };
  const title = actionLabels[data.action] || data.action;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">Konfirmasi {title}</DialogTitle>
          <DialogDescription>
            Masukkan alasan {title.toLowerCase()} untuk jamaah{" "}
            <span className="font-semibold text-slate-800">{data.name}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
            Alasan
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f] outline-none transition-all min-h-[100px] resize-none"
            placeholder={`Ketik alasan ${title.toLowerCase()}...`}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            className="bg-[#7a1f1f] hover:bg-[#5c1717] text-white"
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim() || isSubmitting}
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Memproses...
              </span>
            ) : (
              "Konfirmasi"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}