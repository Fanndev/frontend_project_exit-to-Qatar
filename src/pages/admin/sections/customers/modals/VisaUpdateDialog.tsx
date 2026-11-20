import React, { useState, useEffect } from "react";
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

export function VisaUpdateDialog({
  open,
  onOpenChange,
  onConfirm,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: (visaDays: number, depDate: string) => void;
  defaultDate?: string;
}) {
  const [visaDays, setVisaDays] = useState(90);
  const [depDate, setDepDate] = useState(defaultDate || new Date().toISOString().split("T")[0]);

  useEffect(() => {
    if (open) {
      setVisaDays(90);
      setDepDate(defaultDate || new Date().toISOString().split("T")[0]);
    }
  }, [open, defaultDate]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">Update Masa Aktif Visa</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Silakan masukkan masa berlaku awal dan durasi masa aktif visa.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">
              Masa Berlaku Awal *
            </label>
            <input
              type="date"
              value={depDate}
              onChange={(e) => setDepDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">
              Durasi Visa (Hari) *
            </label>
            <input
              type="number"
              min="1"
              value={visaDays}
              onChange={(e) => setVisaDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-[#7a1f1f] text-sm"
              required
            />
          </div>
        </div>
        <DialogFooter className="pt-2 border-t border-slate-100">
          <DialogClose asChild>
            <Button variant="outline">Batal</Button>
          </DialogClose>
          <Button
            onClick={() => {
              onConfirm(visaDays, depDate);
              onOpenChange(false);
            }}
            className="bg-[#7a1f1f] hover:bg-[#651818] text-white"
          >
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
