import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import AdminLayout from "../../../../layouts/AdminLayout";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../../../services/axios";
import { downloadTicketImage } from "../../../../utils/ticketGenerator";
import { formatRupiah } from "../../../../utils/formatRupiah";
import { Button } from "../../../../components/ui/button";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Pencil,
  User,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  IdCard,
  Bus,
  Luggage,
  CreditCard,
  CalendarDays,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  QrCode,
  FileImage,
  Hash,
  Send,
  Globe,
  Eye,
  Download,
  X,
  FileText,
  Upload,
  AlertCircle,
  Banknote,
} from "lucide-react";
import VerifyPaymentModal from "./VerifyPaymentModal";
import { VisaHandoverPanel } from "../../../../features/feedback/VisaHandoverPanel";
import "./detail.css";

export const resolveUrl = (src: string) => {
  if (!src) return "";
  return src.startsWith("http")
    ? src
    : `${(import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/api\/?$/, "")}${src.startsWith("/") ? "" : "/"}${src}`;
};


// ─── Badge helpers

const STATUS_BADGE: Record<string, { cls: string; label: string }> = {
  active: { cls: "bg-emerald-100 text-emerald-800 border border-emerald-300", label: "Disetujui" },
  registered: { cls: "bg-emerald-100 text-emerald-800 border border-emerald-300", label: "Disetujui" },
  waiting_list: { cls: "bg-orange-100 text-orange-800 border border-orange-300", label: "Menunggu Persetujuan" },
  pending_approval: { cls: "bg-amber-100 text-amber-800 border border-amber-300", label: "Menunggu Persetujuan" },
  departed: { cls: "bg-emerald-100 text-emerald-800 border border-emerald-300", label: "Disetujui" },
  returned: { cls: "bg-emerald-100 text-emerald-800 border border-emerald-300", label: "Disetujui" },
  cancelled: { cls: "bg-red-100 text-red-800 border border-red-300", label: "Dibatalkan" },
  blacklist: { cls: "bg-red-100 text-red-800 border border-red-300", label: "Dibatalkan" },
  rejected: { cls: "bg-rose-100 text-rose-800 border border-rose-300", label: "Tidak Disetujui" },
  switched: { cls: "bg-orange-100 text-orange-800 border border-orange-300", label: "Menunggu Persetujuan" },
};

const PAYMENT_BADGE: Record<string, { cls: string; label: string }> = {
  fully_paid: { cls: "bg-emerald-100 text-emerald-800 border border-emerald-300", label: "Lunas" },
  dp_paid: { cls: "bg-blue-100 text-blue-800 border border-blue-300", label: "DP Dibayar" },
  pending: { cls: "bg-amber-100 text-amber-800 border border-amber-300", label: "Pending" },
  cancelled: { cls: "bg-red-100 text-red-800 border border-red-300", label: "Dibatalkan" },
  refunded: { cls: "bg-purple-100 text-purple-800 border border-purple-300", label: "Refund" },
};

const DOC_BADGE: Record<string, { cls: string; label: string; icon: React.ReactElement }> = {
  approved: { cls: "bg-emerald-100 text-emerald-700 border border-emerald-200", label: "Disetujui", icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  pending: { cls: "bg-amber-100 text-amber-700 border border-amber-200", label: "Menunggu", icon: <Clock className="w-3.5 h-3.5" /> },
  visa_form: { cls: "bg-blue-100 text-blue-700 border border-blue-200", label: "Pengisian Formulir", icon: <Clock className="w-3.5 h-3.5" /> },
  visa_payment: { cls: "bg-purple-100 text-purple-700 border border-purple-200", label: "Konfirmasi Pembayaran", icon: <Clock className="w-3.5 h-3.5" /> },
  visa_verification: { cls: "bg-indigo-100 text-indigo-700 border border-indigo-200", label: "Verifikasi Dokumen", icon: <Clock className="w-3.5 h-3.5" /> },
  visa_input: { cls: "bg-sky-100 text-sky-700 border border-sky-200", label: "Input Data ke Sistem", icon: <Clock className="w-3.5 h-3.5" /> },
  visa_processing: { cls: "bg-amber-100 text-amber-700 border border-amber-200", label: "Proses Pengajuan Visa", icon: <Clock className="w-3.5 h-3.5" /> },
  visa_issued: { cls: "bg-emerald-100 text-emerald-700 border border-emerald-200", label: "Visa Telah Terbit", icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
};

function StatusPill({ type, value, displayValue }: { type: "jamaah" | "payment" | "doc"; value: string; displayValue?: string }) {
  const key = value?.toLowerCase() ?? "";
  if (type === "doc") {
    const entry = DOC_BADGE[key] ?? { cls: "bg-gray-100 text-gray-600 border border-gray-200", label: displayValue || value || "—", icon: <span /> };
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-normal ${entry.cls}`}>
        {entry.icon}
        {entry.label}
      </span>
    );
  }
  const map = type === "jamaah" ? STATUS_BADGE : PAYMENT_BADGE;
  const entry = map[key] ?? { cls: "bg-gray-100 text-gray-600 border border-gray-200", label: value || "—" };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-normal ${entry.cls}`}>
      {entry.label}
    </span>
  );
}

// ─── Section title

function SectionTitle({ children }: { children: React.ReactNode; }) {
  return (
    <div className="mb-3">
      <h2 className="customer-detail-section-title text-sm font-semibold text-slate-800">{children}</h2>
    </div>
  );
}

// ─── Info row inside a card

function InfoRow({ label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode; }) {
  return (
    <div className="customer-detail-info-row py-2.5 border-b border-slate-100 last:border-0">
      <div className="text-slate-600 text-sm">
        {label}
      </div>
      <div className="customer-detail-value font-semibold text-gray-900 text-sm">{value || "—"}</div>
    </div>
  );
}

// ─── Photo card

function PhotoCard({ src, label, onPreview, onDownload }: { src?: string; label: string; onPreview: (src: string, label: string) => void; onDownload: (src: string, label: string) => void }) {
  if (!src) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 h-40 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-slate-600">
        <FileImage className="w-8 h-8 opacity-40" />
        <span className="text-xs">{label} belum diupload</span>
      </div>
    );
  }
  const fullSrc = resolveUrl(src);
  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
      <img src={fullSrc} alt={label} className="w-full h-44 object-cover" />
      <div className="flex flex-wrap items-center justify-center gap-3 py-2 bg-slate-50">
        <button
          type="button"
          onClick={() => onPreview(fullSrc, label)}
          className="p-2 bg-white rounded-full text-slate-800 hover:bg-slate-100 transition-colors shadow-lg"
          title="Lihat Detail"
          aria-label={`Lihat ${label}`}
        >
          <Eye className="w-4.5 h-4.5 text-blue-600" />
        </button>
        <button
          type="button"
          onClick={() => onDownload(fullSrc, label)}
          className="p-2 bg-white rounded-full text-slate-800 hover:bg-slate-100 transition-colors shadow-lg"
          title="Download Gambar"
          aria-label={`Unduh ${label}`}
        >
          <Download className="w-4.5 h-4.5 text-emerald-700" />
        </button>
      </div>
      <div className="text-xs text-center py-2 text-slate-600 bg-slate-50">{label}</div>
    </div>
  );
}

// ─── Main Page

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<any>(null);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [pendingAction, setPendingAction] = useState<"approve" | "reject" | "cancel" | "send_invoice" | "verify_hayya" | "undo_hayya" | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [visaModalOpen, setVisaModalOpen] = useState(false);
  const [previewImg, setPreviewImg] = useState<{ src: string; label: string } | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState<{ visa: boolean; ticket: boolean; flight_ticket: boolean }>({ visa: false, ticket: false, flight_ticket: false });

  const handleUploadDoc = async (docType: "visa" | "ticket" | "flight_ticket", file: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("File harus berupa PDF.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 10MB.");
      return;
    }

    setIsUploadingDoc((prev) => ({ ...prev, [docType]: true }));
    try {
      const fd = new FormData();
      let fieldName = "visa_document";
      if (docType === "ticket") fieldName = "ticket_document";
      if (docType === "flight_ticket") fieldName = "flight_ticket";
      
      fd.append(fieldName, file);
      await api.patch(`/v1/jamaah/${id}/`, fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      toast.success(`Berhasil mengunggah dokumen ${docType === "visa" ? "Visa" : docType === "ticket" ? "Tiket" : "Tiket PP"}.`);
      fetchData();
    } catch (err: any) {
      toast.error("Gagal mengunggah dokumen.");
      console.error(err);
    } finally {
      setIsUploadingDoc((prev) => ({ ...prev, [docType]: false }));
    }
  };

  const downloadFile = async (url: string, label: string) => {
    try {
      const res = await api.get(url, { responseType: "blob" });
      const blob = new Blob([res.data]);
      const href = window.URL.createObjectURL(blob);
      
      const fileExtension = url.split("?")[0].split(".").pop() || "jpg";
      const filename = `${label.replace(/\s+/g, "_")}_${customer?.full_name?.replace(/\s+/g, "_") || "jamaah"}.${fileExtension}`;
      
      const a = Object.assign(document.createElement("a"), { href, download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(href);
      toast.success(`${label} berhasil didownload!`);
    } catch {
      toast.error("Gagal mendownload file");
    }
  };

  const handleDownloadQR = () => {
    downloadTicketImage("admin-customer-qr-code", {
      fullName: customer?.full_name || "",
      packageName: customer?.package_name ?? (customer?.package && typeof customer.package === 'object' ? customer.package.name : "-"),
      passportNumber: customer?.passport_number || "-",
      busNumber: customer?.bus_number || null,
      seatNumber: customer?.seat_number || null,
    });
  };

  const fetchData = () => {
    setLoading(true);
    api.get(`/v1/jamaah/${id}`)
      .then((res) => {
        setCustomer(res.data);
        const invoiceData = res.data?.invoice;
        const rawPh = invoiceData?.payment_histories;
        setPaymentHistory(Array.isArray(rawPh) ? rawPh : []);
      })
      .catch(() => setCustomer(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  // Safely extract nested data
  const invoice = customer?.invoice ?? {};
  const pkg = customer?.package ?? {};
  const bus = customer?.bus ?? {};
  const statusEntry = STATUS_BADGE[customer?.status?.toLowerCase()] ?? null;
  const pendingDpNeedsVerification = invoice.status === "dp_paid"
    && Number(invoice.remaining_amount) === Number(invoice.total_amount)
    && paymentHistory.some((ph) => ph.status === "pending" && ph.payment_type === "dp")
    && !paymentHistory.some((ph) => ph.status === "success");

  const openAction = (action: "approve" | "reject" | "cancel" | "send_invoice" | "verify_hayya" | "undo_hayya") => {
    if (action === "send_invoice" && !invoice?.invoice_number) {
      toast.error("Invoice tidak ditemukan untuk jamaah ini.");
      return;
    }
    setActionReason("");
    setActionError("");
    setPendingAction(action);
  };

  const closeAction = () => {
    if (actionBusy) return;
    setPendingAction(null);
    setActionReason("");
    setActionError("");
  };

  const confirmAction = async () => {
    if (!pendingAction || actionBusy || !customer?.id) return;
    const reason = actionReason.trim();
    if (["reject", "cancel"].includes(pendingAction) && !reason) {
      setActionError("Alasan wajib diisi sebelum melanjutkan.");
      return;
    }
    setActionBusy(true);
    setActionError("");
    try {
      if (pendingAction === "approve") {
        await api.patch(`/v1/jamaah/${id}/approve/`);
        toast.success(`${customer.full_name} berhasil disetujui.`);
      } else if (pendingAction === "reject") {
        await api.patch(`/v1/jamaah/${id}/reject/`, { reason });
        toast.success("Jamaah berhasil ditolak.");
      } else if (pendingAction === "cancel") {
        const response = await api.patch(`/v1/jamaah/${id}/cancel/`, { reason });
        toast.success("Keberangkatan berhasil dibatalkan.");
        if (response.data?.cancelled?.refund_required) {
          toast.warn("Jamaah sudah membayar. Proses pengembalian dana melalui menu Refund.");
        }
      } else if (pendingAction === "verify_hayya" || pendingAction === "undo_hayya") {
        const verified = pendingAction === "verify_hayya";
        await api.patch(`/v1/jamaah/${id}/verify-hayya/`, { verified });
        toast.success(verified ? "Dokumen Hayya berhasil diverifikasi." : "Verifikasi Hayya berhasil dibatalkan.");
      } else {
        setSendingInvoice(true);
        const currency = invoice.currency === "SAR" ? "SAR" : "Rp";
        const amount = (value: unknown) => `${currency} ${Number(value ?? 0).toLocaleString("id-ID")}`;
        const message = [
          `Halo ${customer.full_name},`, "", "Berikut ringkasan invoice pendaftaran Anda:",
          `Nomor invoice: ${invoice.invoice_number}`,
          `Paket: ${pkg?.name || "Layanan Kami"}`,
          `Total tagihan: ${amount(invoice.total_amount)}`,
          `Sisa tagihan: ${amount(invoice.remaining_amount)}`,
          `Status: ${String(invoice.status || "pending").replaceAll("_", " ").toUpperCase()}`,
          "", "Silakan hubungi admin untuk bantuan pembayaran. Terima kasih.",
        ].join("\n");
        await api.post("/v1/jamaah/broadcast-whatsapp/", { ids: [customer.id], message });
        toast.success("Pengiriman ringkasan invoice dijadwalkan ke WhatsApp jamaah.");
      }
      setPendingAction(null);
      setActionReason("");
      fetchData();
    } catch (err: any) {
      const data = err?.response?.data;
      const detail = data?.detail ?? data?.reason ?? data?.message;
      setActionError(Array.isArray(detail) ? detail.join(" ") : typeof detail === "string" ? detail : "Tindakan gagal diproses. Periksa data dan coba lagi.");
    } finally {
      setSendingInvoice(false);
      setActionBusy(false);
    }
  };

  const paymentMethod = (
    customer?.payment_method ||
    (customer as any)?.pending_payment_method ||
    invoice?.payment_method ||
    (customer?.invoice as any)?.payment_method ||
    paymentHistory?.[paymentHistory.length - 1]?.payment_method ||
    ""
  ).toString().toLowerCase();

  const renderDetailPaymentMethod = (method: string) => {
    const m = (method || "").toLowerCase().trim();
    if (!m) return <span className="text-slate-600 italic font-normal text-xs">Belum dipilih</span>;
    if (m === "bayar_di_tempat" || m === "bayar_ditempat" || m.includes("tempat")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
          <Banknote className="w-3.5 h-3.5 text-amber-800" />
          Bayar di Tempat
        </span>
      );
    }
    if (m === "cash" || m === "cash_sar" || m.includes("tunai")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <Banknote className="w-3.5 h-3.5 text-emerald-700" />
          Cash (Tunai)
        </span>
      );
    }
    if (m.includes("transfer")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
          <CreditCard className="w-3.5 h-3.5 text-blue-600" />
          Transfer Bank
        </span>
      );
    }
    if (m.includes("qris")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
          <QrCode className="w-3.5 h-3.5 text-purple-600" />
          QRIS
        </span>
      );
    }
    if (m.includes("va") || m.includes("virtual")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
          <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
          Virtual Account
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-50 text-gray-700 border border-gray-200">
        <CreditCard className="w-3.5 h-3.5 text-slate-600" />
        {m.replace(/_/g, " ").toUpperCase()}
      </span>
    );
  };

  const avatarLetter = customer?.full_name?.charAt(0)?.toUpperCase() ?? "?";

  return (
    <AdminLayout>
      <div className="customer-detail container mx-auto py-1 max-w-5xl">

        {/* Header */}
        <div className="customer-detail-actions mb-6">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate("/admin/customers")}
            className="customer-detail-back gap-1.5 px-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Jamaah
          </Button>
          
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {customer?.status?.toLowerCase() === "pending_approval" && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800"
                  onClick={() => openAction("approve")}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800"
                  onClick={() => openAction("reject")}
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </Button>
              </>
            )}

            <Button
              size="sm"
              variant="outline"
              disabled={sendingInvoice}
              className="gap-1.5 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800"
              onClick={() => openAction("send_invoice")}
            >
              <Send className="w-4 h-4" />
              Kirim Invoice WA
            </Button>

            {customer?.status?.toLowerCase() !== "cancelled" && customer?.status?.toLowerCase() !== "rejected" && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800"
                onClick={() => openAction("cancel")}
              >
                <XCircle className="w-4 h-4" />
                Batalkan Keberangkatan
              </Button>
            )}
            
            <Button
              size="sm"
              className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white"
              onClick={() => navigate(`/admin/customers/form?id=${id}`)}
            >
              <Pencil className="w-4 h-4" />
              Edit Data
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64 text-slate-600 text-sm">Memuat data jamaah...</div>
        ) : !customer ? (
          <div className="flex items-center justify-center h-64 text-slate-600 text-sm">Data tidak ditemukan.</div>
        ) : (
          <div className="space-y-4">

            {/* ── Hero Card ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-[#7a1f1f] p-5">
                <div className="customer-detail-hero">
                  {/* Avatar */}
                  <div className="h-12 w-12 rounded-full bg-white/15 flex items-center justify-center text-white text-xl font-semibold shrink-0">
                    {avatarLetter}
                  </div>
                  <div className="min-w-0">
                    <div className="text-white/90 text-xs font-semibold uppercase tracking-widest mb-0.5">
                      Jamaah #{customer.id}
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white [overflow-wrap:anywhere]">{customer.full_name}</h1>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {statusEntry && (
                        <>
                          <span className="text-xs text-white">Pendaftaran</span>
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusEntry.cls}`}>
                            {statusEntry.label}
                          </span>
                        </>
                      )}
                      {customer.is_checked_in && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/30">
                          <CheckCircle2 className="w-3 h-3" /> Check-in
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Payment badge top right */}
                  {invoice.status && (
                    <div className="customer-detail-payment-status flex flex-wrap items-center gap-2">
                      <span className="text-xs text-white">Pembayaran</span>
                      <StatusPill type="payment" value={invoice.status} />
                    </div>
                  )}

                  {customer.flight_ticket ? (
                    <div className="customer-detail-document flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 bg-rose-50 text-[#7a1f1f] rounded-xl shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-gray-800 [overflow-wrap:anywhere]">Tiket PP (Penerbangan)</span>
                          <span className="block text-xs text-emerald-700 font-bold uppercase tracking-wider mt-0.5">Sudah Diunggah</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <a
                          href={resolveUrl(customer.flight_ticket)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-500" />
                          Lihat
                        </a>
                        <input
                          type="file"
                          accept="application/pdf"
                          id="reupload-flight-ticket-input"
                          disabled={isUploadingDoc.flight_ticket}
                          aria-label="Unggah Tiket PP"
                          className="sr-only customer-detail-file-input"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadDoc("flight_ticket", file);
                          }}
                        />
                        <label
                          htmlFor="reupload-flight-ticket-input"
                          className={`cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm ${isUploadingDoc.flight_ticket ? "opacity-50 pointer-events-none" : ""}`}
                        >
                          <Upload className="w-3.5 h-3.5 text-[#7a1f1f]" />
                          {isUploadingDoc.flight_ticket ? "..." : "Ganti"}
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="customer-detail-document flex items-center justify-between p-4 rounded-xl border border-dashed border-slate-200 bg-white shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="block text-sm font-bold text-slate-600">Tiket PP (Penerbangan)</span>
                          <span className="block text-xs text-rose-700 font-bold uppercase tracking-wider mt-0.5">Belum Tersedia</span>
                        </div>
                      </div>
                      <div className="shrink-0">
                        <input
                          type="file"
                          accept="application/pdf"
                          id="upload-flight-ticket-input"
                          disabled={isUploadingDoc.flight_ticket}
                          aria-label="Unggah Tiket PP"
                          className="sr-only customer-detail-file-input"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadDoc("flight_ticket", file);
                          }}
                        />
                        <label
                          htmlFor="upload-flight-ticket-input"
                          className={`cursor-pointer flex items-center gap-1.5 px-3.5 py-2 bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl text-xs font-bold transition-all shadow-sm ${isUploadingDoc.flight_ticket ? "opacity-50 pointer-events-none" : ""}`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {isUploadingDoc.flight_ticket ? "Uploading..." : "Upload Tiket PP"}
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick stats row */}
              <div className={`customer-detail-summary grid grid-cols-1 sm:grid-cols-2 ${customer?.service_type === "visa_only" ? "" : "lg:grid-cols-3 xl:grid-cols-5"} border-t border-slate-100`}>
                {[
                  { label: "Paket", value: (pkg.name ?? customer.package_name ?? "-") + (customer.variant_name ? ` (${customer.variant_name})` : "") },
                  ...(customer?.service_type !== "visa_only" ? [
                    {
                      label: "Tahapan Paket",
                      value: (() => {
                        const s = pkg.package_stage ?? customer.package_stage;
                        if (s === 'preparation') return "Persiapan";
                        if (s === 'data_verification') return "Verifikasi Data";
                        if (s === 'departure_preparation') return "Persiapan Keberangkatan";
                        if (s === 'in_journey') return "Sedang Dalam Perjalanan";
                        if (s === 'journey_completed') return "Perjalanan Telah Selesai";
                        return s || "—";
                      })()
                    }
                  ] : []),
                  { label: "No. Invoice", value: invoice.invoice_number ?? customer.invoice_number ?? "—" },
                  ...(customer?.service_type !== "visa_only" ? [
                    { label: "Bus", value: bus.bus_number ? `Bus ${bus.bus_number}` : "—" },
                    { label: "Kursi", value: customer.seat_number ? `Kursi ${customer.seat_number}` : "—" },
                  ] : []),
                ].map((s) => (
                  <div key={s.label} className="min-w-0 px-4 py-3 border-b border-slate-100">
                    <div className="text-xs text-slate-600 font-semibold uppercase tracking-wider">{s.label}</div>
                    <div className="text-sm font-bold text-gray-900 [overflow-wrap:anywhere] mt-1">{s.value}</div>
                  </div>
                ))}
              </div>
              
              {/* Approval Info Row */}
              {(customer.approved_at || customer.rejection_reason) && (
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 text-sm">
                  {customer.status?.toLowerCase() === "rejected" ? (
                    <div className="flex items-start gap-2 text-red-700">
                      <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold">Ditolak:</span> {customer.rejection_reason}
                      </div>
                    </div>
                  ) : customer.approved_at ? (
                    <div className="flex items-center gap-2 text-emerald-700">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <div>
                        <span className="font-semibold">Di-approve oleh:</span> {customer.approved_by_name || "Admin"} pada {new Date(customer.approved_at).toLocaleString("id-ID")}
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* Cards flow down each column, without reserving empty grid rows. */}
            <div className="customer-detail-data-grid">

              {/* Personal info */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <SectionTitle>Data Pribadi</SectionTitle>
                <InfoRow icon={<User className="w-4 h-4" />} label="Nama Lengkap" value={customer.full_name} />
                <InfoRow icon={<User className="w-4 h-4" />} label="Jenis Kelamin" value={customer.gender === "male" ? "Laki-laki" : customer.gender === "female" ? "Perempuan" : customer.gender || "—"} />
                <InfoRow icon={<MapPin className="w-4 h-4" />} label="Tempat Lahir" value={customer.place_of_birth} />
                <InfoRow icon={<CalendarDays className="w-4 h-4" />} label="Tanggal Lahir" value={customer.date_of_birth ? new Date(customer.date_of_birth).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "—"} />
                <InfoRow icon={<Phone className="w-4 h-4" />} label="No. HP" value={customer.phone} />
                <InfoRow icon={<Mail className="w-4 h-4" />} label="Email" value={customer.email} />
                <InfoRow icon={<Globe className="w-4 h-4" />} label="Media Sosial" value={customer.social_media_link ? <a href={customer.social_media_link.startsWith("http") ? customer.social_media_link : `https://${customer.social_media_link}`} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline [overflow-wrap:anywhere]">{customer.social_media_link}</a> : "—"} />
                {customer.can_edit_data && (
                  <InfoRow icon={<ShieldCheck className="w-4 h-4" />} label="Akses Edit Mandiri" value={<span className="text-emerald-700 font-bold">🔓 Diizinkan (Open)</span>} />
                )}
              </div>

                 {/* Passport Info */}
                 <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                   <SectionTitle>Data Paspor</SectionTitle>
                   <InfoRow icon={<IdCard className="w-4 h-4" />} label="No. Paspor" value={customer.passport_number} />
                 </div>

                 {/* Visa Info */}
                 <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                   <SectionTitle>Data Visa</SectionTitle>
                   <div className="flex flex-col gap-3 mb-3">
                     <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 flex flex-col gap-2">
                       <div className="flex items-center gap-2">
                         <ShieldCheck className="w-4 h-4 text-[#7a1f1f]" />
                         <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Status Visa</span>
                       </div>
                       <StatusPill type="doc" value={customer.visa_status ?? "pending"} displayValue={customer.visa_status_display} />
                     </div>
                   </div>
                   {customer.visa_number && (
                     <InfoRow icon={<IdCard className="w-4 h-4" />} label="No. Visa" value={customer.visa_number} />
                   )}
                   {customer.departure_date && (
                     <InfoRow icon={<CalendarDays className="w-4 h-4" />} label="Tanggal Mulai Berlaku" value={new Date(customer.departure_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} />
                   )}
                   {customer.visa_expiry_date && (
                     <InfoRow icon={<CalendarDays className="w-4 h-4" />} label="Visa Kedaluwarsa" value={new Date(customer.visa_expiry_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} />
                   )}
                   {customer.visa_days_remaining !== undefined && customer.visa_days_remaining !== null && (
                     <InfoRow icon={<Clock className="w-4 h-4" />} label="Sisa Masa Visa" value={
                       <span className={customer.visa_days_remaining <= 14 ? "text-red-700 font-bold" : customer.visa_days_remaining <= 30 ? "text-amber-800 font-bold" : "text-emerald-700 font-bold"}>
                         {customer.visa_days_remaining} hari
                       </span>
                     } />
                   )}
                   <div className="mt-4">
                     <Button
                       variant="outline"
                       size="sm"
                       className="w-full text-xs gap-1.5 border-[#7a1f1f] text-[#7a1f1f] hover:bg-[#7a1f1f]/5"
                       onClick={() => setVisaModalOpen(true)}
                     >
                       <Pencil className="w-3.5 h-3.5" />
                       Perbarui Data Visa
                     </Button>
                   </div>
                 </div>

                 {customer.service_type === 'full_package' && (
                   <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                     <SectionTitle>Verifikasi Dokumen Hayya</SectionTitle>
                     <p className="mt-2 text-sm leading-relaxed text-slate-600">Periksa dokumen dan checklist Hayya jamaah sebelum mencatat hasil verifikasi. Pengingat otomatis H-2 tidak menandai dokumen sebagai terverifikasi.</p>
                     <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                       <div>
                         <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${customer.hayya_verified_at ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
                           {customer.hayya_verified_at ? 'Hayya terverifikasi' : 'Hayya belum diverifikasi'}
                         </span>
                         {customer.hayya_verified_at && <p className="mt-2 text-xs text-slate-600">Dicatat pada {new Date(customer.hayya_verified_at).toLocaleString('id-ID')}</p>}
                       </div>
                       <Button
                         type="button"
                         variant={customer.hayya_verified_at ? 'outline' : 'default'}
                         className={customer.hayya_verified_at ? 'min-h-11 px-4' : 'min-h-11 bg-[#7a1f1f] px-4 text-white hover:bg-[#651818]'}
                         disabled={!['registered', 'manasik', 'active', 'departed'].includes(customer.status)}
                         onClick={() => openAction(customer.hayya_verified_at ? 'undo_hayya' : 'verify_hayya')}
                       >
                         <ShieldCheck className="mr-2 h-4 w-4" />
                         {customer.hayya_verified_at ? 'Batalkan Verifikasi' : 'Verifikasi Hayya'}
                       </Button>
                     </div>
                     {!['registered', 'manasik', 'active', 'departed'].includes(customer.status) && <p className="mt-2 text-xs text-amber-900">Setujui pendaftaran jamaah terlebih dahulu.</p>}
                   </div>
                 )}

                 {String(customer.id) === id && customer.service_type === 'visa_only' && (
                   <VisaHandoverPanel jamaah={customer} />
                 )}

                 {/* Address & Emergency */}
                 <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                   <SectionTitle>Alamat & Kontak Darurat</SectionTitle>
                   <InfoRow icon={<Phone className="w-4 h-4" />} label="Kontak Darurat (Indonesia)" value={customer.emergency_contact_indonesia} />
                 </div>

                {/* Check-in status */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <SectionTitle>Status Check-In</SectionTitle>
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${customer.is_checked_in ? "bg-emerald-100" : "bg-slate-100"}`}>
                          {customer.is_checked_in
                            ? <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                            : <XCircle className="w-5 h-5 text-slate-600" />}
                        </div>
                        <div>
                          <div className={`font-semibold text-sm ${customer.is_checked_in ? "text-emerald-700" : "text-slate-600"}`}>
                            {customer.is_checked_in ? "Sudah Check-In" : "Belum Check-In"}
                          </div>
                          {customer.check_in_time && (
                            <div className="text-xs text-slate-600 mt-0.5">
                              {new Date(customer.check_in_time).toLocaleString("id-ID")}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      {customer.qr_token &&
                      customer.status && ["registered", "active", "departed", "returned"].includes(customer.status.toLowerCase()) &&
                      (customer.invoice?.status === "fully_paid" || customer.payment_status === "fully_paid") && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleDownloadQR}
                          className="gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50 font-bold transition-all shadow-sm h-8"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download QR
                        </Button>
                      )}
                    </div>

                    {customer.qr_token &&
                    customer.status && ["registered", "active", "departed", "returned"].includes(customer.status.toLowerCase()) &&
                    (customer.invoice?.status === "fully_paid" || customer.payment_status === "fully_paid") ? (
                      <div className="flex items-center gap-4 bg-slate-50 rounded-xl p-3 border border-slate-100/60">
                        <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm shrink-0">
                          <QRCodeSVG
                             id="admin-customer-qr-code"
                             value={customer.qr_token}
                             size={70}
                             level="H"
                             includeMargin
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-gray-800">QR Code Absensi</span>
                          <span className="block text-xs text-slate-600 font-semibold mt-0.5 [overflow-wrap:anywhere]">Token: {customer.qr_token}</span>
                        </div>
                      </div>
                    ) : customer.status === "pending_approval" ? (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-800 shrink-0" />
                        <span><strong>Belum Approved:</strong> Approve jamaah terlebih dahulu di status pendaftaran untuk mengaktifkan QR Absensi.</span>
                      </div>
                    ) : (customer.invoice?.status !== "fully_paid" && customer.payment_status !== "fully_paid") ? (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-800 shrink-0" />
                        <span><strong>Pembayaran Belum Lunas:</strong> QR Code Absensi hanya aktif jika status pembayaran sudah LUNAS (Fully Paid).</span>
                      </div>
                    ) : null}
                  </div>
                </div>
              {/* Package */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <SectionTitle>Paket Perjalanan</SectionTitle>
                <div className="flex items-start gap-3 mb-4">
                  <div className="h-10 w-10 rounded-lg bg-[#7a1f1f]/10 flex items-center justify-center shrink-0">
                    <Luggage className="w-5 h-5 text-[#7a1f1f]" />
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800 [overflow-wrap:anywhere]">{pkg.name ?? customer.package_name ?? "—"}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{pkg.group ?? "Reguler"} {customer.variant_name && <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold bg-violet-50 text-violet-700 border border-violet-200">{customer.variant_name}</span>}</div>
                  </div>
                </div>
                {(pkg.departure_date ?? customer.package_departure_date) && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 mt-2">
                    <CalendarDays className="w-4 h-4 text-[#7a1f1f]" />
                    {new Date(pkg.departure_date ?? customer.package_departure_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                  </div>
                )}
                {(pkg.id ?? customer.package_id) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4 gap-1.5 w-full"
                    onClick={() => navigate(`/admin/services/${pkg.id ?? customer.package_id}`)}
                  >
                    <Luggage className="w-4 h-4" />
                    Lihat Detail Paket
                  </Button>
                )}
              </div>

              {/* Bus */}
              {customer?.service_type !== "visa_only" && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <SectionTitle>Penugasan Bus</SectionTitle>
                  {bus.bus_number || customer.bus ? (
                    <>
                      <div className="flex items-start gap-3 mb-4">
                        <div className="h-10 w-10 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                          <Bus className="w-5 h-5 text-indigo-600" />
                        </div>
                        <div>
                          <div className="font-semibold text-gray-800">Bus {bus.bus_number ?? "—"}</div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {customer.seat_number ? `Kursi ${customer.seat_number}` : "Kursi belum di-assign"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-slate-600" />
                        <span className="text-sm text-gray-600">Nomor Kursi:
                          <span className="font-semibold text-gray-800 ml-1">
                            {customer.seat_number ?? "—"}
                          </span>
                        </span>
                      </div>
                      {(bus.id ?? customer.bus) && (
                        <Button
                          size="sm"
                          className="mt-4 gap-1.5 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all shadow-sm"
                          onClick={() => navigate(`/admin/buses/${bus.id ?? customer.bus}`)}
                        >
                          <Bus className="w-4 h-4 text-white" />
                          Lihat Detail Bus
                        </Button>
                      )}
                    </>
                  ) : (
                    <div className="py-3 text-slate-600">
                      <p className="text-sm">Belum di-assign ke bus</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Invoice / Payment ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <SectionTitle>Tagihan & Pembayaran</SectionTitle>
              </div>
              <div className="divide-y divide-slate-100">
                {[
                  { icon: <Hash className="w-4 h-4" />, label: "No. Invoice", value: invoice.invoice_number ?? customer.invoice_number ?? "—" },
                  {
                    icon: <CreditCard className="w-4 h-4" />, label: "Status Pembayaran",
                    value: <StatusPill type="payment" value={invoice.status ?? customer.invoice_status ?? "pending"} />
                  },
                  {
                    icon: <Banknote className="w-4 h-4" />, label: "Metode Pembayaran",
                    value: renderDetailPaymentMethod(paymentMethod)
                  },
                  { icon: <CreditCard className="w-4 h-4" />, label: "Total Tagihan", value: invoice.total_amount ? formatRupiah(invoice.total_amount) : "—" },
                  { icon: <CreditCard className="w-4 h-4" />, label: "Nominal DP", value: invoice.dp_amount ? formatRupiah(invoice.dp_amount) : "—" },
                  { icon: <CreditCard className="w-4 h-4" />, label: "Sisa Pembayaran", value: invoice.remaining_amount ? formatRupiah(invoice.remaining_amount) : "—" },
                  {
                    icon: <CalendarDays className="w-4 h-4" />, label: "Jatuh Tempo",
                    value: invoice.due_date ? new Date(invoice.due_date).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "—"
                  },
                ].map((row) => (
                  <div key={row.label} className="customer-detail-info-row px-5 py-3.5">
                    <div className="flex items-center gap-2 text-slate-600 text-sm">
                      <span className="text-[#7a1f1f]">{row.icon}</span>
                      {row.label}
                    </div>
                    <div className="customer-detail-value font-semibold text-gray-900 text-sm">{row.value}</div>
                  </div>
                ))}
              </div>
              {invoice.id && (
                <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex flex-col gap-3">
                  {pendingDpNeedsVerification && (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                      Status invoice belum sesuai dengan bukti DP yang masih menunggu. Periksa bukti transfer, lalu verifikasi DP agar tagihan tersinkron.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      className="gap-1.5 bg-[#7a1f1f] hover:bg-[#651818] text-white font-bold transition-all shadow-sm"
                      onClick={() => navigate(`/admin/invoices/${invoice.id}`)}
                    >
                      <CreditCard className="w-4 h-4 text-white" />
                      Lihat Detail Invoice
                    </Button>
                    
                    {paymentHistory
                      .filter((ph) => ph.status === "pending" && (ph.payment_method === "bank_transfer" || ph.payment_method === "manual_qris" || ph.payment_method === "manual_transfer" || ph.payment_method === "cash"))
                      .map((ph) => (
                        <Button
                          key={ph.id}
                          size="sm"
                          className="gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                          onClick={() => {
                            setSelectedPayment(ph);
                            setVerifyOpen(true);
                          }}
                        >
                          <ShieldCheck className="w-4 h-4" />
                          Verifikasi {ph.payment_type === "dp" ? "DP" : "Lunas"}
                        </Button>
                      ))}
                  </div>
                </div>
              )}
            </div>

             {/* ── Identity Photos ── */}
             {(customer.ktp_photo || customer.passport_photo || customer.passport_photo_endorse) && (
               <div>
                 <SectionTitle>Foto Dokumen Identitas</SectionTitle>
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                   <PhotoCard src={customer.ktp_photo} label="Foto KTP" onPreview={(src, label) => setPreviewImg({ src, label })} onDownload={(src, label) => downloadFile(src, label)} />
                   <PhotoCard src={customer.passport_photo} label="Foto Paspor" onPreview={(src, label) => setPreviewImg({ src, label })} onDownload={(src, label) => downloadFile(src, label)} />
                   {customer.passport_photo_endorse && (
                     <PhotoCard src={customer.passport_photo_endorse} label="Endorse Paspor" onPreview={(src, label) => setPreviewImg({ src, label })} onDownload={(src, label) => downloadFile(src, label)} />
                   )}
                 </div>
               </div>
             )}

             {/* ── Travel Documents (Visa & Ticket) ── */}
             <div className="mt-6">
               <SectionTitle>Dokumen Perjalanan (Visa & Tiket)</SectionTitle>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 {customer.visa_document ? (
                   <div className="customer-detail-document flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                     <div className="flex items-center gap-3 min-w-0">
                       <div className="p-2.5 bg-rose-50 text-[#7a1f1f] rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div className="min-w-0">
                         <span className="block text-sm font-bold text-gray-800 [overflow-wrap:anywhere]">E-Visa</span>
                         <span className="block text-xs text-emerald-700 font-bold uppercase tracking-wider mt-0.5">Sudah Diunggah</span>
                       </div>
                     </div>
                     <div className="flex flex-wrap items-center gap-2 min-w-0">
                       <a
                         href={resolveUrl(customer.visa_document)}
                         target="_blank"
                         rel="noreferrer"
                         className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm"
                       >
                         <Eye className="w-3.5 h-3.5 text-blue-500" />
                         Lihat
                       </a>
                       <button
                         type="button"
                         onClick={() => setVisaModalOpen(true)}
                         className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                       >
                         <Upload className="w-3.5 h-3.5 text-[#7a1f1f]" />
                         Ganti
                       </button>
                     </div>
                   </div>
                 ) : (
                   <div className="customer-detail-document flex items-center justify-between p-4 rounded-xl border border-dashed border-slate-200 bg-white shadow-sm">
                     <div className="flex items-center gap-3">
                       <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div>
                         <span className="block text-sm font-bold text-slate-600">E-Visa</span>
                         <span className="block text-xs text-rose-700 font-bold uppercase tracking-wider mt-0.5">Belum Tersedia</span>
                       </div>
                     </div>
                     <div className="shrink-0">
                       <button
                         type="button"
                         onClick={() => setVisaModalOpen(true)}
                         className="flex items-center gap-1.5 px-3.5 py-2 bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                       >
                         <Upload className="w-3.5 h-3.5" />
                         Upload Visa
                       </button>
                     </div>
                   </div>
                 )}

                 {customer.ticket_document ? (
                   <div className="customer-detail-document flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                     <div className="flex items-center gap-3 min-w-0">
                       <div className="p-2.5 bg-rose-50 text-[#7a1f1f] rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div className="min-w-0">
                         <span className="block text-sm font-bold text-gray-800 [overflow-wrap:anywhere]">Tiket Pesawat</span>
                         <span className="block text-xs text-emerald-700 font-bold uppercase tracking-wider mt-0.5">Sudah Diunggah</span>
                       </div>
                     </div>
                     <div className="flex flex-wrap items-center gap-2 min-w-0">
                       <a
                         href={resolveUrl(customer.ticket_document)}
                         target="_blank"
                         rel="noreferrer"
                         className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm"
                       >
                         <Eye className="w-3.5 h-3.5 text-blue-500" />
                         Lihat
                       </a>
                       <input
                         type="file"
                         accept="application/pdf"
                         id="reupload-ticket-input"
                          disabled={isUploadingDoc.ticket}
                          aria-label="Unggah Tiket Pesawat"
                         className="sr-only customer-detail-file-input"
                         onChange={(e) => {
                           const file = e.target.files?.[0];
                           if (file) handleUploadDoc("ticket", file);
                         }}
                       />
                       <label
                         htmlFor="reupload-ticket-input"
                         className={`cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm ${isUploadingDoc.ticket ? "opacity-50 pointer-events-none" : ""}`}
                       >
                         <Upload className="w-3.5 h-3.5 text-[#7a1f1f]" />
                         {isUploadingDoc.ticket ? "..." : "Ganti"}
                       </label>
                     </div>
                   </div>
                 ) : (
                   <div className="customer-detail-document flex items-center justify-between p-4 rounded-xl border border-dashed border-slate-200 bg-white shadow-sm">
                     <div className="flex items-center gap-3">
                       <div className="p-2.5 bg-slate-100 text-slate-600 rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div>
                         <span className="block text-sm font-bold text-slate-600">Tiket Pesawat</span>
                         <span className="block text-xs text-rose-700 font-bold uppercase tracking-wider mt-0.5">Belum Tersedia</span>
                       </div>
                     </div>
                     <div className="shrink-0">
                       <input
                         type="file"
                         accept="application/pdf"
                         id="upload-ticket-input"
                          disabled={isUploadingDoc.ticket}
                          aria-label="Unggah Tiket Pesawat"
                         className="sr-only customer-detail-file-input"
                         onChange={(e) => {
                           const file = e.target.files?.[0];
                           if (file) handleUploadDoc("ticket", file);
                         }}
                       />
                       <label
                         htmlFor="upload-ticket-input"
                         className={`cursor-pointer flex items-center gap-1.5 px-3.5 py-2 bg-[#7a1f1f] hover:bg-[#651818] text-white rounded-xl text-xs font-bold transition-all shadow-sm ${isUploadingDoc.ticket ? "opacity-50 pointer-events-none" : ""}`}
                       >
                         <Upload className="w-3.5 h-3.5" />
                         {isUploadingDoc.ticket ? "Uploading..." : "Upload Tiket"}
                       </label>
                     </div>
                   </div>
                 )}
               </div>
             </div>

            {/* ── Footer ── */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <Button
                variant="outline"
                className="customer-detail-back gap-2 px-3"
                onClick={() => navigate("/admin/customers")}
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar Jamaah
              </Button>
              <Button
                className="gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white"
                onClick={() => navigate(`/admin/customers/form?id=${id}`)}
              >
                <Pencil className="w-4 h-4" />
                Edit Data Jamaah
              </Button>
            </div>

          </div>
        )}

        <Dialog open={!!pendingAction} onOpenChange={(open) => { if (!open) closeAction(); }}>
          <DialogContent className="customer-detail-dialog sm:max-w-md rounded-2xl bg-white p-5 sm:p-6">
            <DialogHeader className="border-b border-slate-100 pb-4 pr-6">
              <DialogTitle className="text-lg font-bold text-slate-900">
                {pendingAction === "approve" ? "Setujui pendaftaran jamaah?" : pendingAction === "reject" ? "Tolak pendaftaran jamaah?" : pendingAction === "cancel" ? "Batalkan keberangkatan?" : pendingAction === "verify_hayya" ? "Verifikasi dokumen Hayya?" : pendingAction === "undo_hayya" ? "Batalkan verifikasi Hayya?" : "Kirim ringkasan invoice?"}
              </DialogTitle>
              <DialogDescription className="leading-relaxed text-slate-600">
                {pendingAction === "approve" ? "Periksa identitas, dokumen, dan pembayaran sebelum menyetujui pendaftaran." : pendingAction === "reject" ? "Penolakan akan dicatat bersama alasan yang Anda berikan." : pendingAction === "cancel" ? "Keberangkatan jamaah akan dibatalkan dan alasan tersimpan dalam riwayat." : pendingAction === "verify_hayya" ? "Pastikan dokumen dan checklist Hayya telah diperiksa. Hasil ini akan tampil pada pelacakan jamaah." : pendingAction === "undo_hayya" ? "Status Hayya jamaah akan kembali menjadi belum diverifikasi pada halaman pelacakan." : "Ringkasan invoice akan dikirim ke nomor WhatsApp jamaah yang terdaftar."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-1">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                <p className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{customer?.full_name || "Jamaah"}</p>
                <p className="mt-1 text-xs text-slate-600 [overflow-wrap:anywhere]">{pkg?.name || "Paket belum tersedia"}</p>
                {pendingAction === "send_invoice" && <p className="mt-2 text-xs font-medium text-slate-700 [overflow-wrap:anywhere]">Invoice: {invoice?.invoice_number || "—"}</p>}
              </div>
              {(pendingAction === "reject" || pendingAction === "cancel") && (
                <div>
                  <label htmlFor="customer-action-reason" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    {pendingAction === "reject" ? "Alasan penolakan" : "Alasan pembatalan"} <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="customer-action-reason"
                    value={actionReason}
                    onChange={(event) => { setActionReason(event.target.value); setActionError(""); }}
                    rows={4}
                    disabled={actionBusy}
                    placeholder="Tuliskan alasan yang jelas untuk riwayat jamaah..."
                    className="w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#7a1f1f] focus:ring-2 focus:ring-[#7a1f1f]/15"
                  />
                </div>
              )}
              {pendingAction === "cancel" && ["dp_paid", "fully_paid"].includes(invoice?.status) && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">Pembayaran sudah tercatat. Setelah pembatalan, periksa proses pengembalian dana di menu Refund.</p>
              )}
              {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{actionError}</p>}
            </div>
            <DialogFooter className="-mx-5 -mb-5 mt-1 rounded-b-2xl border-t border-slate-100 bg-slate-50 p-4 sm:-mx-6 sm:-mb-6 sm:px-6">
              <Button type="button" variant="outline" onClick={closeAction} disabled={actionBusy}>Kembali</Button>
              <Button
                type="button"
                onClick={() => void confirmAction()}
                disabled={actionBusy || ((pendingAction === "reject" || pendingAction === "cancel") && !actionReason.trim())}
                className={pendingAction === "reject" || pendingAction === "cancel" ? "bg-red-700 text-white hover:bg-red-800" : "bg-[#7a1f1f] text-white hover:bg-[#651818]"}
              >
                {actionBusy ? "Memproses..." : pendingAction === "approve" ? "Setujui Jamaah" : pendingAction === "reject" ? "Tolak Jamaah" : pendingAction === "cancel" ? "Ya, Batalkan" : pendingAction === "verify_hayya" ? "Ya, Verifikasi Hayya" : pendingAction === "undo_hayya" ? "Ya, Batalkan Verifikasi" : "Kirim Invoice"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <VerifyPaymentModal
          contentClassName="customer-detail-dialog"
          payment={selectedPayment}
          invoiceNumber={invoice.invoice_number}
          open={verifyOpen}
          onOpenChange={setVerifyOpen}
          onDone={() => {
            fetchData();
          }}
        />

        {customer && (
          <UpdateVisaModal
            customer={customer}
            open={visaModalOpen}
            onOpenChange={setVisaModalOpen}
            onDone={fetchData}
          />
        )}

        {/* Fullscreen Image Preview Lightbox */}
        {previewImg && (
          <Dialog open onOpenChange={(open) => { if (!open) setPreviewImg(null); }}>
            <DialogContent showCloseButton={false} aria-describedby={undefined} className="customer-detail-dialog z-[100] bg-slate-950 flex flex-col items-center gap-3 sm:max-w-[92vw] max-h-[92dvh]">
              <div className="flex flex-wrap items-center justify-between gap-3 w-full border-b border-white/10 pb-2">
                <DialogTitle className="min-w-0 flex-1 text-white text-sm font-bold [overflow-wrap:anywhere]">{previewImg.label} — {customer?.full_name}</DialogTitle>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    type="button"
                    onClick={() => downloadFile(previewImg.src, previewImg.label)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                    title="Download Gambar"
                    aria-label={`Unduh ${previewImg.label}`}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewImg(null)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                    title="Tutup"
                    aria-label="Tutup pratinjau"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <img
                src={previewImg.src}
                alt={previewImg.label}
                className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
              />
            </DialogContent>
          </Dialog>
        )}
      </div>
    </AdminLayout>
  );
}

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../../../../components/ui/dialog";

interface UpdateVisaModalProps {
  customer: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

function UpdateVisaModal({ customer, open, onOpenChange, onDone }: UpdateVisaModalProps) {
  const [visaStatus, setVisaStatus] = useState<string>("visa_issued");
  const [visaNumber, setVisaNumber] = useState<string>(customer.visa_number ?? "");
  const [visaDays, setVisaDays] = useState<number>(90);
  const [departureDate, setDepartureDate] = useState<string>(customer.departure_date ?? new Date().toISOString().split('T')[0]);
  const [visaFile, setVisaFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setVisaStatus(
      customer.visa_status && customer.visa_status !== "pending" && customer.visa_status !== "form_filled"
        ? customer.visa_status
        : "visa_issued"
    );
    setVisaNumber(customer.visa_number ?? "");
    setDepartureDate(customer.departure_date ?? new Date().toISOString().split('T')[0]);
    setVisaFile(null);
    if (customer.departure_date && customer.visa_expiry_date) {
      const start = new Date(customer.departure_date);
      const end = new Date(customer.visa_expiry_date);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setVisaDays(diffDays || 90);
    } else {
      setVisaDays(90);
    }
  }, [customer.id, customer.departure_date, customer.visa_expiry_date, customer.visa_number, customer.visa_status, open]);

  const isVisaIssued = visaStatus === "visa_issued";
  const hasDoc = !!visaFile || !!customer.visa_document;
  const hasNum = !!visaNumber && !!visaNumber.trim();
  const hasDate = !!departureDate;
  const isValid = !isVisaIssued || (hasDoc && hasNum && hasDate);

  const missingFields = [];
  if (isVisaIssued) {
    if (!hasDoc) missingFields.push("Dokumen Visa belum diunggah (PDF)");
    if (!hasNum) missingFields.push("Nomor Visa belum diisi");
    if (!hasDate) missingFields.push("Tanggal Mulai Berlaku belum diisi");
  }

  const handleSubmit = async () => {
    if (!isValid) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("visa_status", visaStatus);
      if (visaNumber) fd.append("visa_number", visaNumber);
      
      if (departureDate) {
        fd.append("departure_date", departureDate);
        if (visaDays) {
          const start = new Date(departureDate);
          start.setDate(start.getDate() + Number(visaDays));
          fd.append("visa_expiry_date", start.toISOString().split('T')[0]);
        }
      }

      if (visaFile) {
        fd.append("visa_document", visaFile);
      }

      await api.patch(`/v1/jamaah/${customer.id}/`, fd, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      toast.success("Data visa berhasil diperbarui!");
      onDone();
      onOpenChange(false);
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || err.response?.data?.visa_status?.[0] || "Gagal memperbarui data visa.";
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const visaStatuses = [
    { value: "pending", label: "Menunggu", color: "bg-amber-100 text-amber-800 border-amber-300" },
    { value: "visa_issued", label: "Sudah Terbit", color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="customer-detail-dialog sm:max-w-[425px] bg-white rounded-2xl p-6">
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="text-lg font-bold text-slate-800">Perbarui Data Visa</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider block">Status Visa</label>
            <div className="grid grid-cols-2 gap-2">
              {visaStatuses.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={visaStatus === s.value}
                  onClick={() => setVisaStatus(s.value)}
                  className={[
                    "px-2 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all text-left flex items-center justify-between",
                    visaStatus === s.value
                      ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f]`
                      : "bg-gray-50 text-slate-600 border-gray-200 hover:border-gray-300",
                  ].join(" ")}
                >
                  <span>{s.label}</span>
                  {visaStatus === s.value && <ShieldCheck className="w-3 h-3 text-[#7a1f1f]" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="customer-visa-document" className="text-xs font-semibold text-slate-600 uppercase tracking-wider block">Dokumen Visa (PDF)</label>
            <div className="flex flex-col gap-2">
              {customer.visa_document && !visaFile && (
                <div className="text-xs text-slate-600 font-medium bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-center justify-between">
                  <span className="[overflow-wrap:anywhere]">Dokumen saat ini tersedia</span>
                  <a href={resolveUrl(customer.visa_document)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-bold">Lihat</a>
                </div>
              )}
              <input
                type="file"
                accept="application/pdf"
                id="customer-visa-document"
                onChange={(e) => setVisaFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="customer-visa-number" className="text-xs font-semibold text-slate-600 uppercase tracking-wider block">Nomor Visa (Opsional)</label>
            <input
              type="text"
              id="customer-visa-number"
              value={visaNumber}
              onChange={(e) => setVisaNumber(e.target.value)}
              placeholder="Masukkan nomor visa..."
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="customer-visa-departure" className="text-xs text-slate-600 block mb-1 font-semibold">Tanggal Mulai Berlaku *</label>
              <input
                type="date"
                id="customer-visa-departure"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
            <div>
              <label htmlFor="customer-visa-days" className="text-xs text-slate-600 block mb-1 font-semibold">Durasi Visa (Hari) *</label>
              <input
                type="number"
                min="1"
                id="customer-visa-days"
                value={visaDays}
                onChange={(e) => setVisaDays(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
          </div>
          
          {departureDate && visaDays > 0 && (
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 flex justify-between items-center">
              <span className="text-xs font-medium text-slate-600">Tanggal Exp otomatis:</span>
              <span className="text-xs font-bold text-gray-800">
                {(() => {
                  const start = new Date(departureDate);
                  start.setDate(start.getDate() + Number(visaDays));
                  return start.toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                  });
                })()}
              </span>
            </div>
          )}

          {isVisaIssued && !isValid && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs space-y-1">
              <span className="font-bold block mb-1">Persyaratan Visa Terbit belum lengkap:</span>
              <ul className="list-disc list-inside space-y-0.5">
                {missingFields.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter className="pt-2 border-t border-slate-100 gap-2">
          <Button onClick={() => onOpenChange(false)} disabled={loading} className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold">Batal</Button>
          <Button onClick={handleSubmit} disabled={loading || !isValid} className="bg-[#7a1f1f] hover:bg-[#651818] text-white font-bold disabled:bg-gray-300 disabled:text-slate-600">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
