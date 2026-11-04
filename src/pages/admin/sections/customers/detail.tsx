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
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${entry.cls}`}>
        {entry.icon}
        {entry.label}
      </span>
    );
  }
  const map = type === "jamaah" ? STATUS_BADGE : PAYMENT_BADGE;
  const entry = map[key] ?? { cls: "bg-gray-100 text-gray-600 border border-gray-200", label: value || "—" };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${entry.cls}`}>
      {entry.label}
    </span>
  );
}

// ─── Section title

function SectionTitle({ children }: { children: React.ReactNode; }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="h-4 w-1 rounded-full bg-[#7a1f1f]" />
      <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">{children}</h2>
    </div>
  );
}

// ─── Info row inside a card

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode; }) {
  return (
    <div className="flex items-start justify-between py-3 border-b border-slate-100 last:border-0 gap-4">
      <div className="flex items-center gap-2 text-gray-500 text-sm shrink-0">
        <span className="text-[#7a1f1f] shrink-0">{icon}</span>
        {label}
      </div>
      <div className="font-semibold text-gray-900 text-sm text-right">{value || "—"}</div>
    </div>
  );
}

// ─── Photo card

function PhotoCard({ src, label, onPreview, onDownload }: { src?: string; label: string; onPreview: (src: string, label: string) => void; onDownload: (src: string, label: string) => void }) {
  if (!src) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 h-40 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-gray-400">
        <FileImage className="w-8 h-8 opacity-40" />
        <span className="text-xs">{label} belum diupload</span>
      </div>
    );
  }
  const fullSrc = resolveUrl(src);
  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm relative group bg-slate-900">
      <img src={fullSrc} alt={label} className="w-full h-44 object-cover group-hover:opacity-75 transition-opacity" />
      <div className="absolute inset-0 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
        <button
          type="button"
          onClick={() => onPreview(fullSrc, label)}
          className="p-2 bg-white rounded-full text-slate-800 hover:bg-slate-100 transition-colors shadow-lg"
          title="Lihat Detail"
        >
          <Eye className="w-4.5 h-4.5 text-blue-600" />
        </button>
        <button
          type="button"
          onClick={() => onDownload(fullSrc, label)}
          className="p-2 bg-white rounded-full text-slate-800 hover:bg-slate-100 transition-colors shadow-lg"
          title="Download Gambar"
        >
          <Download className="w-4.5 h-4.5 text-emerald-600" />
        </button>
      </div>
      <div className="text-xs text-center py-2 text-gray-500 bg-slate-50">{label}</div>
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
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [visaModalOpen, setVisaModalOpen] = useState(false);
  const [reasonAction, setReasonAction] = useState<"reject" | "cancel" | null>(null);
  const [actionReason, setActionReason] = useState("");
  const [submittingReason, setSubmittingReason] = useState(false);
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
    if (!m) return <span className="text-gray-400 italic font-normal text-xs">Belum dipilih</span>;
    if (m === "bayar_di_tempat" || m === "bayar_ditempat" || m.includes("tempat")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
          <Banknote className="w-3.5 h-3.5 text-amber-600" />
          Bayar di Tempat
        </span>
      );
    }
    if (m === "cash" || m === "cash_sar" || m.includes("tunai")) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <Banknote className="w-3.5 h-3.5 text-emerald-600" />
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
        <CreditCard className="w-3.5 h-3.5 text-gray-500" />
        {m.replace(/_/g, " ").toUpperCase()}
      </span>
    );
  };

  const avatarLetter = customer?.full_name?.charAt(0)?.toUpperCase() ?? "?";

  const closeReasonDialog = () => {
    if (submittingReason) return;
    setReasonAction(null);
    setActionReason("");
  };

  const submitReasonAction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = actionReason.trim();
    if (!id || !reason || !reasonAction || submittingReason) return;
    setSubmittingReason(true);
    try {
      await api.patch(`/v1/jamaah/${id}/${reasonAction === "reject" ? "reject" : "cancel"}/`, { reason });
      toast.success(reasonAction === "reject" ? "Jamaah berhasil ditolak. Notifikasi dikirim." : "Keberangkatan berhasil dibatalkan!");
      setReasonAction(null);
      setActionReason("");
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || (reasonAction === "reject" ? "Gagal menolak jamaah." : "Gagal membatalkan keberangkatan."));
    } finally {
      setSubmittingReason(false);
    }
  };

  return (
    <AdminLayout>
      <div className="container mx-auto py-8 max-w-5xl">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <Button
            size="sm"
            onClick={() => navigate("/admin/customers")}
            className="flex items-center gap-1.5 bg-slate-600 hover:bg-slate-700 text-white font-bold transition-all px-3 py-1.5 rounded-xl shadow-sm border border-transparent"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Daftar Jamaah
          </Button>
          
          <div className="flex flex-wrap items-center gap-2">
            {customer?.status?.toLowerCase() === "pending_approval" && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800"
                  onClick={async () => {
                    try {
                      await api.patch(`/v1/jamaah/${id}/approve/`);
                      toast.success(`${customer?.full_name || "Jamaah"} berhasil di-approve! Notifikasi dikirim.`);
                      setTimeout(() => {
                        window.location.reload();
                      }, 1000);
                    } catch (err: any) {
                      const msg = err?.response?.data?.detail ?? "Gagal approve jamaah.";
                      toast.error(msg);
                    }
                  }}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800"
                  onClick={() => setReasonAction("reject")}
                >
                  <XCircle className="w-4 h-4" />
                  Reject
                </Button>
              </>
            )}

            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800"
              onClick={async () => {
                if (!invoice?.invoice_number) {
                  toast.error("Invoice tidak ditemukan untuk jamaah ini.");
                  return;
                }
                const message = `Halo ${customer.full_name},\n\nBerikut adalah tagihan Anda untuk pendaftaran ${pkg?.name || "Layanan Kami"}:\nTotal Tagihan: Rp ${Number(invoice.total_amount).toLocaleString('id-ID')}\nStatus: ${invoice.status.replace("_", " ").toUpperCase()}\n\nSilakan klik tautan berikut untuk melihat detail dan membayar tagihan Anda:\n${window.location.origin}/package-payment/${invoice.invoice_number}\n\nTerima kasih.`;
                
                try {
                  await api.post("/v1/jamaah/broadcast-whatsapp/", {
                    jamaah_ids: [customer.id],
                    message,
                  });
                  toast.success("Invoice berhasil dikirim ke WhatsApp jamaah.");
                } catch (err: any) {
                  toast.error(err?.response?.data?.detail ?? "Gagal mengirim invoice WhatsApp.");
                }
              }}
            >
              <Send className="w-4 h-4" />
              Kirim Invoice WA
            </Button>

            {customer?.status?.toLowerCase() !== "cancelled" && customer?.status?.toLowerCase() !== "rejected" && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 border-red-200 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800"
                onClick={() => setReasonAction("cancel")}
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
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Memuat data jamaah...</div>
        ) : !customer ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">Data tidak ditemukan.</div>
        ) : (
          <div className="space-y-6">

            {/* ── Hero Card ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[#7a1f1f] to-[#9b2c2c] px-6 py-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Avatar */}
                  <div className="h-16 w-16 rounded-2xl bg-white/20 flex items-center justify-center text-white text-2xl font-bold shrink-0 border-2 border-white/30">
                    {avatarLetter}
                  </div>
                  <div className="flex-1">
                    <div className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-0.5">
                      Jamaah #{customer.id}
                    </div>
                    <h1 className="text-2xl md:text-3xl font-bold text-white">{customer.full_name}</h1>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {statusEntry && (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusEntry.cls}`}>
                          {statusEntry.label}
                        </span>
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
                    <div className="shrink-0">
                      <StatusPill type="payment" value={invoice.status} />
                    </div>
                  )}

                  {customer.flight_ticket ? (
                    <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2.5 bg-rose-50 text-[#7a1f1f] rounded-xl shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-gray-800 truncate">Tiket PP (Penerbangan)</span>
                          <span className="block text-[10px] text-emerald-600 font-bold uppercase tracking-wider mt-0.5">Sudah Diunggah</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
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
                          className="hidden"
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
                    <div className="flex items-center justify-between p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-slate-100 text-slate-400 rounded-xl shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="block text-sm font-bold text-gray-400">Tiket PP (Penerbangan)</span>
                          <span className="block text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-0.5">Belum Tersedia</span>
                        </div>
                      </div>
                      <div className="shrink-0">
                        <input
                          type="file"
                          accept="application/pdf"
                          id="upload-flight-ticket-input"
                          className="hidden"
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
              <div className={`grid grid-cols-2 ${customer?.service_type === "visa_only" ? "sm:grid-cols-2" : "sm:grid-cols-5"} divide-x divide-slate-100 border-t border-slate-100`}>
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
                  <div key={s.label} className="px-4 py-3">
                    <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">{s.label}</div>
                    <div className="text-sm font-bold text-gray-900 truncate mt-0.5">{s.value}</div>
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

            {/* ── Two-column grid ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* Left: Personal Info */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <SectionTitle>Data Pribadi</SectionTitle>
                <InfoRow icon={<User className="w-4 h-4" />} label="Nama Lengkap" value={customer.full_name} />
                <InfoRow icon={<User className="w-4 h-4" />} label="Jenis Kelamin" value={customer.gender === "male" ? "Laki-laki" : customer.gender === "female" ? "Perempuan" : customer.gender || "—"} />
                <InfoRow icon={<MapPin className="w-4 h-4" />} label="Tempat Lahir" value={customer.place_of_birth} />
                <InfoRow icon={<CalendarDays className="w-4 h-4" />} label="Tanggal Lahir" value={customer.date_of_birth ? new Date(customer.date_of_birth).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "—"} />
                <InfoRow icon={<Phone className="w-4 h-4" />} label="No. HP" value={customer.phone} />
                <InfoRow icon={<Mail className="w-4 h-4" />} label="Email" value={customer.email} />
                <InfoRow icon={<Globe className="w-4 h-4" />} label="Media Sosial" value={customer.social_media_link ? <a href={customer.social_media_link.startsWith("http") ? customer.social_media_link : `https://${customer.social_media_link}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{customer.social_media_link}</a> : "—"} />
                {customer.can_edit_data && (
                  <InfoRow icon={<ShieldCheck className="w-4 h-4" />} label="Akses Edit Mandiri" value={<span className="text-emerald-600 font-bold">🔓 Diizinkan (Open)</span>} />
                )}
              </div>

              {/* Right: Passport, Visa & Document Status */}
              <div className="space-y-4">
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
                         <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Status Visa</span>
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
                       <span className={customer.visa_days_remaining <= 14 ? "text-red-600 font-bold" : customer.visa_days_remaining <= 30 ? "text-amber-600 font-bold" : "text-emerald-600 font-bold"}>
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

                 {/* Address & Emergency */}
                 <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                   <SectionTitle>Alamat & Kontak Darurat</SectionTitle>
                   <InfoRow icon={<Phone className="w-4 h-4" />} label="Kontak Darurat (Indonesia)" value={customer.emergency_contact_indonesia} />
                 </div>

                {/* Check-in status */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                  <SectionTitle>Status Check-In</SectionTitle>
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${customer.is_checked_in ? "bg-emerald-100" : "bg-slate-100"}`}>
                          {customer.is_checked_in
                            ? <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            : <XCircle className="w-5 h-5 text-gray-400" />}
                        </div>
                        <div>
                          <div className={`font-semibold text-sm ${customer.is_checked_in ? "text-emerald-700" : "text-gray-500"}`}>
                            {customer.is_checked_in ? "Sudah Check-In" : "Belum Check-In"}
                          </div>
                          {customer.check_in_time && (
                            <div className="text-xs text-gray-400 mt-0.5">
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
                          <span className="block text-[10px] text-gray-400 font-semibold mt-0.5 truncate">Token: {customer.qr_token}</span>
                        </div>
                      </div>
                    ) : customer.status === "pending_approval" ? (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span><strong>Belum Approved:</strong> Approve jamaah terlebih dahulu di status pendaftaran untuk mengaktifkan QR Absensi.</span>
                      </div>
                    ) : (customer.invoice?.status !== "fully_paid" && customer.payment_status !== "fully_paid") ? (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span><strong>Pembayaran Belum Lunas:</strong> QR Code Absensi hanya aktif jika status pembayaran sudah LUNAS (Fully Paid).</span>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Package & Bus row ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Package */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <SectionTitle>Paket Perjalanan</SectionTitle>
                <div className="flex items-start gap-3 mb-4">
                  <div className="h-10 w-10 rounded-lg bg-[#7a1f1f]/10 flex items-center justify-center shrink-0">
                    <Luggage className="w-5 h-5 text-[#7a1f1f]" />
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800">{pkg.name ?? customer.package_name ?? "—"}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{pkg.group ?? "Reguler"} {customer.variant_name && <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200">{customer.variant_name}</span>}</div>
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
                          <div className="text-xs text-gray-400 mt-0.5">
                            {customer.seat_number ? `Kursi ${customer.seat_number}` : "Kursi belum di-assign"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-gray-400" />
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
                    <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                      <Bus className="w-8 h-8 opacity-30 mb-2" />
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
                  <div key={row.label} className="flex items-center justify-between px-5 py-3.5">
                    <div className="flex items-center gap-2 text-gray-500 text-sm">
                      <span className="text-[#7a1f1f]">{row.icon}</span>
                      {row.label}
                    </div>
                    <div className="font-semibold text-gray-900 text-sm text-right">{row.value}</div>
                  </div>
                ))}
              </div>
              {invoice.id && (
                <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex flex-col gap-3">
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
                          className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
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
                   <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                     <div className="flex items-center gap-3 min-w-0">
                       <div className="p-2.5 bg-rose-50 text-[#7a1f1f] rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div className="min-w-0">
                         <span className="block text-sm font-bold text-gray-800 truncate">E-Visa</span>
                         <span className="block text-[10px] text-emerald-600 font-bold uppercase tracking-wider mt-0.5">Sudah Diunggah</span>
                       </div>
                     </div>
                     <div className="flex items-center gap-2 shrink-0">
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
                   <div className="flex items-center justify-between p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 shadow-sm">
                     <div className="flex items-center gap-3">
                       <div className="p-2.5 bg-slate-100 text-slate-400 rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div>
                         <span className="block text-sm font-bold text-gray-400">E-Visa</span>
                         <span className="block text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-0.5">Belum Tersedia</span>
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
                   <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all">
                     <div className="flex items-center gap-3 min-w-0">
                       <div className="p-2.5 bg-rose-50 text-[#7a1f1f] rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div className="min-w-0">
                         <span className="block text-sm font-bold text-gray-800 truncate">Tiket Pesawat</span>
                         <span className="block text-[10px] text-emerald-600 font-bold uppercase tracking-wider mt-0.5">Sudah Diunggah</span>
                       </div>
                     </div>
                     <div className="flex items-center gap-2 shrink-0">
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
                         className="hidden"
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
                   <div className="flex items-center justify-between p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 shadow-sm">
                     <div className="flex items-center gap-3">
                       <div className="p-2.5 bg-slate-100 text-slate-400 rounded-xl shrink-0">
                         <FileText className="w-5 h-5" />
                       </div>
                       <div>
                         <span className="block text-sm font-bold text-gray-400">Tiket Pesawat</span>
                         <span className="block text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-0.5">Belum Tersedia</span>
                       </div>
                     </div>
                     <div className="shrink-0">
                       <input
                         type="file"
                         accept="application/pdf"
                         id="upload-ticket-input"
                         className="hidden"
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
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                className="flex-1 gap-2 bg-slate-600 hover:bg-slate-700 text-white font-bold transition-all shadow-sm"
                onClick={() => navigate("/admin/customers")}
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar Jamaah
              </Button>
              <Button
                className="flex-1 gap-2 bg-[#7a1f1f] hover:bg-[#651818] text-white"
                onClick={() => navigate(`/admin/customers/form?id=${id}`)}
              >
                <Pencil className="w-4 h-4" />
                Edit Data Jamaah
              </Button>
            </div>

          </div>
        )}

        <VerifyPaymentModal
          payment={selectedPayment}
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

        <Dialog open={reasonAction !== null} onOpenChange={(isOpen) => { if (!isOpen) closeReasonDialog(); }}>
          <DialogContent className="sm:max-w-md bg-white rounded-2xl p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-slate-900">
                {reasonAction === "reject" ? "Tolak pendaftaran jamaah?" : "Batalkan keberangkatan?"}
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-600 leading-relaxed">
                {reasonAction === "reject" ? "Berikan alasan penolakan untuk" : "Berikan alasan pembatalan keberangkatan untuk"} <strong>{customer?.full_name}</strong>.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submitReasonAction} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="admin-action-reason" className="block text-sm font-semibold text-slate-700">Alasan <span className="text-red-600">*</span></label>
                <textarea
                  id="admin-action-reason"
                  autoFocus
                  required
                  rows={3}
                  value={actionReason}
                  onChange={(event) => setActionReason(event.target.value)}
                  placeholder="Tulis alasan yang jelas untuk jamaah..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7a1f1f]/30"
                />
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button type="button" variant="outline" disabled={submittingReason} onClick={closeReasonDialog}>Kembali</Button>
                <Button type="submit" disabled={submittingReason || !actionReason.trim()} className="bg-red-700 hover:bg-red-800 text-white">
                  {submittingReason ? "Memproses..." : reasonAction === "reject" ? "Tolak Jamaah" : "Batalkan Keberangkatan"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Fullscreen Image Preview Lightbox */}
        {previewImg && (
          <div
            className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4"
            onClick={() => setPreviewImg(null)}
          >
            <div className="relative flex flex-col items-center gap-3 max-w-[92vw] max-h-[92vh]" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between w-full border-b border-white/10 pb-2">
                <span className="text-white/80 text-xs font-bold uppercase tracking-widest">{previewImg.label} — {customer?.full_name}</span>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    type="button"
                    onClick={() => downloadFile(previewImg.src, previewImg.label)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                    title="Download Gambar"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewImg(null)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-all"
                    title="Tutup"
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
            </div>
          </div>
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
  DialogFooter,
  DialogDescription,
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
      <DialogContent className="sm:max-w-[425px] bg-white rounded-2xl p-6">
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="text-lg font-bold text-slate-800">Perbarui Data Visa</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Status Visa</label>
            <div className="grid grid-cols-2 gap-2">
              {visaStatuses.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setVisaStatus(s.value)}
                  className={[
                    "px-2 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all text-left flex items-center justify-between",
                    visaStatus === s.value
                      ? `${s.color} border-transparent ring-2 ring-offset-1 ring-[#7a1f1f]`
                      : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300",
                  ].join(" ")}
                >
                  <span>{s.label}</span>
                  {visaStatus === s.value && <ShieldCheck className="w-3 h-3 text-[#7a1f1f]" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Dokumen Visa (PDF)</label>
            <div className="flex flex-col gap-2">
              {customer.visa_document && !visaFile && (
                <div className="text-xs text-slate-500 font-medium bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-center justify-between">
                  <span className="truncate">Dokumen saat ini tersedia</span>
                  <a href={resolveUrl(customer.visa_document)} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-bold">Lihat</a>
                </div>
              )}
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setVisaFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#7a1f1f]/5 file:text-[#7a1f1f] hover:file:bg-[#7a1f1f]/10 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Nomor Visa (Opsional)</label>
            <input
              type="text"
              value={visaNumber}
              onChange={(e) => setVisaNumber(e.target.value)}
              placeholder="Masukkan nomor visa..."
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-medium text-gray-400 block mb-1 font-semibold">Tanggal Mulai Berlaku *</label>
              <input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
            <div>
              <label className="text-[10px] font-medium text-gray-400 block mb-1 font-semibold">Durasi Visa (Hari) *</label>
              <input
                type="number"
                min="1"
                value={visaDays}
                onChange={(e) => setVisaDays(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#7a1f1f] focus:ring-1 focus:ring-[#7a1f1f]/20 font-medium bg-white"
                required
              />
            </div>
          </div>
          
          {departureDate && visaDays > 0 && (
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 flex justify-between items-center">
              <span className="text-xs font-medium text-gray-500">Tanggal Exp otomatis:</span>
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
          <Button onClick={handleSubmit} disabled={loading || !isValid} className="bg-[#7a1f1f] hover:bg-[#651818] text-white font-bold disabled:bg-gray-300 disabled:text-gray-500">
            {loading ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
