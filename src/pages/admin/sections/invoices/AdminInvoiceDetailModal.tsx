import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../../../../components/ui/dialog";
import { Button } from "../../../../components/ui/button";
import {
  ReceiptText,
  User,
  CreditCard,
  Luggage,
  PlaneTakeoff,
  Wallet,
  BadgePercent,
  Clock,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
  Hash,
  ExternalLink,
  Undo2,
  Image as ImageIcon,
} from "lucide-react";
import { formatRupiah } from "../../../../utils/formatRupiah";

interface PaymentHistoryItem {
  id: number | string;
  amount: number | string;
  payment_type: "dp" | "full" | "refund" | string;
  payment_method: string;
  status: "success" | "pending" | "failed" | "expired" | "refunded" | string;
  reference?: string | null;
  note?: string | null;
  transfer_proof?: string | null;
  verified_at?: string | null;
  created_at: string;
}

interface InvoiceDetail {
  id: number | string;
  invoice_number: string;
  jamaah_name: string;
  jamaah_ktp: string;
  package_name: string;
  package_departure_date?: string | null;
  total_amount: number | string;
  dp_amount?: number | string | null;
  remaining_amount: number | string;
  status: string;
  due_date?: string | null;
  payment_histories?: PaymentHistoryItem[];
}

interface AdminInvoiceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceDetail | null;
}

const INVOICE_STATUS_CONFIG: Record<
  string,
  { label: string; cls: string }
> = {
  pending: { label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  dp_paid: { label: "DP Terbayar", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  fully_paid: { label: "Lunas", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Dibatalkan", cls: "bg-red-50 text-red-600 border-red-200" },
  refunded: { label: "Refunded", cls: "bg-purple-50 text-purple-700 border-purple-200" },
};

const HISTORY_STATUS_CONFIG: Record<
  string,
  { label: string; cls: string }
> = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-800 border-amber-300" },
  success: { label: "Berhasil", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  failed: { label: "Gagal", cls: "bg-rose-100 text-rose-800 border-rose-300" },
  expired: { label: "Expired", cls: "bg-gray-100 text-gray-800 border-gray-300" },
  refunded: { label: "Refunded", cls: "bg-purple-100 text-purple-800 border-purple-300" },
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  midtrans_qris: "QRIS (Midtrans)",
  midtrans_va: "Virtual Account (Midtrans)",
  manual_qris: "QRIS Manual",
  bank_transfer: "Transfer Manual",
  cash: "Cash / Tunai",
  refund: "Refund",
};

export default function AdminInvoiceDetailModal({
  isOpen,
  onClose,
  invoice,
}: AdminInvoiceDetailModalProps) {
  if (!invoice) return null;

  const total = Number(invoice.total_amount);
  const dp = invoice.dp_amount ? Number(invoice.dp_amount) : 0;
  const remaining = Number(invoice.remaining_amount);
  const paid = total - remaining;

  const invStatusCfg = INVOICE_STATUS_CONFIG[invoice.status.toLowerCase()] ?? {
    label: invoice.status,
    cls: "bg-gray-50 text-gray-700 border-gray-200",
  };

  let filteredHistories = [...(invoice.payment_histories || [])];
  const successTypes = new Set(filteredHistories.filter((p) => p.status === 'success').map((p) => p.payment_type));
  filteredHistories = filteredHistories.filter((p) => {
    if (p.status === 'pending' && (p.payment_type === 'dp' || p.payment_type === 'full') && successTypes.has(p.payment_type)) {
      return false;
    }
    return true;
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b pb-4 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <ReceiptText className="w-5 h-5 text-[#7a1f1f]" />
                Detail Tagihan
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-500 mt-0.5">
                Rincian informasi invoice dan riwayat transaksi pembayaran.
              </DialogDescription>
            </div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${invStatusCfg.cls} self-start sm:self-center`}
            >
              {invStatusCfg.label}
            </span>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left Column: Info Ringkas Invoice (2/5 width) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b pb-1.5 mb-2">
                Informasi Tagihan
              </h3>

              {/* No Tagihan */}
              <div className="flex justify-between items-start text-xs border-b border-slate-100 pb-2">
                <span className="text-gray-500 font-medium flex items-center gap-1.5 shrink-0">
                  <Hash className="w-3.5 h-3.5 text-[#7a1f1f]" /> No. Tagihan
                </span>
                <span className="font-mono font-bold text-gray-900 bg-white border border-slate-200 px-2 py-0.5 rounded">
                  {invoice.invoice_number}
                </span>
              </div>

              {/* Nama Jamaah */}
              <div className="flex justify-between items-start text-xs border-b border-slate-100 pb-2">
                <span className="text-gray-500 font-medium flex items-center gap-1.5 shrink-0">
                  <User className="w-3.5 h-3.5 text-[#7a1f1f]" /> Jamaah
                </span>
                <div className="text-right">
                  <div className="font-semibold text-gray-900">{invoice.jamaah_name}</div>
                  <div className="text-[10px] text-gray-400 font-mono mt-0.5">KTP: {invoice.jamaah_ktp}</div>
                </div>
              </div>

              {/* Paket */}
              <div className="flex justify-between items-start text-xs border-b border-slate-100 pb-2">
                <span className="text-gray-500 font-medium flex items-center gap-1.5 shrink-0">
                  <Luggage className="w-3.5 h-3.5 text-[#7a1f1f]" /> Paket
                </span>
                <div className="text-right">
                  <div className="font-semibold text-gray-900">{invoice.package_name}</div>
                  {invoice.package_departure_date && (
                    <div className="text-[10px] text-gray-400 flex items-center gap-1 justify-end mt-0.5">
                      <PlaneTakeoff className="w-3 h-3" />
                      {new Date(invoice.package_departure_date).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Tenggat */}
              <div className="flex justify-between items-start text-xs pb-1">
                <span className="text-gray-500 font-medium flex items-center gap-1.5 shrink-0">
                  <CalendarClock className="w-3.5 h-3.5 text-[#7a1f1f]" /> Tenggat
                </span>
                <span className="font-semibold text-gray-700">
                  {invoice.due_date ? (
                    new Date(invoice.due_date).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>

            {/* Keuangan Ringkas */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b pb-1.5 mb-2">
                Status Keuangan
              </h3>
              
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-medium flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-slate-400" /> Total Tagihan
                </span>
                <span className="font-bold text-gray-900">{formatRupiah(total)}</span>
              </div>

              {dp > 0 && (
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500 font-medium flex items-center gap-1.5">
                    <BadgePercent className="w-3.5 h-3.5 text-slate-400" /> Nominal DP
                  </span>
                  <span className="font-semibold text-gray-700">{formatRupiah(dp)}</span>
                </div>
              )}

              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Terbayar
                </span>
                <span className="font-bold text-emerald-600">{formatRupiah(paid)}</span>
              </div>

              <div className="flex justify-between text-xs pt-1.5 border-t border-slate-100">
                <span className="text-gray-500 font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-red-500" /> Sisa Tagihan
                </span>
                <span className={`font-bold ${remaining === 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {formatRupiah(remaining)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Riwayat Pembayaran (3/5 width) */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2 border-b pb-2">
              <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
              Riwayat Transaksi Pembayaran
            </h3>

            {filteredHistories.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-xl py-12 px-4 text-center flex flex-col items-center justify-center text-gray-400">
                <Wallet className="w-8 h-8 mb-2 opacity-30 text-slate-500" />
                <p className="text-xs font-semibold text-gray-500">Belum ada riwayat pembayaran</p>
                <p className="text-[10px] text-gray-400 mt-1">Transaksi yang dikonfirmasi/gagal akan muncul di sini.</p>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[50vh] overflow-y-auto pr-1">
                {filteredHistories.map((ph) => {
                  const histStatus = HISTORY_STATUS_CONFIG[ph.status.toLowerCase()] ?? {
                    label: ph.status,
                    cls: "bg-gray-100 text-gray-800 border-gray-300",
                  };

                  return (
                    <div
                      key={ph.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-slate-300 transition-colors space-y-3"
                    >
                      {/* Header Transaksi */}
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-bold text-slate-800">
                          {formatRupiah(ph.amount)}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${histStatus.cls}`}
                        >
                          {histStatus.label}
                        </span>
                      </div>

                      {/* Info Detail */}
                      <div className="grid grid-cols-2 gap-y-2 text-xs text-gray-500 border-t border-dashed border-slate-100 pt-2.5">
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Tipe</span>
                          <span className="font-semibold text-slate-700">
                            {ph.payment_type === "dp" ? "DP (Down Payment)" : ph.payment_type === "full" ? "Pelunasan" : ph.payment_type}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Metode</span>
                          <span className="font-semibold text-slate-700">
                            {PAYMENT_METHOD_LABEL[ph.payment_method] ?? ph.payment_method}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Tgl Transaksi</span>
                          <span className="font-medium text-slate-600">
                            {new Date(ph.created_at).toLocaleDateString("id-ID", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        {ph.verified_at && (
                          <div>
                            <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Tgl Verifikasi</span>
                            <span className="font-medium text-slate-600">
                              {new Date(ph.verified_at).toLocaleDateString("id-ID", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        )}
                        {ph.reference && (
                          <div className="col-span-2">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Referensi / VA</span>
                            <span className="font-mono text-slate-700">{ph.reference}</span>
                          </div>
                        )}
                        {ph.note && (
                          <div className="col-span-2">
                            <span className="text-gray-400 block text-[10px] uppercase font-bold tracking-wider">Catatan</span>
                            <span className="text-slate-600 italic">"{ph.note}"</span>
                          </div>
                        )}
                      </div>

                      {/* Bukti Transfer */}
                      {ph.transfer_proof && (
                        <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2">
                            <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              <img src={ph.transfer_proof} alt="Proof Thumbnail" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[11px] text-gray-500 font-medium">Bukti Pembayaran</span>
                          </div>
                          <a
                            href={ph.transfer_proof}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7a1f1f] hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Lihat Gambar
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t pt-4 mt-2">
          <Button variant="outline" className="w-full sm:w-auto" onClick={onClose}>
            Tutup Detail
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
