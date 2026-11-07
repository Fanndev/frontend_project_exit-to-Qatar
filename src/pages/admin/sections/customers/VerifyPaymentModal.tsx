import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { ImageIcon } from "lucide-react";
import api from "../../../../services/axios";
import { toast } from "react-toastify";
import { currencyPayload, invoiceMoney } from "../../../../features/admin-finance/adminFinance";

function verificationError(data: unknown): string {
  if (!data || typeof data !== "object") return "Gagal memproses verifikasi pembayaran.";
  const fields = data as Record<string, unknown>;
  for (const key of ["detail", "message", "payment_type", "payment", "invoice", "amount", "currency", "non_field_errors"]) {
    const value = fields[key];
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  }
  return "Gagal memproses verifikasi pembayaran.";
}

export default function VerifyPaymentModal({
  payment,
  open,
  onOpenChange,
  onDone,
  signal,
  contentClassName,
  invoiceNumber,
}: {
  payment: any;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
  signal?: AbortSignal;
  contentClassName?: string;
  invoiceNumber?: string | null;
}) {
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState("");
  const paymentInvoiceNumber = payment?.invoice_number || payment?.invoice?.invoice_number || invoiceNumber;

  const handleAction = async (action: "approve" | "reject") => {
    const payload = currencyPayload(payment ?? {}, { action, note: note || undefined });
    if (!payload) {
      toast.error("Mata uang pembayaran belum terverifikasi. Hubungi petugas.");
      return;
    }
    setLoading(true);
    try {
      await api.post(`/v1/payment/bank-transfer/${payment.id}/verify/`, payload, { signal });
      if (signal?.aborted) return;
      toast.success(
        action === "approve"
          ? `Pembayaran${paymentInvoiceNumber ? ` invoice ${paymentInvoiceNumber}` : ""} berhasil disetujui.`
          : `Pembayaran${paymentInvoiceNumber ? ` invoice ${paymentInvoiceNumber}` : ""} ditolak.`
      );
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      if (signal?.aborted) return;
      toast.error(verificationError(err?.response?.data));
    } finally {
      setLoading(false);
    }
  };

  // Build transfer proof URL
  const proofUrl = payment?.transfer_proof
    ? payment.transfer_proof.startsWith("http")
      ? payment.transfer_proof
      : `${(api.defaults.baseURL ?? "").replace(/\/api\/?$/, "")}${payment.transfer_proof.startsWith("/") ? "" : "/"}${payment.transfer_proof}`
    : null;

  if (!payment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`sm:max-w-[520px] ${contentClassName ?? ""}`}>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight">
            Verifikasi Transfer Bank
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Periksa bukti transfer dan setujui atau tolak pembayaran ini.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Payment info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Nominal</div>
              <div className="text-sm font-bold text-gray-900 mt-0.5">{invoiceMoney(payment, payment?.amount)}</div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Tipe</div>
              <div className="mt-0.5 text-sm font-semibold">{payment?.payment_type?.toUpperCase()}</div>
            </div>
          </div>

          {/* Transfer proof preview */}
          {proofUrl ? (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
                Bukti Transfer
              </label>
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                <img
                  src={proofUrl}
                  alt="Bukti Transfer"
                  className="w-full max-h-64 object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
              <a
                href={proofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#7a1f1f] hover:underline mt-1.5 inline-flex items-center gap-1"
              >
                Lihat gambar penuh
              </a>
            </div>
          ) : (
            <div className="border border-slate-200 border-dashed rounded-xl p-6 bg-slate-50 text-center text-gray-500 text-sm">
              <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Tidak ada bukti gambar. <br />
              (Misal: Pembayaran tunai / manual)
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              aria-label="Catatan (Opsional)"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
              placeholder="Tambahkan catatan jika ditolak..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => handleAction("reject")}
            disabled={loading}
          >
            Tolak Pembayaran
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={() => handleAction("approve")}
            disabled={loading}
          >
            Setujui Pembayaran
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
