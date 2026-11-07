import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import api from "../services/axios";
import { toast } from "react-toastify";
import { currencyPayload, invoiceCurrency, invoiceMoney } from "../features/admin-finance/adminFinance";

type RefundInvoice = { id?: number; invoice_number?: string; currency?: unknown; remaining_amount?: string | number };

export function RefundCreateDialog({ open, onOpenChange, onSuccess, initialInvoice, signal, mode = "request" }: {
  open: boolean; onOpenChange: (v: boolean) => void; onSuccess: () => void; initialInvoice?: RefundInvoice | null;
  signal?: AbortSignal; mode?: "request" | "case";
}) {
  const [loading, setLoading] = useState(false);
  const [invoiceId, setInvoiceId] = useState("");
  const [reason, setReason] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [notes, setNotes] = useState("");
  const currency = invoiceCurrency(initialInvoice ?? {});

  useEffect(() => {
    if (!open) return;
    setInvoiceId(initialInvoice?.id ? String(initialInvoice.id) : "");
    setReason(""); setRefundAmount(""); setNotes("");
  }, [open, initialInvoice?.id]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\d+$/.test(invoiceId) || (mode === "request" && (!/^\d+(?:\.\d{1,2})?$/.test(refundAmount) || Number(refundAmount) <= 0))) {
      toast.error(mode === "case" ? "ID invoice wajib valid." : "ID invoice dan nominal refund wajib valid."); return;
    }
    if (initialInvoice && !currency) {
      toast.error("Mata uang invoice belum terverifikasi. Hubungi petugas."); return;
    }
    setLoading(true);
    try {
      const base = mode === "case"
        ? { invoice_id: Number(invoiceId), reason, additional_details: notes || undefined }
        : { invoice_id: Number(invoiceId), reason, refund_amount: refundAmount, notes: notes || undefined };
      await api.post(mode === "case" ? "/v1/admin/refunds/" : "/v1/payment/refund-requests/", currencyPayload(initialInvoice ?? {}, base) ?? base, { signal });
      if (signal?.aborted) return;
      toast.success("Pengajuan refund berhasil dibuat."); onSuccess(); onOpenChange(false);
    } catch (error: any) {
      if (signal?.aborted) return;
      toast.error(error.response?.data?.detail || error.response?.data?.message || "Gagal membuat pengajuan refund.");
    } finally { setLoading(false); }
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-[500px]">
      <DialogHeader><DialogTitle>Buat Pengajuan Refund</DialogTitle><DialogDescription>{mode === "case" ? "Pengajuan ini akan tampil pada daftar Refund. Dana terverifikasi menjadi dasar nominal saat keputusan refund diproses." : "Nominal dan mata uang harus sama dengan invoice asal."}</DialogDescription></DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4 mt-4">
        <div className="space-y-1"><label className="text-sm font-medium text-gray-700">ID Invoice</label><input required inputMode="numeric" className="w-full px-3 py-2 border rounded-lg" value={invoiceId} readOnly={!!initialInvoice?.id} onChange={(event) => setInvoiceId(event.target.value)} />{initialInvoice && <p className="text-xs text-gray-500">{initialInvoice.invoice_number} · {currency || "Mata uang belum terverifikasi"}</p>}</div>
        {mode === "request" && <div className="space-y-1"><label className="text-sm font-medium text-gray-700">Nominal Refund</label><input required inputMode="decimal" placeholder="Contoh: 1500.00" className="w-full px-3 py-2 border rounded-lg" value={refundAmount} onChange={(event) => setRefundAmount(event.target.value)} />{initialInvoice?.remaining_amount !== undefined && <p className="text-xs text-gray-500">Sisa invoice: {invoiceMoney(initialInvoice, initialInvoice.remaining_amount)}</p>}</div>}
        <div className="space-y-1"><label className="text-sm font-medium text-gray-700">Alasan</label><textarea required rows={3} className="w-full px-3 py-2 border rounded-lg" value={reason} onChange={(event) => setReason(event.target.value)} /></div>
        <div className="space-y-1"><label className="text-sm font-medium text-gray-700">Catatan (opsional)</label><textarea rows={2} className="w-full px-3 py-2 border rounded-lg" value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
        <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Batal</Button><Button type="submit" disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">{loading ? "Menyimpan..." : "Buat Refund"}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
