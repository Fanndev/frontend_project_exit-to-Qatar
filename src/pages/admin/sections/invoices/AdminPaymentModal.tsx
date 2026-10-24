import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import { Banknote, FileCheck2, Upload } from "lucide-react";
import api from "../../../../services/axios";
import { toast } from "react-toastify";
import { allowedAdminPaymentMethods, invoiceCurrency, invoiceMoney } from "../../../../features/admin-finance/adminFinance";

interface AdminPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: any;
  onSuccess: () => void;
  signal?: AbortSignal;
}

export default function AdminPaymentModal({ isOpen, onClose, invoice, onSuccess, signal }: AdminPaymentModalProps) {
  const hasDp = invoice?.dp_amount && parseFloat(invoice.dp_amount.toString()) > 0;
  const currency = invoiceCurrency(invoice ?? {});
  const methods = allowedAdminPaymentMethods(currency);
  const allows = (method: "cash" | "manual_transfer") => methods.includes(method as never);
  const [paymentType, setPaymentType] = useState<"dp" | "full">(
    (currency === "SAR" || invoice?.status === "dp_paid" || !hasDp) ? "full" : "dp"
  );
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "manual_transfer">("cash");
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [cashAddress, setCashAddress] = useState("Kantor Pusat Exit to Qatar");

  useEffect(() => {
    if (isOpen) {
      setPaymentMethod(currency === "IDR" ? "manual_transfer" : "cash");
      if (currency === "SAR") setPaymentType("full");
    }
  }, [isOpen, currency]);

  const dpAmount = invoice?.dp_amount ?? 0;
  const remaining = invoice?.remaining_amount ?? 0;
  const amountToPay = paymentType === "dp" ? dpAmount : remaining;

  const handleSubmit = async () => {
    if (!currency || !allows(paymentMethod)) {
      toast.error("Mata uang invoice belum terverifikasi atau metode pembayaran tidak sesuai.");
      return;
    }
    if (paymentMethod === "cash" && paymentType !== "full") {
      toast.error("Pembayaran tunai hanya menerima pelunasan.");
      return;
    }
    if (paymentMethod === "manual_transfer" && !file) {
      toast.error("Harap unggah bukti transfer.");
      return;
    }

    if (paymentMethod === "cash" && !cashAddress.trim()) {
      toast.error("Harap isi alamat penjemputan/pembayaran cash.");
      return;
    }

    setLoading(true);
    try {
      if (paymentMethod === "cash") {
        await api.post("/v1/payment/cash/", {
          invoice_id: invoice.id,
          payment_type: paymentType,
          amount: amountToPay,
          currency,
          note: note,
          cash_payment_address: cashAddress,
        }, { signal });
        if (signal?.aborted) return;
        toast.success("Pembayaran tunai berhasil dicatat.");
        onSuccess();
        onClose();
      } else if (paymentMethod === "manual_transfer") {
        const formData = new FormData();
        formData.append("invoice_number", invoice.invoice_number);
        formData.append("payment_type", paymentType);
        formData.append("payment_method", "bank_transfer");
        formData.append("currency", currency);
        formData.append("photo", file as File);

        await api.post("/v1/payment/upload-proof/", formData, {
          headers: { "Content-Type": "multipart/form-data" }, signal,
        });
        if (signal?.aborted) return;
        toast.success("Bukti transfer berhasil diunggah. Menunggu verifikasi.");
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      if (signal?.aborted) return;
      toast.error(err.response?.data?.detail || err.response?.data?.message || "Terjadi kesalahan saat memproses pembayaran.");
    } finally {
      setLoading(false);
    }
  };

  if (!invoice) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Bayar Tagihan</DialogTitle>
          <DialogDescription>
            Pilih metode pembayaran untuk tagihan <strong>{invoice.invoice_number}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
              Tipe Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={paymentMethod === "cash" || invoice.status === "dp_paid" || !hasDp}
                onClick={() => setPaymentType("dp")}
                className={`px-3 py-2 border rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${paymentType === "dp" ? "border-[#7a1f1f] bg-rose-50 text-[#7a1f1f]" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {(invoice.total_amount - (invoice.remaining_amount ?? invoice.total_amount)) >= invoice.dp_amount ? "Sebagian" : "DP (Down Payment)"}
              </button>
              <button
                onClick={() => setPaymentType("full")}
                className={`px-3 py-2 border rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${paymentType === "full" ? "border-[#7a1f1f] bg-rose-50 text-[#7a1f1f]" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
              >
                Pelunasan
              </button>
            </div>
            <p className="text-sm text-gray-500 mt-2">
              Total yang harus dibayar: <strong>{invoiceMoney(invoice, amountToPay)}</strong>
            </p>
            {paymentMethod === "cash" && <p className="text-sm text-gray-500 mt-2">Pembayaran tunai hanya untuk pelunasan.</p>}
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={!allows("cash")}
                onClick={() => { setPaymentMethod("cash"); setPaymentType("full"); }}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 border rounded-lg text-sm font-medium transition-colors ${paymentMethod === "cash" ? "border-[#7a1f1f] bg-rose-50 text-[#7a1f1f]" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
              >
                <Banknote className="w-5 h-5" />
                <span className="text-xs">Cash</span>
              </button>
              <button
                disabled={!allows("manual_transfer")}
                onClick={() => setPaymentMethod("manual_transfer")}
                className={`flex flex-col items-center justify-center gap-1.5 p-3 border rounded-lg text-sm font-medium transition-colors ${paymentMethod === "manual_transfer" ? "border-[#7a1f1f] bg-rose-50 text-[#7a1f1f]" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
              >
                <FileCheck2 className="w-5 h-5" />
                <span className="text-xs text-center">Transfer<br />Manual</span>
              </button>
            </div>
          </div>

          {paymentMethod === "cash" && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                  Alamat Pembayaran/Penjemputan Cash (Wajib)
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  placeholder="Misal: Kantor Exit to Qatar, Jakarta"
                  value={cashAddress}
                  onChange={(e) => setCashAddress(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  placeholder="Misal: Diterima oleh Budi"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>
          )}

          {paymentMethod === "manual_transfer" && (
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">
                Bukti Transfer
              </label>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" className="border-[#7a1f1f] bg-rose-50 text-[#7a1f1f] relative cursor-pointer overflow-hidden">
                  <Upload className="w-4 h-4 mr-2" />
                  Pilih File
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </Button>
                {file && <span className="text-xs text-emerald-600 font-medium truncate max-w-[150px]">{file.name}</span>}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button className="bg-[#7a1f1f] hover:bg-[#651818] text-white" onClick={handleSubmit} disabled={loading}>
            {loading ? "Memproses..." : "Konfirmasi Pembayaran"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
