import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Button } from "./ui/button";
import api from "../services/axios";
import { toast } from "react-toastify";

export function RefundCreateDialog({
  open,
  onOpenChange,
  onSuccess,
  initialInvoice = "",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
  initialInvoice?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    invoice: initialInvoice,
    reason_type: "changed_mind",
    reason: "",
    refund_method: "bank_transfer",
    bank_account_info: "",
  });

  useEffect(() => {
    if (open) {
      setFormData(prev => ({ ...prev, invoice: initialInvoice }));
    }
  }, [open, initialInvoice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await api.post("/v1/admin/refunds/", formData);
      onSuccess();
      onOpenChange(false);
      setFormData({ invoice: "", reason_type: "changed_mind", reason: "", refund_method: "bank_transfer", bank_account_info: "" });
      toast.success("Pengajuan refund berhasil dibuat");
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || "Gagal membuat pengajuan refund");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create Manual Refund</DialogTitle>
          <DialogDescription>
            Buat pengajuan refund baru untuk jamaah berdasarkan Nomor Invoice.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Nomor Invoice</label>
            <input
              type="text"
              required
              placeholder="Contoh: INV-20260408-C0B8EE"
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f] bg-slate-50"
              value={formData.invoice}
              onChange={(e) => setFormData({ ...formData, invoice: e.target.value })}
              readOnly={!!initialInvoice}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Tipe Alasan</label>
            <select
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
              value={formData.reason_type}
              onChange={(e) => setFormData({ ...formData, reason_type: e.target.value })}
            >
              <option value="changed_mind">Berubah Pikiran</option>
              <option value="delivery_issue">Kendala Keberangkatan / Visa</option>
              <option value="other">Lainnya</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Detail Alasan</label>
            <textarea
              required
              rows={3}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Metode Pengembalian</label>
            <select
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
              value={formData.refund_method}
              onChange={(e) => setFormData({ ...formData, refund_method: e.target.value })}
            >
              <option value="bank_transfer">Transfer Bank</option>
              <option value="store_credit">Saldo / Reschedule</option>
              <option value="original_payment">Metode Pembayaran Asli</option>
            </select>
          </div>

          {formData.refund_method === "bank_transfer" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Info Rekening</label>
              <textarea
                required
                rows={2}
                placeholder="Contoh: BCA 123456789 a/n Budi Santoso"
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/20 focus:border-[#7a1f1f]"
                value={formData.bank_account_info}
                onChange={(e) => setFormData({ ...formData, bank_account_info: e.target.value })}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="bg-slate-600 text-white hover:bg-slate-700 hover:text-white border-0">
              Batal
            </Button>
            <Button type="submit" disabled={loading} className="bg-[#7a1f1f] hover:bg-[#651818] text-white">
              {loading ? "Menyimpan..." : "Buat Refund"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
