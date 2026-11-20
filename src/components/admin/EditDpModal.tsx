import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";

interface EditDpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number | string | null;
  jamaahId?: number | string | null;
  jamaahName: string;
  variantName?: string;
  busSeatInfo?: string;
  totalAmount: number;
  initialDpAmount?: number | null;
  initialDpSar?: number | null;
  initialCurrency?: "IDR" | "SAR";
  currentStatus?: string;
  sarRate?: number;
  onSuccess: () => Promise<void> | void;
}

export const EditDpModal: React.FC<EditDpModalProps> = ({ open, onOpenChange, invoiceId, jamaahName }) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Kelola Pembayaran</DialogTitle>
        <DialogDescription>Nominal DP, sisa tagihan, dan mata uang ditetapkan oleh invoice server dan tidak dapat diubah dari manifest keberangkatan.</DialogDescription>
      </DialogHeader>
      <p className="text-sm text-slate-600">Buka detail invoice {jamaahName} untuk mencatat pembayaran atau memverifikasi bukti yang sudah masuk.</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => onOpenChange(false)}>Tutup</Button>
        {invoiceId && <Button asChild className="bg-[#7a1f1f] hover:bg-[#651818]"><a href={`/admin/invoices/${invoiceId}`}>Buka Invoice</a></Button>}
      </div>
    </DialogContent>
  </Dialog>
);

export default EditDpModal;
