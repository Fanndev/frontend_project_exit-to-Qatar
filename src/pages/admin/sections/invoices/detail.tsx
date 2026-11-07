import AdminLayout from "../../../../layouts/AdminLayout";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../../../services/axios";
import { Button } from "../../../../components/ui/button";
import AdminPaymentModal from "./AdminPaymentModal";
import { RefundCreateDialog } from "../../../../components/RefundCreateDialog";
import VerifyPaymentModal from "../customers/VerifyPaymentModal";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../../components/ui/dialog";
import useInvoiceStore from "../../../../stores/invoiceStore";
import { invoiceMoney, invoicePaid } from "../../../../features/admin-finance/adminFinance";
import {
  ArrowLeft,
  ReceiptText,
  User,
  Luggage,
  CalendarClock,
  Wallet,
  BadgePercent,
  PlaneTakeoff,
  CircleX,
  CheckCircle2,
  Clock,
  Hash,
  CreditCard,
  Banknote,
  FileCheck2,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";
import { toast } from "react-toastify";

// ─── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
    bg: string;
    border: string;
    icon: React.ReactNode;
    desc: string;
  }
> = {
  pending: {
    label: "Pending",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    icon: <Clock className="w-4 h-4" />,
    desc: "Menunggu pembayaran dari jamaah.",
  },
  dp_paid: {
    label: "DP Terbayar",
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: <BadgePercent className="w-4 h-4" />,
    desc: "DP telah diterima. Menunggu pelunasan.",
  },
  fully_paid: {
    label: "Lunas",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    icon: <CheckCircle2 className="w-4 h-4" />,
    desc: "Pembayaran lunas. QR check-in aktif.",
  },
  cancelled: {
    label: "Dibatalkan",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    icon: <CircleX className="w-4 h-4" />,
    desc: "Tagihan telah dibatalkan.",
  },
  refunded: {
    label: "Refunded",
    color: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    icon: <RefreshCw className="w-4 h-4" />,
    desc: "Dana telah dikembalikan.",
  },
};

// ─── Sub-components ────────────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
      <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
        {children}
      </h2>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between py-3 border-b border-slate-100 last:border-0 gap-4">
      <div className="flex items-center gap-2 text-gray-500 text-sm shrink-0">
        <span className="text-[#7a1f1f] shrink-0">{icon}</span>
        {label}
      </div>
      <div className="font-semibold text-gray-900 text-sm text-right">
        {value || "—"}
      </div>
    </div>
  );
}

// ─── Payment method & status labels ────────────────────────────────────────────

const PAYMENT_STATUS_COLOR: Record<string, string> = {
  success: "text-emerald-700 bg-emerald-50 border-emerald-200",
  pending: "text-amber-700 bg-amber-50 border-amber-200",
  failed: "text-red-600 bg-red-50 border-red-200",
  expired: "text-gray-600 bg-gray-50 border-gray-200",
  refunded: "text-purple-700 bg-purple-50 border-purple-200",
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  xendit_qris: "QRIS Xendit",
  bank_transfer: "Transfer Bank",
  refund: "Refund",
};

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const cancelInvoice = useInvoiceStore((state) => state.cancelInvoice);

  const [invoice, setInvoice] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [blacklistModalOpen, setBlacklistModalOpen] = useState(false);
  const [blacklistReason, setBlacklistReason] = useState("");
  const [loadingBlacklist, setLoadingBlacklist] = useState(false);

  const handleBlacklist = async () => {
    if (!blacklistReason.trim()) {
      toast.error("Alasan blacklist wajib diisi");
      return;
    }
    setLoadingBlacklist(true);
    try {
      await api.post(`/v1/invoice/${id}/blacklist/`, { reason: blacklistReason });
      toast.success("Jamaah berhasil di-blacklist");
      setBlacklistModalOpen(false);
      setBlacklistReason("");
      fetchAll();
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Gagal melakukan blacklist");
    } finally {
      setLoadingBlacklist(false);
    }
  };

  const fetchAll = async () => {
    setLoading(true);
    api.get(`/v1/invoice/${id}/`)
      .then((invRes) => {
        setInvoice(invRes.data);
        const rawPh = invRes.data?.payment_histories;
        let phs = Array.isArray(rawPh) ? [...rawPh] : [];
        
        // Sembunyikan 'pending' jika sudah ada 'success' untuk tipe pembayaran yang sama (dp/full)
        // untuk membersihkan data lama yang mungkin duplikat sebelum guard ditambahkan
        const successTypes = new Set(phs.filter(p => p.status === 'success').map(p => p.payment_type));
        phs = phs.filter(p => {
           if (p.status === 'pending' && (p.payment_type === 'dp' || p.payment_type === 'full') && successTypes.has(p.payment_type)) {
               return false;
           }
           return true;
        });
        
        setPaymentHistory(phs);
      })
      .catch(() => setInvoice(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAll();
  }, [id]);

  const status = invoice?.status ?? "";
  const cfg = STATUS_CONFIG[status];
  const total = Number(invoice?.total_amount ?? 0);
  const dp = Number(invoice?.dp_amount ?? 0);
  const remaining = Number(invoice?.remaining_amount ?? 0);
  const paid = total - remaining;
  const paidExact = invoicePaid(invoice) ?? "—";
  const isPending = status === "pending";
  const isFullyPaid = status === "fully_paid";
  const pct = total > 0 ? Math.min(Math.round((paid / total) * 100), 100) : 0;
  const barColor =
    pct >= 100 ? "#10b981" : pct >= 50 ? "#3b82f6" : "#f59e0b";

  return (
    <AdminLayout>
      <div className="container mx-auto py-8 max-w-5xl">
        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate("/admin/invoices")}
            className="flex items-center gap-1.5 text-sm text-white hover:text-[#7a1f1f] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Tagihan
          </button>

          {invoice && invoice.jamaah && (
            <div className="flex items-center gap-2">
              {(status === "pending" || status === "dp_paid") && (
                <Button
                  size="sm"
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => setIsPaymentModalOpen(true)}
                >
                  <Wallet className="w-4 h-4" />
                  Bayar Tagihan
                </Button>
              )}
              <Button
                size="sm"
                className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
                onClick={() => navigate(`/admin/customers/${invoice.jamaah}`)}
              >
                <User className="w-4 h-4" />
                Lihat Jamaah
              </Button>
              <div
                role="button"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-md bg-[#7a1f1f] text-white hover:bg-[#651818] transition-colors cursor-pointer shadow-sm"
                onClick={() => setBlacklistModalOpen(true)}
              >
                <ShieldAlert className="w-4 h-4" />
                Blacklist
              </div>
            </div>
          )}
        </div>

        <AdminPaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          invoice={invoice}
          onSuccess={fetchAll}
        />

        <VerifyPaymentModal
          open={verifyOpen}
          onOpenChange={setVerifyOpen}
          payment={selectedPayment}
          invoiceNumber={invoice?.invoice_number}
          onDone={fetchAll}
        />

        <Dialog open={blacklistModalOpen} onOpenChange={setBlacklistModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Blacklist Jamaah</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-gray-500">
                Jamaah ini akan diblokir dari melakukan pendaftaran paket apapun. Status tagihan akan tetap ada, tapi jamaah akan dihapus dari bus/kursi.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alasan Blacklist <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={blacklistReason}
                  onChange={(e) => setBlacklistReason(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#7a1f1f] text-sm"
                  placeholder="Contoh: Terjadi manipulasi dokumen pendaftaran..."
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <div
                  role="button"
                  className="px-4 py-2 text-sm font-semibold rounded bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Batal
                </div>
              </DialogClose>
              <div
                role="button"
                onClick={handleBlacklist}
                className={`px-4 py-2 text-sm font-semibold rounded text-white transition-colors cursor-pointer ${loadingBlacklist ? 'bg-gray-400' : 'bg-[#7a1f1f] hover:bg-[#651818]'}`}
              >
                {loadingBlacklist ? "Memproses..." : "Konfirmasi Blacklist"}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── States ── */}
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
            Memuat data tagihan...
          </div>
        ) : !invoice ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-3">
            <ReceiptText className="w-10 h-10 opacity-30" />
            <p className="text-sm">Data tagihan tidak ditemukan.</p>
            <Button
              size="sm"
              onClick={() => navigate("/admin/invoices")}
            >
              Kembali ke Daftar
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* ── Hero Card ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div
                className={`px-6 py-6 ${isFullyPaid
                    ? "bg-gradient-to-r from-emerald-600 to-emerald-800"
                    : isPending
                      ? "bg-gradient-to-r from-amber-500 to-amber-700"
                      : status === "cancelled"
                        ? "bg-gradient-to-r from-red-600 to-red-800"
                        : status === "refunded"
                          ? "bg-gradient-to-r from-purple-600 to-purple-800"
                          : "bg-gradient-to-r from-blue-600 to-blue-800"
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-white/15 flex items-center justify-center shrink-0 border-2 border-white/20">
                      <ReceiptText className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-widest mb-0.5 text-white/60">
                        Nomor Tagihan
                      </div>
                      <h1 className="text-2xl font-bold text-white font-mono">
                        {invoice.invoice_number}
                      </h1>
                      <div className="text-sm text-white/60 mt-0.5">
                        {invoice.jamaah_name} · {invoice.package_name}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border ${cfg
                          ? "bg-white/10 text-white border-white/20"
                          : "bg-gray-100 text-gray-700 border-gray-200"
                        }`}
                    >
                      {cfg?.icon}
                      {cfg?.label ?? status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick stats strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-100">
                {[
                  { label: "Total", value: invoiceMoney(invoice, invoice.total_amount) },
                  { label: "Terbayar", value: invoiceMoney(invoice, paidExact) },
                  {
                    label: "Sisa",
                    value: invoiceMoney(invoice, invoice.remaining_amount),
                  },
                  { label: "Progress", value: `${pct}%` },
                ].map((s) => (
                  <div key={s.label} className="px-4 py-3">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                      {s.label}
                    </div>
                    <div className="text-sm font-bold text-gray-900 mt-0.5">
                      {s.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Two-column grid ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left: Informasi Jamaah & Paket */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <SectionTitle>Informasi Jamaah & Paket</SectionTitle>
                <InfoRow
                  icon={<User className="w-4 h-4" />}
                  label="Nama Jamaah"
                  value={
                    invoice.jamaah ? (
                      <button
                        onClick={() =>
                          navigate(`/admin/customers/${invoice.jamaah}`)
                        }
                        className="flex items-center gap-1 text-white hover:underline text-sm font-semibold"
                      >
                        {invoice.jamaah_name}
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    ) : (
                      invoice.jamaah_name
                    )
                  }
                />
                {invoice.jamaah_ktp && (
                  <InfoRow
                    icon={<CreditCard className="w-4 h-4" />}
                    label="No. KTP"
                    value={
                      <span className="font-mono text-xs">
                        {invoice.jamaah_ktp}
                      </span>
                    }
                  />
                )}
                <InfoRow
                  icon={<Luggage className="w-4 h-4" />}
                  label="Paket Perjalanan"
                  value={invoice.package_name}
                />
                {invoice.package_departure_date && (
                  <InfoRow
                    icon={<PlaneTakeoff className="w-4 h-4" />}
                    label="Tgl Keberangkatan"
                    value={new Date(
                      invoice.package_departure_date
                    ).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  />
                )}
                <InfoRow
                  icon={<CalendarClock className="w-4 h-4" />}
                  label="Tenggat Pembayaran"
                  value={
                    invoice.due_date
                      ? new Date(invoice.due_date).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })
                      : "—"
                  }
                />
              </div>

              {/* Right: Status Tagihan */}
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <SectionTitle>Status Tagihan</SectionTitle>
                  <div
                    className={`flex items-start gap-3 p-4 rounded-xl border ${cfg?.bg ?? "bg-gray-50"
                      } ${cfg?.border ?? "border-gray-200"}`}
                  >
                    <span
                      className={`${cfg?.color ?? "text-gray-600"
                        } mt-0.5 shrink-0`}
                    >
                      {cfg?.icon}
                    </span>
                    <div>
                      <div
                        className={`font-semibold text-sm ${cfg?.color ?? "text-gray-700"
                          }`}
                      >
                        {cfg?.label ?? status}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {cfg?.desc ?? "Status tidak diketahui."}
                      </div>
                    </div>
                  </div>

                  {invoice.jamaah && (
                    <button
                      onClick={() =>
                        navigate(`/admin/customers/${invoice.jamaah}`)
                      }
                      className="mt-4 w-full flex items-center justify-center gap-1.5 text-sm text-[#7a1f1f] font-medium border border-[#7a1f1f]/20 bg-[#7a1f1f]/5 rounded-xl py-2.5 hover:bg-[#7a1f1f]/10 transition-colors"
                    >
                      <User className="w-4 h-4" />
                      Lihat Profil Jamaah
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Invoice ID */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <SectionTitle>Identitas Invoice</SectionTitle>
                  <InfoRow
                    icon={<Hash className="w-4 h-4" />}
                    label="Nomor Tagihan"
                    value={
                      <span className="font-mono text-xs bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                        {invoice.invoice_number}
                      </span>
                    }
                  />
                  <InfoRow
                    icon={<CalendarClock className="w-4 h-4" />}
                    label="Dibuat Pada"
                    value={
                      invoice.created_at
                        ? new Date(invoice.created_at).toLocaleDateString(
                          "id-ID",
                          {
                            day: "2-digit",
                            month: "long",
                            year: "numeric",
                          }
                        )
                        : "—"
                    }
                  />
                </div>
              </div>
            </div>

            {/* ── Rincian Pembayaran (full-width) ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <SectionTitle>Rincian Pembayaran</SectionTitle>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                <div>
                  <InfoRow
                    icon={<Wallet className="w-4 h-4" />}
                    label="Total Tagihan"
                    value={
                      <span className="font-bold text-gray-900">
                        {invoiceMoney(invoice, invoice.total_amount)}
                      </span>
                    }
                  />
                  <InfoRow
                    icon={<BadgePercent className="w-4 h-4" />}
                    label="Nominal DP"
                    value={dp ? invoiceMoney(invoice, invoice.dp_amount) : "—"}
                  />
                </div>
                <div>
                  <InfoRow
                    icon={<Banknote className="w-4 h-4" />}
                    label="Sudah Dibayar"
                    value={
                      <span
                        className={
                          paid > 0 ? "text-emerald-600 font-bold" : ""
                        }
                      >
                        {invoiceMoney(invoice, paidExact)}
                      </span>
                    }
                  />
                  <InfoRow
                    icon={<FileCheck2 className="w-4 h-4" />}
                    label="Sisa Tagihan"
                    value={
                      <span
                        className={`font-bold ${remaining === 0 ? "text-emerald-600" : "text-red-500"
                          }`}
                      >
                        {invoiceMoney(invoice, invoice.remaining_amount)}
                      </span>
                    }
                  />
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-5 pt-4 border-t border-slate-100">
                <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                  <span>
                    Terbayar:{" "}
                    <strong className="text-gray-700">
                      {invoiceMoney(invoice, paidExact)}
                    </strong>
                  </span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, background: barColor }}
                  />
                </div>
                <div className="flex justify-between text-xs text-gray-400 mt-1.5">
                  <span>Total: {invoiceMoney(invoice, invoice.total_amount)}</span>
                  <span>
                    Sisa:{" "}
                    <span className="font-semibold text-red-500">
                      {invoiceMoney(invoice, invoice.remaining_amount)}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* ── Riwayat Pembayaran (full-width) ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
                  <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                    Riwayat Pembayaran
                  </h2>
                </div>
                <span className="text-xs text-gray-400">
                  {paymentHistory.length} transaksi
                </span>
              </div>

              {paymentHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <Banknote className="w-7 h-7 mb-2 opacity-30" />
                  <p className="text-xs">Belum ada riwayat pembayaran</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {paymentHistory.map((ph: any, i: number) => (
                    <div
                      key={ph.id ?? i}
                      className="px-5 py-3.5 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="font-semibold text-sm text-gray-800">
                          {invoiceMoney(ph, ph.amount)}
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${PAYMENT_STATUS_COLOR[ph.status] ??
                              "text-gray-600 bg-gray-50 border-gray-200"
                              }`}
                          >
                            {ph.status}
                          </span>
                          {ph.status === "pending" && (
                            <Button
                              size="sm"
                              className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white font-semibold py-0.5 px-2.5 rounded-lg"
                              onClick={() => {
                                setSelectedPayment(ph);
                                setVerifyOpen(true);
                              }}
                            >
                              Verifikasi
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>
                          {PAYMENT_METHOD_LABEL[ph.payment_method] ??
                            ph.payment_method}
                          {" · "}
                          {ph.payment_type === "dp"
                            ? "DP"
                            : ph.payment_type === "full"
                              ? "Lunas"
                              : ph.payment_type}
                        </span>
                        {ph.created_at && (
                          <span>
                            {new Date(ph.created_at).toLocaleDateString(
                              "id-ID",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </span>
                        )}
                      </div>
                      {ph.note && (
                        <div className="text-xs text-gray-400 mt-1 truncate">
                          {ph.note}
                        </div>
                      )}
                      {ph.transfer_proof && (
                        <div className="border-t border-slate-100 mt-2 pt-2 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              <img src={ph.transfer_proof} alt="Proof" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-[10px] text-gray-500 font-medium">Bukti Pembayaran</span>
                          </div>
                          <a
                            href={ph.transfer_proof}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7a1f1f] hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Lihat Gambar
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ── Footer Actions ── */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                className="flex-1 gap-2"
                onClick={() => navigate("/admin/invoices")}
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar
              </Button>
              {invoice && !["cancelled", "refunded"].includes(invoice.status) && (
                <Button
                  className="flex-1 gap-2 bg-purple-700 hover:bg-purple-800 text-white"
                  onClick={() => setRefundOpen(true)}
                >
                  <RefreshCw className="w-4 h-4" />
                  Ajukan Refund
                </Button>
              )}
              {isPending && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="destructive" className="flex-1 gap-2">
                      <CircleX className="w-4 h-4" />
                      Batalkan Tagihan
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="text-xl font-bold">
                        Batalkan Tagihan?
                      </DialogTitle>
                      <DialogDescription>
                        Tagihan{" "}
                        <span className="font-semibold text-gray-700">
                          "{invoice?.invoice_number}"
                        </span>{" "}
                        akan dibatalkan dan tidak bisa dikembalikan.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="border-t pt-3">
                      <DialogClose asChild>
                        <Button variant="outline">Tutup</Button>
                      </DialogClose>
                      <Button
                        variant="destructive"
                        onClick={async () => {
                          await cancelInvoice(Number(id!));
                          fetchAll();
                        }}
                      >
                        Ya, Batalkan
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>
        )}
      </div>

      <RefundCreateDialog
        open={refundOpen}
        onOpenChange={setRefundOpen}
        onSuccess={() => {
          fetchAll();
          navigate("/admin/refunds");
        }}
        initialInvoice={invoice}
      />
    </AdminLayout>
  );
}
