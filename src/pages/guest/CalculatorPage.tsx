import React, { useState, useEffect } from "react";
import {
  Calendar,
  Timer,
  AlertCircle,
  ShieldCheck,
  HelpCircle,
  Search,
  FileText,
  CheckCircle2,
  ArrowLeft,
  User,
  Compass,
  CreditCard,
  Bus,
  Loader2,
  CheckCircle,
  Building2,
  Upload,
  Download,
  X,
  Ticket,
  Stamp,
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import DepartureChecklistPanel from "../../components/guest/DepartureChecklistPanel";
import type { ChecklistData } from "../../components/guest/DepartureChecklistPanel";
import useServiceStore from "../../stores/serviceStore";
import { useSettingsStore } from "../../stores/settingsStore";
import api, { publicApi, guestApi } from "../../services/axios";
import { useGuestSessionStore } from "../../stores/guestSessionStore";
import { downloadTicketImage } from "../../utils/ticketGenerator";
import { usePayment } from "../../hooks/usePayment";
import { toast } from "react-toastify";
import { QRCodeSVG } from "qrcode.react";

interface PackageCountdownData {
  package_id: number;
  package_name: string;
  departure_date: string;
  days_remaining: number;
  status: string;
  status_text: string;
}

interface GuestJamaahDetail {
  id: number;
  full_name: string;
  package_name: string | null;
  package_stage?: string | null;
  package_stage_display?: string | null;
  service_type: string;
  bus_number?: string | null;
  seat_number?: number | null;
  status?: string;
  status_display?: string;
  visa_status?: string;
  invoice_status: string | null;
  invoice_number: string | null;
  invoice_id: number | null;
  total_amount: number | string | null;
  dp_amount?: number | string | null;
  remaining_amount: number | string | null;
  qr_token?: string | null;
  is_checked_in?: boolean;
  check_in_time?: string | null;
  type?: "visa_only" | "full_package";
  visa_days_remaining?: number | null;
  visa_expiry_date?: string | null;
  can_edit_data?: boolean;
  passport_photo?: string | null;
  ktp_photo?: string | null;
  departure_date?: string | null;
  has_visa_document?: boolean;
  has_ticket_document?: boolean;
  visa_document?: string | null;
  ticket_document?: string | null;
  pending_payment_method?: string | null;
}

const INVOICE_STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  fully_paid: { label: "Lunas", color: "text-green-700", bg: "bg-green-100" },
  dp_paid: { label: "Bayar Sebagian (DP)", color: "text-yellow-700", bg: "bg-yellow-100" },
  pending: { label: "Belum Dibayar / Pending", color: "text-red-700", bg: "bg-red-100" },
  cancelled: { label: "Dibatalkan", color: "text-slate-700", bg: "bg-slate-100" },
  refunded: { label: "Refunded", color: "text-orange-700", bg: "bg-orange-100" },
};
const CalculatorPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"tracker" | "manual" | "package">("tracker");

  // --- Guest Session & Detail Jamaah State (R01–R05) ---
  const {
    sessionToken,
    registrations,
    selectedJamaahId,
    matchNik,
    selectRegistration,
    logout: storeLogout,
    clearSession,
  } = useGuestSessionStore();

  const [trackerNik, setTrackerNik] = useState<string>("");
  const [trackerData, setTrackerData] = useState<GuestJamaahDetail | null>(null);
  const [isLoadingTracker, setIsLoadingTracker] = useState<boolean>(false);
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showPhotoModal, setShowPhotoModal] = useState<boolean>(false);
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);
  const [editFormData, setEditFormData] = useState<any>({});
  const [editPassportPhoto, setEditPassportPhoto] = useState<File | null>(null);
  const [editKtpPhoto, setEditKtpPhoto] = useState<File | null>(null);

  // --- Departure Checklist State ---
  const [checklistData, setChecklistData] = useState<ChecklistData | null>(null);
  const [isLoadingChecklist, setIsLoadingChecklist] = useState<boolean>(false);

  // --- Download Loading States ---
  const [isDownloadingDoc, setIsDownloadingDoc] = useState<"visa" | "ticket" | null>(null);
  const [isDownloadingQR, setIsDownloadingQR] = useState<boolean>(false);
  const [downloadedDoc, setDownloadedDoc] = useState<"visa" | "ticket" | null>(null);
  const [downloadedQR, setDownloadedQR] = useState<boolean>(false);

  // --- Payment Form State ---
  const { uploadProof, loading: isUploadingPayment } = usePayment();
  const [showPaymentForm, setShowPaymentForm] = useState<boolean>(false);
  const [paymentType, setPaymentType] = useState<"dp" | "full" | "installment">("full");
  const [customInstallmentAmount, setCustomInstallmentAmount] = useState<string>("");
  const [paymentHistories, setPaymentHistories] = useState<any[]>([]);
  const [isLoadingHistories, setIsLoadingHistories] = useState<boolean>(false);
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [bankAccounts, setBankAccounts] = useState<Record<string, any>[]>([]);
  const [isLoadingBanks, setIsLoadingBanks] = useState<boolean>(false);

  const fetchPaymentHistories = async (jamaahId: number) => {
    setIsLoadingHistories(true);
    try {
      const response = await guestApi.post(`/v1/guest/payment-history/`, {
        jamaah_id: jamaahId,
      });
      const data = response.data?.results ?? response.data?.data ?? (Array.isArray(response.data) ? response.data : []);
      setPaymentHistories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch payment histories", err);
    } finally {
      setIsLoadingHistories(false);
    }
  };



  const fetchBankAccounts = async () => {
    setIsLoadingBanks(true);
    try {
      const response = await publicApi.get("/v1/payment/bank-accounts/");
      const data = response.data?.data ?? response.data?.results ?? (Array.isArray(response.data) ? response.data : []);
      setBankAccounts(Array.isArray(data) ? data : []);
    } catch {
      console.error("Failed to fetch bank accounts");
    } finally {
      setIsLoadingBanks(false);
    }
  };

  const handleUploadPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferProof) {
      toast.error("Silakan pilih file bukti transfer.");
      return;
    }
    if (!trackerData?.invoice_id) {
      toast.error("Data invoice tidak ditemukan.");
      return;
    }

    // Validasi amount untuk cicilan
    let parsedAmount: number | undefined;
    if (paymentType === "installment") {
      const rawAmount = parseFloat(customInstallmentAmount.replace(/[^0-9.]/g, ""));
      if (!customInstallmentAmount || isNaN(rawAmount) || rawAmount <= 0) {
        toast.error("Masukkan nominal cicilan yang valid.");
        return;
      }
      if (trackerData.remaining_amount && rawAmount > parseFloat(String(trackerData.remaining_amount))) {
        toast.error("Nominal cicilan melebihi sisa tagihan.");
        return;
      }
      parsedAmount = rawAmount;
    }

    try {
      await uploadProof({
        invoice_id: trackerData.invoice_id,
        invoice_number: trackerData.invoice_number ?? undefined,
        payment_type: paymentType,
        transfer_proof: transferProof,
        ...(parsedAmount !== undefined && { amount: parsedAmount }),
      });
      // Sembunyikan form dan kosongkan input setelah berhasil
      setShowPaymentForm(false);
      setTransferProof(null);
      setCustomInstallmentAmount("");
      toast.info("Pembayaran sedang diproses dan menunggu verifikasi admin.");
      // Refresh riwayat pembayaran
      if (trackerData.invoice_id) {
        fetchPaymentHistories(trackerData.invoice_id);
      }
    } catch {
      // Error handled by usePayment / paymentStore
    }
  };

  // --- Manual Calculator State ---
  const { settings, fetchSettings } = useSettingsStore();

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const defaultDuration = settings.visa_default_active_days ? parseInt(settings.visa_default_active_days, 10) : 90;

  const [departureDate, setDepartureDate] = useState<string>("");
  const [durationDays, setDurationDays] = useState<number>(defaultDuration);

  // Update durationDays if settings are loaded and it's still default
  useEffect(() => {
    if (settings.visa_default_active_days) {
      setDurationDays(parseInt(settings.visa_default_active_days, 10));
    }
  }, [settings.visa_default_active_days]);

  const [expiryDate, setExpiryDate] = useState<string>("");
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);
  const [status, setStatus] = useState<"aman" | "peringatan" | "bahaya" | "expired" | null>(null);
  const [percentRemaining, setPercentRemaining] = useState<number>(100);

  // --- Package Countdown State ---
  const { services, getAllData, isLoading: isLoadingServices } = useServiceStore();
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [packageCountdown, setPackageCountdown] = useState<PackageCountdownData | null>(null);
  const [isLoadingCountdown, setIsLoadingCountdown] = useState<boolean>(false);
  const [countdownError, setCountdownError] = useState<string | null>(null);

  // Load packages when switching to package tab
  useEffect(() => {
    if (activeTab === "package" && services.length === 0) {
      getAllData();
    }
  }, [activeTab, getAllData, services.length]);

  // Fetch package countdown when package is selected
  useEffect(() => {
    if (activeTab === "package" && selectedPackageId) {
      setIsLoadingCountdown(true);
      setCountdownError(null);
      publicApi.get(`/v1/paket/${selectedPackageId}/countdown/`)
        .then((res) => {
          if (res.data?.status && res.data?.data) {
            setPackageCountdown(res.data.data);
          } else {
            setCountdownError("Gagal memuat data hitung mundur.");
          }
        })
        .catch(() => {
          setCountdownError("Terjadi kesalahan saat menghubungi server.");
        })
        .finally(() => {
          setIsLoadingCountdown(false);
        });
    } else {
      setPackageCountdown(null);
    }
  }, [selectedPackageId, activeTab]);

  // Manual local calculation logic
  useEffect(() => {
    if (!departureDate) {
      setExpiryDate("");
      setDaysRemaining(null);
      setStatus(null);
      setPercentRemaining(100);
      return;
    }

    const depDate = new Date(departureDate);
    const expDate = new Date(depDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const yyyy = expDate.getFullYear();
    const mm = String(expDate.getMonth() + 1).padStart(2, '0');
    const dd = String(expDate.getDate()).padStart(2, '0');
    setExpiryDate(`${yyyy}-${mm}-${dd}`);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expDate.setHours(0, 0, 0, 0);

    const timeDiff = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    setDaysRemaining(diffDays);

    if (diffDays < 0) {
      setStatus("expired");
      setPercentRemaining(0);
    } else {
      const pct = Math.min(100, Math.max(0, (diffDays / durationDays) * 100));
      setPercentRemaining(pct);

      if (diffDays > 30) {
        setStatus("aman");
      } else if (diffDays >= 11) {
        setStatus("peringatan");
      } else {
        setStatus("bahaya");
      }
    }
  }, [departureDate, durationDays]);

  // Manual Status Styles Config
  const statusConfig = {
    aman: {
      label: "Aman",
      textColor: "text-emerald-600",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-200/50",
      ringColor: "#10b981",
      iconColor: "text-emerald-500",
      description: "Masa aktif visa Anda masih sangat panjang dan aman."
    },
    peringatan: {
      label: "Peringatan",
      textColor: "text-amber-600",
      bgColor: "bg-amber-50",
      borderColor: "border-amber-200/50",
      ringColor: "#f59e0b",
      iconColor: "text-amber-500",
      description: "Visa Anda mendekati 30 hari terakhir. Mulai persiapkan rencana exit."
    },
    bahaya: {
      label: "Kritis / Bahaya",
      textColor: "text-rose-600",
      bgColor: "bg-rose-50",
      borderColor: "border-rose-200/50",
      ringColor: "#f43f5e",
      iconColor: "text-rose-500",
      description: "Masa aktif kurang dari 10 hari! Segera lakukan proses keluar/exit."
    },
    expired: {
      label: "Expired / Lewat Batas",
      textColor: "text-slate-600",
      bgColor: "bg-slate-100",
      borderColor: "border-slate-300/50",
      ringColor: "#64748b",
      iconColor: "text-slate-500",
      description: "Visa Anda telah melewati masa aktif. Risiko overstay."
    }
  };

  const resetManual = () => {
    setDepartureDate("");
    setDurationDays(90);
    setExpiryDate("");
    setDaysRemaining(null);
    setStatus(null);
    setPercentRemaining(100);
  };

  const resetTracker = async () => {
    await storeLogout();
    setTrackerNik("");
    setTrackerData(null);
    setTrackerError(null);
    setShowPaymentForm(false);
    setTransferProof(null);
    setChecklistData(null);
    setPaymentHistories([]);
  };

  // --- Fetch Checklist Data (Memakai sesi guest aktif) ---
  const fetchChecklistData = async () => {
    setIsLoadingChecklist(true);
    try {
      const res = await guestApi.get(`/v1/guest/departure-checklist/`);
      if (res.data?.status && res.data?.data) {
        setChecklistData(res.data.data as ChecklistData);
      }
    } catch {
      // Checklist tidak tersedia untuk jamaah ini — tidak perlu error
    } finally {
      setIsLoadingChecklist(false);
    }
  };


  // Package Status Styles Config
  const packageStatusConfig: Record<string, typeof statusConfig.aman> = {
    aman: {
      label: "Aman",
      textColor: "text-emerald-600",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-200/50",
      ringColor: "#10b981",
      iconColor: "text-emerald-500",
      description: "Masa aktif visa untuk paket ini masih panjang dan berada dalam batas aman."
    },
    peringatan: {
      label: "Peringatan",
      textColor: "text-amber-600",
      bgColor: "bg-amber-50",
      borderColor: "border-amber-200/50",
      ringColor: "#f59e0b",
      iconColor: "text-amber-500",
      description: "Visa jemaah paket ini mendekati 30 hari terakhir. Mulai persiapkan rencana exit."
    },
    bahaya: {
      label: "Kritis / Bahaya",
      textColor: "text-rose-600",
      bgColor: "bg-rose-50",
      borderColor: "border-rose-200/50",
      ringColor: "#f43f5e",
      iconColor: "text-rose-500",
      description: "Masa aktif visa paket kurang dari 10 hari! Harap segera hubungi admin agensi."
    },
    expired: {
      label: "Expired / Lewat Batas",
      textColor: "text-slate-600",
      bgColor: "bg-slate-100",
      borderColor: "border-slate-300/50",
      ringColor: "#64748b",
      iconColor: "text-slate-500",
      description: `Visa paket ini telah melewati batas masa aktif ${defaultDuration} hari. Risiko overstay.`
    },
    waiting: {
      label: "Menunggu Keberangkatan",
      textColor: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200/50",
      ringColor: "#3b82f6",
      iconColor: "text-blue-500",
      description: "Paket belum berangkat. Hitung mundur visa dimulai setelah tanggal keberangkatan resmi."
    }
  };

  const currentConfig = status ? statusConfig[status] : null;

  // SVG Circular Progress Config
  const radius = 65;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentRemaining / 100) * circumference;

  // Muat detail privat jamaah berdasarkan ID pendaftaran yang dipilih
  const loadJamaahData = async (jamaahId: number) => {
    setIsLoadingTracker(true);
    setTrackerError(null);
    try {
      const response = await guestApi.post(`/v1/guest/jamaah-detail/`, {
        jamaah_id: jamaahId,
      });

      if (response.data?.type && response.data?.data) {
        const data = response.data.data;
        setTrackerData({
          ...data,
          type: response.data.type,
        });
        setEditFormData(data);
        fetchPaymentHistories(jamaahId);
        fetchChecklistData();
      } else {
        setTrackerError(response.data?.message || "Gagal memuat data tracker.");
      }
    } catch (err: any) {
      const error = err as { response?: { status?: number; data?: { message?: string, detail?: string } } };
      setTrackerError(
        error.response?.data?.message || error.response?.data?.detail ||
        "Terjadi kesalahan saat memuat data. Silakan coba beberapa saat lagi."
      );
    } finally {
      setIsLoadingTracker(false);
    }
  };

  // Handle Fetch Jamaah Detail by NIK (Pencocokan NIK sesuai Kontrak R01)
  const handleCheckVisa = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanNik = trackerNik.trim();
    if (!cleanNik) {
      setTrackerError("Nomor Induk Kependudukan (NIK) tidak boleh kosong.");
      return;
    }
    if (!/^\d{16}$/.test(cleanNik)) {
      setTrackerError("Nomor Induk Kependudukan (NIK) harus terdiri dari 16 digit angka.");
      return;
    }

    setIsLoadingTracker(true);
    setTrackerError(null);
    setTrackerData(null);

    const matchRes = await matchNik(cleanNik);
    if (!matchRes.success) {
      setTrackerError(matchRes.error || "Pemeriksaan data gagal. Silakan periksa kembali NIK Anda.");
      setIsLoadingTracker(false);
      return;
    }

    const regs = matchRes.data?.registrations || [];
    if (regs.length === 1) {
      // Jika tepat satu pendaftaran, langsung kunci pilihan dan muat detail
      const targetId = regs[0].jamaah_id;
      const selected = await selectRegistration(targetId);
      if (selected) {
        await loadJamaahData(targetId);
      } else {
        setTrackerError("Gagal memilih data pendaftaran.");
      }
    } else if (regs.length === 0) {
      setTrackerError("Tidak ada data pendaftaran aktif yang cocok dengan NIK ini.");
    }
    // Jika regs.length > 1, state registrations sudah terisi dan user akan melihat picker pendaftaran
    setIsLoadingTracker(false);
  };

  const handleSelectRegistration = async (jamaahId: number) => {
    const selected = await selectRegistration(jamaahId);
    if (selected) {
      await loadJamaahData(jamaahId);
    } else {
      toast.error("Gagal memilih pendaftaran.");
    }
  };

  const handleUpdateData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackerData?.id) return;
    setIsSavingEdit(true);
    try {
      const formData = new FormData();
      formData.append("jamaah_id", trackerData.id.toString());

      // Append allowed editable fields
      Object.keys(editFormData).forEach((key) => {
        if (editFormData[key] !== null && editFormData[key] !== undefined && key !== "id") {
          formData.append(key, editFormData[key]);
        }
      });

      // Append files if selected
      if (editPassportPhoto) {
        formData.append("passport_photo", editPassportPhoto);
      }
      if (editKtpPhoto) {
        formData.append("ktp_photo", editKtpPhoto);
      }

      const response = await guestApi.patch("/v1/guest/jamaah-detail/", formData);

      const { type, data, message } = response.data;
      if (data) {
        setTrackerData({
          ...data,
          type
        });
        setEditFormData(data);
        setEditPassportPhoto(null);
        setEditKtpPhoto(null);

        toast.success(message || "Data berhasil diperbarui.");
        setShowEditModal(false);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Terjadi kesalahan saat memperbarui data.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDownloadDoc = async (docType: "visa" | "ticket") => {
    if (!trackerData?.id) return;
    setIsDownloadingDoc(docType);
    setDownloadedDoc(null);
    try {
      const response = await guestApi.post(
        `/v1/jamaah/guest-download-document/`,
        {
          jamaah_id: trackerData.id,
          doc_type: docType,
        },
        { responseType: "blob" }
      );
      
      // Cegah error JSON backend diunduh sebagai file dokumen
      if (
        response.data.type === "application/json" ||
        (response.data instanceof Blob && response.data.type.includes("json"))
      ) {
        const text = await response.data.text();
        let errMsg = "Dokumen belum tersedia atau tidak dapat diunduh.";
        try {
          const parsed = JSON.parse(text);
          errMsg = parsed.message || errMsg;
        } catch {}
        toast.error(errMsg);
        return;
      }

      let filename = `${docType}_document.pdf`; // fallback default
      const disposition = response.headers['content-disposition'];
      if (disposition && disposition.indexOf('filename=') !== -1) {
        const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, '');
        }
      }

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadedDoc(docType);
      setTimeout(() => setDownloadedDoc(null), 2500);
    } catch (err) {
      console.error(err);
      toast.error("Gagal mengunduh dokumen. Pastikan dokumen sudah diunggah oleh admin.");
    } finally {
      setIsDownloadingDoc(null);
    }
  };

  const handleDownloadQR = async () => {
    setIsDownloadingQR(true);
    setDownloadedQR(false);
    try {
      await downloadTicketImage("guest-qr-code", {
        fullName: trackerData?.full_name || "",
        packageName: trackerData?.package_name || "-",
        passportNumber: (trackerData as any)?.passport_number || "-",
        busNumber: trackerData?.bus_number || null,
        seatNumber: trackerData?.seat_number || null,
      });
      setDownloadedQR(true);
      setTimeout(() => setDownloadedQR(false), 2500);
    } catch {
      // Error already handled via toast in downloadTicketImage
    } finally {
      setIsDownloadingQR(false);
    }
  };



  // Render Results Helper to avoid nested JSX ternaries
  const renderResults = () => {
    if (activeTab === "manual") {
      if (!departureDate) {
        return (
          <div className="text-center p-8 space-y-4">
            <div className="w-16 h-16 bg-gray-50 border border-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
              <HelpCircle size={28} strokeWidth={1.5} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">Hasil Menunggu</h3>
              <p className="text-xs text-gray-400 font-light max-w-xs mx-auto leading-relaxed">
                Silakan isi Tanggal Keberangkatan di kolom kiri untuk melihat hitung mundur visa Anda.
              </p>
            </div>
          </div>
        );
      }

      return (
        <div className="w-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
          <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="80" cy="80" r={radius} className="stroke-gray-100" strokeWidth={strokeWidth} fill="transparent" />
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke={currentConfig?.ringColor || "#8A1538"}
                strokeWidth={strokeWidth}
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-gray-900 tracking-tight leading-none">
                {daysRemaining !== null ? (daysRemaining < 0 ? 0 : daysRemaining) : 0}
              </span>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mt-1">Hari Tersisa</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tanggal Expiry (Batas Akhir)</span>
              <span className="text-2xl font-bold text-gray-900">
                {expiryDate ? new Date(expiryDate).toLocaleDateString('id-ID', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                }) : "-"}
              </span>
            </div>

            {currentConfig && (
              <div className={`mx-auto max-w-sm rounded-2xl p-4 border ${currentConfig.bgColor} ${currentConfig.borderColor} ${currentConfig.textColor} transition-all`}>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <AlertCircle size={16} className={currentConfig.iconColor} />
                  <span className="text-xs font-bold uppercase tracking-wider">{currentConfig.label}</span>
                </div>
                <p className="text-[11px] font-light leading-relaxed">{currentConfig.description}</p>
              </div>
            )}
          </div>
        </div>
      );
    } else {
      // Package Tab
      if (isLoadingCountdown) {
        return (
          <div className="text-center p-8 space-y-3">
            <div className="w-10 h-10 border-4 border-[#8A1538] border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-gray-400">Menghitung mundur keberangkatan...</p>
          </div>
        );
      }

      if (countdownError) {
        return (
          <div className="text-center p-8 space-y-4 text-rose-600">
            <AlertCircle size={40} className="mx-auto" />
            <p className="text-xs font-bold">{countdownError}</p>
          </div>
        );
      }

      if (!packageCountdown) {
        return (
          <div className="text-center p-8 space-y-4">
            <div className="w-16 h-16 bg-gray-50 border border-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
              <HelpCircle size={28} strokeWidth={1.5} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-gray-900">Pilih Paket</h3>
              <p className="text-xs text-gray-400 font-light max-w-xs mx-auto leading-relaxed">
                Silakan pilih salah satu paket keberangkatan aktif di kolom kiri.
              </p>
            </div>
          </div>
        );
      }

      // Calculate Visa Countdown (departure_date + defaultDuration days)
      const depDate = new Date(packageCountdown.departure_date);
      depDate.setHours(0, 0, 0, 0);

      const expDate = new Date(depDate.getTime() + defaultDuration * 24 * 60 * 60 * 1000);
      expDate.setHours(0, 0, 0, 0);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let visaRemaining = defaultDuration;
      let visaStatusKey: "waiting" | "aman" | "peringatan" | "bahaya" | "expired" = "waiting";

      if (today >= depDate) {
        const diffTime = expDate.getTime() - today.getTime();
        visaRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (visaRemaining < 0) {
          visaStatusKey = "expired";
        } else if (visaRemaining > 30) {
          visaStatusKey = "aman";
        } else if (visaRemaining >= 11) {
          visaStatusKey = "peringatan";
        } else {
          visaStatusKey = "bahaya";
        }
      } else {
        visaStatusKey = "waiting";
      }

      const displayRemaining = visaRemaining < 0 ? 0 : visaRemaining;
      const progressPercent = Math.min(100, Math.max(0, (displayRemaining / 90) * 100));
      const packageConfig = packageStatusConfig[visaStatusKey] || packageStatusConfig.waiting;
      const strokeOffset = circumference - (progressPercent / 100) * circumference;

      return (
        <div className="w-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
          <div className="space-y-1 bg-gray-50 rounded-2xl p-4 border border-gray-100/50">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
              Paket Keberangkatan
            </span>
            <div className="text-base font-bold text-gray-900">{packageCountdown.package_name}</div>
            <div className="text-xs text-gray-500">
              🛫 Tanggal Keberangkatan: {depDate.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>

          <div className="relative w-40 h-40 mx-auto flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="80" cy="80" r={radius} className="stroke-gray-100" strokeWidth={strokeWidth} fill="transparent" />
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke={packageConfig.ringColor}
                strokeWidth={strokeWidth}
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-gray-900 tracking-tight leading-none">
                {displayRemaining}
              </span>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mt-1">Hari Tersisa</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Wajib keluar sebelum tanggal (Batas Akhir)</span>
              <span className="text-base font-bold text-gray-900">
                {expDate.toLocaleDateString('id-ID', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                })}
              </span>
            </div>

            <div className={`mx-auto max-w-sm rounded-2xl p-4 border ${packageConfig.bgColor} ${packageConfig.borderColor} ${packageConfig.textColor} transition-all`}>
              <div className="flex items-center justify-center gap-2 mb-1">
                <AlertCircle size={16} className={packageConfig.iconColor} />
                <span className="text-xs font-bold uppercase tracking-wider">{packageConfig.label}</span>
              </div>
              <p className="text-[11px] font-light leading-relaxed">{packageConfig.description}</p>
            </div>
          </div>
        </div>
      );
    }
  };



  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#8A1538] font-sans selection:bg-[#8A1538] selection:text-white pb-32 lg:pb-24">
      {/* Navigation */}
      <Navbar activeKey="calculator" />

      {/* --- HEADER SECTION --- */}
      <section className="relative w-full pt-24 pb-24 lg:pt-40 lg:pb-36 bg-[#8A1538] rounded-b-[40px] lg:rounded-b-[80px] overflow-hidden shadow-xl shadow-[#8A1538]/10 shrink-0">
        <div className="absolute inset-0 z-0 flex items-center justify-center opacity-10">
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="Logo Watermark"
            className="w-auto h-[80%] object-contain pointer-events-none"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538] to-transparent z-0"></div>

        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 drop-shadow-md">
            Misykat Utility
          </h2>
          <h1 className="text-[32px] lg:text-[56px] font-black text-white leading-[1.1]">
            {activeTab === "tracker" ? "Cek Pendaftaran & Visa" : "Kalkulator & Countdown"} <br />
            <span className="text-[#D4AF37]">{activeTab === "tracker" ? "Status & Countdown Resmi" : "Masa Aktif"}</span>
          </h1>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-4xl mx-auto px-6 -mt-10 relative z-20">

        {/* TAB SWITCHER */}
        <div className="flex justify-center mb-8">
          <div className="bg-white border border-gray-100 rounded-full p-1.5 shadow-md flex flex-wrap justify-center gap-1">
            <button
              onClick={() => {
                setActiveTab("tracker");
                resetTracker();
              }}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${activeTab === "tracker"
                ? "bg-[#8A1538] text-white shadow-sm"
                : "text-gray-300 hover:text-[#8A1538]"
                }`}
            >
              Cek Pendaftaran & Visa
            </button>
            <button
              onClick={() => {
                setActiveTab("manual");
                resetManual();
              }}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${activeTab === "manual"
                ? "bg-[#8A1538] text-white shadow-sm"
                : "text-gray-300 hover:text-[#8A1538]"
                }`}
            >
              Hitung Mandiri (Visa)
            </button>
            <button
              onClick={() => setActiveTab("package")}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${activeTab === "package"
                ? "bg-[#8A1538] text-white shadow-sm"
                : "text-gray-300 hover:text-[#8A1538]"
                }`}
            >
              Keberangkatan Paket
            </button>
          </div>
        </div>

        {/* TAB 1: DETAIL & TRACKER JAMAAH */}
        {activeTab === "tracker" && (
          <div className="max-w-4xl mx-auto bg-white border border-gray-100 rounded-3xl p-6 lg:p-10 shadow-[0_20px_50px_-15px_rgba(138,21,56,0.08)]">
            {/* INITIAL STATE & SEARCH FORM */}
            {!trackerData && !isLoadingTracker && registrations.length <= 1 && (
              <form onSubmit={handleCheckVisa} className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-[#8A1538]/5 rounded-2xl flex items-center justify-center mx-auto text-[#8A1538]">
                    <Search size={26} strokeWidth={2} />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">Cek Pendaftaran & Visa Anda</h2>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto font-light leading-relaxed">
                    Masukkan 16 digit NIK yang Anda gunakan saat mendaftar untuk melihat status pembayaran, keberangkatan, dan dokumen Anda.
                  </p>
                </div>

                <div className="space-y-4 max-w-xl mx-auto">
                  <div className="relative">
                    <FileText size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={16}
                      placeholder="16 Digit NIK (Nomor Induk Kependudukan)"
                      className="w-full bg-gray-50 border border-gray-200/60 rounded-2xl py-4 pl-12 pr-4 outline-none focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] text-sm font-semibold tracking-wide text-gray-900 transition-all placeholder:text-gray-400"
                      value={trackerNik}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 16);
                        setTrackerNik(val);
                        if (trackerError) setTrackerError(null);
                      }}
                    />
                  </div>

                  {trackerError && (
                    <div className="bg-rose-50 border border-rose-100 rounded-xl p-3.5 flex gap-3 text-rose-600 animate-in fade-in duration-200">
                      <AlertCircle size={18} className="shrink-0 mt-0.5" />
                      <p className="text-xs font-semibold leading-relaxed">{trackerError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoadingTracker || trackerNik.length !== 16}
                    className="w-full bg-[#8A1538] hover:bg-[#720e2a] text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-[#8A1538]/10 hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>{isLoadingTracker ? "Memverifikasi NIK..." : "Cek Detail Jamaah"}</span>
                  </button>

                  <p className="text-[11px] text-gray-400 text-center font-light leading-relaxed max-w-xs mx-auto">
                    Kerahasiaan data Anda terlindungi. Sesi Anda hanya tersimpan selama halaman aktif.
                  </p>
                </div>
              </form>
            )}

            {/* MULTI REGISTRATION PICKER */}
            {!trackerData && !isLoadingTracker && registrations.length > 1 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-xl mx-auto">
                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-[#8A1538]/5 rounded-2xl flex items-center justify-center mx-auto text-[#8A1538]">
                    <User size={26} strokeWidth={2} />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">Pilih Pendaftaran</h2>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto font-light leading-relaxed">
                    Ditemukan {registrations.length} data pendaftaran terhubung dengan NIK ini. Silakan pilih salah satu untuk melihat rincian.
                  </p>
                </div>

                <div className="space-y-3">
                  {registrations.map((reg: any) => (
                    <div
                      key={reg.id}
                      onClick={() => handleSelectRegistration(reg.id)}
                      className="p-4 rounded-2xl border border-gray-100 hover:border-[#8A1538]/40 hover:bg-[#8A1538]/[0.02] transition-all cursor-pointer shadow-sm flex items-center justify-between group"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-gray-900">
                            {reg.package_name || (reg.service_type === "visa_only" ? "Layanan Visa Only" : "Paket Keberangkatan")}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 uppercase">
                            {reg.status_display || reg.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400">
                          {reg.departure_date ? `Keberangkatan: ${reg.departure_date}` : "Belum ada tanggal keberangkatan"}
                          {reg.service_type_display ? ` • ${reg.service_type_display}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="px-4 py-2 rounded-xl bg-[#8A1538] text-white text-xs font-bold group-hover:bg-[#720e2a] transition-colors shrink-0"
                      >
                        Lihat Data
                      </button>
                    </div>
                  ))}
                </div>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={resetTracker}
                    className="text-xs text-gray-400 hover:text-rose-600 font-semibold transition-colors"
                  >
                    Ganti NIK / Keluar Sesi
                  </button>
                </div>
              </div>
            )}

            {/* SKELETON LOADING STATE */}
            {isLoadingTracker && (
              <div className="space-y-8 animate-pulse max-w-xl mx-auto">
                <div className="border-b border-gray-100 pb-5 space-y-2">
                  <div className="h-4 bg-gray-200 rounded-md w-1/3"></div>
                  <div className="h-7 bg-gray-200 rounded-md w-2/3"></div>
                  <div className="h-4 bg-gray-200 rounded-md w-1/2"></div>
                </div>
                <div className="h-32 bg-gray-200 rounded-2xl w-full"></div>
              </div>
            )}

            {/* SUCCESS STATE - DETAIL JAMAAH */}
            {trackerData && !isLoadingTracker && (
              <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                {/* ── Countdown Banner ── */}
                {(() => {
                  // CASE 1: Sudah berangkat — tampilkan countdown masa aktif visa
                  if (trackerData.visa_expiry_date) {
                    const isExpired = trackerData.visa_days_remaining !== undefined && trackerData.visa_days_remaining !== null && trackerData.visa_days_remaining <= 0;
                    const isWarning = !isExpired && trackerData.visa_days_remaining !== null && trackerData.visa_days_remaining !== undefined && trackerData.visa_days_remaining <= 15;
                    const colorSet = isExpired
                      ? { wrap: "bg-rose-50 border-rose-100 text-rose-800", icon: "bg-rose-100/80 text-rose-600" }
                      : isWarning
                        ? { wrap: "bg-amber-50 border-amber-100 text-amber-800", icon: "bg-amber-100/80 text-amber-600" }
                        : { wrap: "bg-emerald-50 border-emerald-100 text-emerald-800", icon: "bg-emerald-100/80 text-emerald-600" };
                    return (
                      <div className={`rounded-3xl p-5 border flex flex-col md:flex-row items-center justify-between gap-4 mb-2 shadow-sm ${colorSet.wrap}`}>
                        <div className="flex items-center gap-3.5">
                          <div className={`p-3 rounded-2xl shrink-0 ${colorSet.icon}`}><Timer size={24} /></div>
                          <div>
                            <h4 className="text-sm font-black uppercase tracking-wider">Countdown Masa Aktif Visa</h4>
                            <p className="text-xs font-semibold opacity-85 mt-0.5">
                              {isExpired
                                ? `Visa Anda telah kedaluwarsa pada ${new Date(trackerData.visa_expiry_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
                                : `Berlaku hingga ${new Date(trackerData.visa_expiry_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`
                              }
                            </p>
                          </div>
                        </div>
                        <div className="text-center md:text-right">
                          {isExpired ? (
                            <span className="inline-flex px-4 py-2 bg-rose-600 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-sm">Kedaluwarsa (Overstay!)</span>
                          ) : (
                            <div className="flex flex-col items-center md:items-end">
                              <span className="text-3xl font-black tracking-tight">{trackerData.visa_days_remaining}</span>
                              <span className="text-[10px] font-bold uppercase tracking-wider">Hari Tersisa</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  // CASE 2: Belum berangkat tapi ada departure_date — countdown menuju keberangkatan
                  if (trackerData.departure_date) {
                    const deptDate = new Date(trackerData.departure_date);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const daysToDepart = Math.round((deptDate.getTime() - today.getTime()) / 86400000);
                    // Estimasi visa expiry: departure + defaultDuration hari
                    const estVisaExpiry = new Date(deptDate);
                    estVisaExpiry.setDate(estVisaExpiry.getDate() + defaultDuration);
                    const isDetrimentalSoon = daysToDepart <= 7 && daysToDepart > 0;
                    const colorSet = daysToDepart <= 0
                      ? { wrap: "bg-rose-50 border-rose-100 text-rose-800", icon: "bg-rose-100/80 text-rose-600" }
                      : isDetrimentalSoon
                        ? { wrap: "bg-amber-50 border-amber-100 text-amber-800", icon: "bg-amber-100/80 text-amber-600" }
                        : { wrap: "bg-sky-50 border-sky-100 text-sky-800", icon: "bg-sky-100/80 text-sky-600" };
                    return (
                      <div className={`rounded-3xl p-5 border flex flex-col md:flex-row items-center justify-between gap-4 mb-2 shadow-sm ${colorSet.wrap}`}>
                        <div className="flex items-center gap-3.5">
                          <div className={`p-3 rounded-2xl shrink-0 ${colorSet.icon}`}>
                            <Calendar size={24} />
                          </div>
                          <div>
                            <h4 className="text-sm font-black uppercase tracking-wider">
                              {daysToDepart <= 0 ? "Jadwal Keberangkatan Telah Tiba" : "Countdown Keberangkatan"}
                            </h4>
                            <p className="text-xs font-semibold opacity-85 mt-0.5">
                              Tanggal keberangkatan: {deptDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </p>
                            <p className="text-[10px] opacity-70 mt-1">
                              Estimasi visa aktif s/d: {estVisaExpiry.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} (+{defaultDuration} hari)
                            </p>
                          </div>
                        </div>
                        <div className="text-center md:text-right">
                          {daysToDepart <= 0 ? (
                            <span className="inline-flex px-4 py-2 bg-sky-600 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-sm">Hari Keberangkatan!</span>
                          ) : (
                            <div className="flex flex-col items-center md:items-end">
                              <span className="text-3xl font-black tracking-tight">{daysToDepart}</span>
                              <span className="text-[10px] font-bold uppercase tracking-wider">Hari Lagi</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  // CASE 3: Tidak ada tanggal — tidak tampilkan banner
                  return null;
                })()}

                {/* Profile Header */}
                <div className="relative border-b border-gray-100 pb-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      Detail Jamaah
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                      <User size={20} className="text-[#8A1538]/60" />
                      {trackerData.full_name}
                    </h3>
                    <p className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                      <Compass size={16} className="text-gray-400" />
                      {trackerData.package_name || "Paket Tidak Terdaftar"}
                    </p>
                  </div>

                  <div className="flex flex-col md:items-end gap-2">
                    {trackerData.type === 'full_package' && (
                      <span className="bg-[#8A1538]/10 text-[#8A1538] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-center">
                        {trackerData.status_display}
                      </span>
                    )}
                    {trackerData.type === 'visa_only' && (
                      <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-center">
                        {trackerData.visa_status?.replace(/_/g, ' ') || 'PROSES'}
                      </span>
                    )}
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {trackerData.can_edit_data && (
                        <button
                          onClick={() => setShowEditModal(true)}
                          className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs text-amber-700 transition-all font-semibold"
                        >
                          <User size={14} /> Ubah Data
                        </button>
                      )}
                      {/* Quick access: photo update button (if allowed by admin) */}
                      {trackerData.can_edit_data && (
                        <button
                          onClick={() => { setEditPassportPhoto(null); setEditKtpPhoto(null); setShowPhotoModal(true); }}
                          className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs text-blue-700 transition-all font-semibold"
                          title="Perbarui foto paspor atau KTP yang buram"
                        >
                          <Upload size={14} /> Perbarui Foto
                        </button>
                      )}
                      {registrations.length > 1 ? (
                        <>
                          <button
                            onClick={() => setTrackerData(null)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs text-gray-700 transition-all font-semibold"
                            title="Kembali ke daftar pendaftaran NIK ini"
                          >
                            <ArrowLeft size={14} /> Pilih Pendaftaran Lain
                          </button>
                          <button
                            onClick={resetTracker}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs text-rose-700 transition-all font-semibold"
                            title="Keluar dari sesi NIK ini"
                          >
                            Keluar
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={resetTracker}
                          className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs text-rose-700 transition-all font-semibold"
                          title="Periksa NIK lain"
                        >
                          <ArrowLeft size={14} /> Ganti NIK
                        </button>
                      )}
                    </div>
                    {!trackerData.can_edit_data && (
                      <div className="mt-4 bg-amber-50 border border-amber-200/60 rounded-2xl p-4 text-amber-700 text-xs font-semibold text-center leading-relaxed">
                        Akses ubah data ditutup. Silakan hubungi admin untuk mengizinkan perubahan data.
                      </div>
                    )}
                  </div>
                </div>

                {/* --- Dokumen Perjalanan --- */}
                {(trackerData.has_visa_document || trackerData.has_ticket_document) && (
                  <div className="bg-gray-50 border border-gray-100 rounded-3xl p-5 flex flex-col gap-3 shadow-sm">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                      Dokumen Perjalanan Anda
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {trackerData.has_visa_document && (
                        <button 
                          onClick={() => handleDownloadDoc("visa")}
                          disabled={isDownloadingDoc === "visa"}
                          className={`flex items-center justify-center gap-2 p-3 bg-white border rounded-xl text-xs font-bold transition-all shadow-sm ${
                            downloadedDoc === "visa"
                              ? "border-emerald-300 text-emerald-600 bg-emerald-50"
                              : isDownloadingDoc === "visa"
                                ? "border-gray-200 text-gray-400 cursor-wait"
                                : "border-gray-200 text-gray-700 hover:border-[#8A1538] hover:text-[#8A1538]"
                          }`}
                        >
                          {isDownloadingDoc === "visa" ? (
                            <><Loader2 size={16} className="animate-spin" /> Mengunduh Visa...</>
                          ) : downloadedDoc === "visa" ? (
                            <><CheckCircle size={16} /> Berhasil Diunduh!</>
                          ) : (
                            <><FileText size={16} /> Unduh Dokumen Visa</>
                          )}
                        </button>
                      )}
                      {trackerData.has_ticket_document && (
                        <button 
                          onClick={() => handleDownloadDoc("ticket")}
                          disabled={isDownloadingDoc === "ticket"}
                          className={`flex items-center justify-center gap-2 p-3 bg-white border rounded-xl text-xs font-bold transition-all shadow-sm ${
                            downloadedDoc === "ticket"
                              ? "border-emerald-300 text-emerald-600 bg-emerald-50"
                              : isDownloadingDoc === "ticket"
                                ? "border-gray-200 text-gray-400 cursor-wait"
                                : "border-gray-200 text-gray-700 hover:border-[#8A1538] hover:text-[#8A1538]"
                          }`}
                        >
                          {isDownloadingDoc === "ticket" ? (
                            <><Loader2 size={16} className="animate-spin" /> Mengunduh Tiket...</>
                          ) : downloadedDoc === "ticket" ? (
                            <><CheckCircle size={16} /> Berhasil Diunduh!</>
                          ) : (
                            <><Ticket size={16} /> Unduh Tiket Perjalanan</>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Package Stage Progress (Only for Full Package) */}
                {trackerData.type === 'full_package' && (
                  <div className="bg-gray-50 border border-gray-100 rounded-3xl p-6 shadow-sm">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-4">
                      Tahapan & Progres Keberangkatan Paket
                    </span>
                    <div className="relative flex flex-col md:flex-row justify-between items-center gap-6 md:gap-2">
                      {[
                        { key: 'preparation', label: 'Persiapan' },
                        { key: 'data_verification', label: 'Verifikasi Data' },
                        { key: 'departure_preparation', label: 'Persiapan Keberangkatan' },
                        { key: 'in_journey', label: 'Dalam Perjalanan' },
                        { key: 'journey_completed', label: 'Selesai' }
                      ].map((step, idx, arr) => {
                        const stagesOrder = ['preparation', 'data_verification', 'departure_preparation', 'in_journey', 'journey_completed', 'visa_counting'];
                        const currentIdx = stagesOrder.indexOf(trackerData.package_stage || 'preparation');
                        const stepIdx = stagesOrder.indexOf(step.key);
                        const isCompleted = currentIdx >= stepIdx;
                        const isActive = currentIdx === stepIdx;

                        return (
                          <React.Fragment key={step.key}>
                            <div className="flex flex-col items-center flex-1 text-center relative z-10">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${isCompleted
                                ? "bg-[#8A1538] text-white"
                                : "bg-gray-200 text-gray-400"
                                } ${isActive ? "ring-4 ring-[#8A1538]/20 scale-110" : ""}`}>
                                {isCompleted ? "✓" : idx + 1}
                              </div>
                              <span className={`text-[11px] font-bold mt-2 transition-all ${isCompleted ? "text-gray-900" : "text-gray-400"
                                } ${isActive ? "text-[#8A1538]" : ""}`}>
                                {step.label}
                              </span>
                            </div>
                            {idx < arr.length - 1 && (
                              <div className="hidden md:block flex-1 h-0.5 relative -top-3">
                                <div className={`h-full w-full transition-all ${currentIdx > stepIdx ? "bg-[#8A1538]" : "bg-gray-200"
                                  }`} />
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Visa Stage Progress (Only for Visa Only) - Vertical Stepper */}
                {trackerData.type === 'visa_only' && (
                  <div className="bg-white border border-gray-100 rounded-3xl p-6 lg:p-8 shadow-sm">
                    <span className="text-xs lg:text-sm font-bold text-gray-400 uppercase tracking-widest block mb-6">
                      Tahapan & Progres Pembuatan Visa
                    </span>
                    <div className="relative pl-8 border-l-2 border-gray-100 ml-4 space-y-6">
                      {[
                        { key: 'form_filled', label: 'Formulir Diisi', desc: 'Data pendaftaran Anda telah berhasil disimpan di sistem.', color: 'from-purple-500 to-indigo-500', activeBg: 'bg-purple-50 text-purple-700 ring-purple-100', dotBg: 'bg-purple-500' },
                        { key: 'payment_confirmed', label: 'Pembayaran Dikonfirmasi', desc: 'Pembayaran uang muka (DP) atau pelunasan telah diverifikasi oleh admin.', color: 'from-blue-500 to-sky-500', activeBg: 'bg-blue-50 text-blue-700 ring-blue-100', dotBg: 'bg-blue-500' },
                        { key: 'doc_verified', label: 'Dokumen Diverifikasi', desc: 'Berkas paspor, KTP, dan dokumen perjalanan lainnya telah lengkap.', color: 'from-amber-500 to-yellow-500', activeBg: 'bg-amber-50 text-amber-700 ring-amber-100', dotBg: 'bg-amber-500' },
                        { key: 'data_inputted', label: 'Data Diinput', desc: 'Berkas Anda sedang didaftarkan ke portal resmi pengajuan visa.', color: 'from-indigo-500 to-violet-500', activeBg: 'bg-indigo-50 text-indigo-700 ring-indigo-100', dotBg: 'bg-indigo-500' },
                        { key: 'visa_processing', label: 'Proses Visa', desc: 'Pengajuan visa sedang diproses oleh pihak otoritas terkait.', color: 'from-rose-500 to-pink-500', activeBg: 'bg-rose-50 text-rose-700 ring-rose-100', dotBg: 'bg-rose-500' },
                        { key: 'visa_issued', label: 'Visa Terbit', desc: 'Visa Anda telah berhasil diterbitkan! Silakan ambil berkas atau pantau langkah selanjutnya.', color: 'from-emerald-500 to-green-500', activeBg: 'bg-emerald-50 text-emerald-700 ring-emerald-100', dotBg: 'bg-emerald-500' }
                      ].map((step, idx) => {
                        const stagesOrder = ['form_filled', 'payment_confirmed', 'doc_verified', 'data_inputted', 'visa_processing', 'visa_issued'];
                        const currentIdx = stagesOrder.indexOf(trackerData.visa_status || 'form_filled');
                        const stepIdx = stagesOrder.indexOf(step.key);
                        
                        const isCompleted = currentIdx > stepIdx;
                        const isActive = currentIdx === stepIdx;
                        const isUpcoming = currentIdx < stepIdx;

                        return (
                          <div key={step.key} className="relative flex gap-4 items-start">
                            {/* Marker Icon */}
                            <div className="absolute -left-[45px] top-1 z-10 flex items-center justify-center">
                              {isCompleted && (
                                <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${step.color} text-white flex items-center justify-center text-xs font-bold shadow-md`}>
                                  ✓
                                </div>
                              )}
                              {isActive && (
                                <div className={`w-6 h-6 rounded-full bg-white border-2 border-current flex items-center justify-center text-xs font-black animate-pulse ${step.activeBg} shadow-md ring-4`}>
                                  ●
                                </div>
                              )}
                              {isUpcoming && (
                                <div className="w-5 h-5 rounded-full bg-white border border-gray-200 flex items-center justify-center ml-[2px]">
                                  <div className="w-1.5 h-1.5 rounded-full bg-gray-200" />
                                </div>
                              )}
                            </div>

                            {/* Content Card */}
                            <div className={`flex-1 p-4 rounded-2xl border transition-all ${isActive 
                              ? `bg-white border-gray-200 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] translate-x-1` 
                              : isCompleted 
                                ? 'bg-gray-50/50 border-gray-100 opacity-90' 
                                : 'bg-white border-gray-50 opacity-40'
                            }`}>
                              <div className="flex items-center justify-between mb-1">
                                <h4 className={`text-sm lg:text-base font-black transition-all ${isActive ? 'text-gray-900' : isCompleted ? 'text-gray-700' : 'text-gray-400'}`}>
                                  {step.label}
                                </h4>
                                {isActive && (
                                  <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] lg:text-xs font-black uppercase tracking-wider ${step.activeBg}`}>
                                    Aktif
                                  </span>
                                )}
                              </div>
                              <p className={`text-xs lg:text-sm leading-relaxed ${isActive ? 'text-gray-600 font-medium' : 'text-gray-400'}`}>
                                {step.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── Checklist Kesiapan Keberangkatan H-7 ── */}
                {isLoadingChecklist && (
                  <div className="mt-6 flex items-center gap-2 text-sm text-gray-400 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <Loader2 size={14} className="animate-spin" /> Memuat data checklist keberangkatan...
                  </div>
                )}
                {!isLoadingChecklist && checklistData && (
                  <DepartureChecklistPanel
                    data={checklistData}
                    onChecklistUpdated={(updated) =>
                      setChecklistData((prev) => prev ? { ...prev, ...updated } : prev)
                    }
                  />
                )}
                {trackerData.type === 'full_package' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                    {/* Info Pembayaran & Keberangkatan */}
                    <div className="space-y-4">
                      {/* Invoice Status */}
                      <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex items-start gap-3">
                        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                          <CreditCard size={20} />
                        </div>
                        <div className="w-full">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">
                            Status Pembayaran
                          </span>
                          <div className="flex items-center justify-between mt-1">
                            {(() => {
                              const info = trackerData.invoice_status ? INVOICE_STATUS_MAP[trackerData.invoice_status] : null;
                              if (info) {
                                return (
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${info.bg} ${info.color}`}>
                                    {info.label}
                                  </span>
                                );
                              }
                              return <span className="text-sm font-semibold text-gray-700">-</span>;
                            })()}
                          </div>

                          {/* Tombol Bayar Sisa jika belum lunas & invoice ada */}
                          {trackerData.invoice_status !== 'fully_paid' && trackerData.invoice_number && !showPaymentForm && (
                            <div className="mt-3">
                              {trackerData.pending_payment_method === 'bayar_di_tempat' || trackerData.pending_payment_method === 'cash' ? (
                                <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                                  Menunggu verifikasi pembayaran <b>{trackerData.pending_payment_method === 'cash' ? 'Cash di Kantor' : 'Bayar di Tempat'}</b>.
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    setShowPaymentForm(true);
                                    fetchBankAccounts();
                                  }}
                                  className="inline-flex items-center justify-center w-full py-2 px-4 border border-transparent rounded-lg shadow-sm text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                                >
                                  Bayar Sisa Tagihan
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Rincian Tagihan */}
                      {trackerData.total_amount && (
                        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-2 text-xs">
                          <span className="font-bold text-gray-400 uppercase tracking-widest block mb-2 text-[10px]">Rincian Tagihan</span>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Total Tagihan</span>
                            <span className="font-semibold text-gray-900">Rp {Number(trackerData.total_amount).toLocaleString("id-ID")}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Sudah Dibayar</span>
                            <span className="font-semibold text-emerald-600">
                              Rp {(Number(trackerData.total_amount) - Number(trackerData.remaining_amount)).toLocaleString("id-ID")}
                            </span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-gray-200 mt-2">
                            <span className="font-bold text-gray-900">Sisa Tagihan</span>
                            <span className="font-black text-[#8A1538]">Rp {Number(trackerData.remaining_amount).toLocaleString("id-ID")}</span>
                          </div>
                        </div>
                      )}

                      {/* Alokasi Bus & Kursi (Only for Full Package) */}
                      {trackerData.type === 'full_package' && (
                        <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
                            <Bus size={20} />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">
                              Alokasi Bus & Kursi
                            </span>
                            <span className="text-sm font-bold text-gray-800">
                              {trackerData.bus_number && trackerData.seat_number
                                ? `Bus ${trackerData.bus_number} — Kursi ${trackerData.seat_number}`
                                : "Belum dialokasikan"}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Column Content */}
                    <div className="bg-gray-50 border border-gray-100 rounded-2xl p-5 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-3">
                        QR Code Check-in
                      </span>

                      {trackerData.is_checked_in ? (
                        <div className="flex flex-col items-center gap-2">
                          <CheckCircle2 size={48} className="text-emerald-500" />
                          <span className="text-emerald-700 font-bold text-sm">Sudah Check-in</span>
                          {trackerData.check_in_time && (
                            <span className="text-xs text-emerald-600 font-medium">
                              {new Date(trackerData.check_in_time).toLocaleString('id-ID')}
                            </span>
                          )}
                        </div>
                      ) : (
                        Boolean(trackerData.qr_token) &&
                        trackerData.status !== "pending_approval" &&
                        trackerData.status !== "unverified" &&
                        trackerData.status !== "cancelled" &&
                        trackerData.status !== "rejected" &&
                        trackerData.status !== "blacklist" &&
                        trackerData.invoice_status === "fully_paid"
                      ) ? (
                        <div className="flex flex-col items-center gap-3">
                          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                            <QRCodeSVG
                              id="guest-qr-code"
                              value={trackerData.qr_token!}
                              size={140}
                              level="H"
                              includeMargin
                            />
                          </div>
                          <span className="text-xs text-gray-500 leading-relaxed px-4">
                            Tunjukkan QR ini kepada petugas saat check-in. (Berlaku 7 Hari)
                          </span>
                          <button
                            onClick={handleDownloadQR}
                            disabled={isDownloadingQR}
                            className={`mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-xl shadow-md transition-all ${
                              downloadedQR
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : isDownloadingQR
                                  ? "bg-gray-400 cursor-wait"
                                  : "bg-[#8A1538] hover:bg-[#720e2a] hover:scale-105"
                            }`}
                          >
                            {isDownloadingQR ? (
                              <><Loader2 size={14} className="animate-spin" /> Menyiapkan Tiket...</>
                            ) : downloadedQR ? (
                              <><CheckCircle size={14} /> Berhasil Diunduh!</>
                            ) : (
                              <><Download size={14} /> Download Kartu QR</>
                            )}
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 py-4">
                          <AlertCircle size={36} className="text-amber-500" />
                          <span className="text-amber-700 font-bold text-sm">QR Belum Tersedia</span>
                          <span className="text-xs text-amber-600 leading-relaxed px-2">
                            {trackerData.status === "pending_approval" || trackerData.status === "unverified"
                              ? "Pendaftaran Anda masih dalam antrean verifikasi & persetujuan admin."
                              : "Barcode QR absensi hanya aktif setelah disetujui admin dan pembayaran lunas."}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* --- Progress Pelunasan & Riwayat Cicilan --- */}
                {trackerData.type === 'full_package' && trackerData.total_amount && (
                  <div className="border-t border-gray-100 pt-6 mt-6 space-y-4">
                    {/* Progress Bar Pelunasan */}
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Progress Pelunasan</span>
                        <span className="text-xs font-bold text-[#8A1538]">
                          {Math.round(((parseFloat(String(trackerData.total_amount)) - parseFloat(String(trackerData.remaining_amount || 0))) / parseFloat(String(trackerData.total_amount))) * 100)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2.5">
                        <div
                          className="bg-gradient-to-r from-[#8A1538] to-rose-500 h-2.5 rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.round(((parseFloat(String(trackerData.total_amount)) - parseFloat(String(trackerData.remaining_amount || 0))) / parseFloat(String(trackerData.total_amount))) * 100))}%`
                          }}
                        />
                      </div>
                      <div className="flex justify-between mt-1.5 text-[10px] text-gray-400">
                        <span>Terbayar: Rp {(parseFloat(String(trackerData.total_amount)) - parseFloat(String(trackerData.remaining_amount || 0))).toLocaleString('id-ID')}</span>
                        <span>Sisa: Rp {parseFloat(String(trackerData.remaining_amount || 0)).toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    {/* Riwayat Cicilan */}
                    {isLoadingHistories ? (
                      <div className="flex items-center gap-2 text-sm text-gray-400 py-2">
                        <Loader2 size={14} className="animate-spin" /> Memuat riwayat pembayaran...
                      </div>
                    ) : paymentHistories.length > 0 && (
                      <div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-2">Riwayat Cicilan</span>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                          {paymentHistories
                            .filter(h => h.payment_type === 'installment' || h.payment_type === 'dp')
                            .map((h: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2 border border-gray-100">
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${h.status === 'success' ? 'bg-emerald-500' : h.status === 'pending' ? 'bg-amber-400' : 'bg-red-400'}`} />
                                  <span className="text-xs font-semibold text-gray-700">
                                    {h.payment_type === 'dp' ? 'DP' : 'Cicilan'}
                                  </span>
                                  <span className="text-[10px] text-gray-400">{new Date(h.created_at).toLocaleDateString('id-ID')}</span>
                                </div>
                                <span className={`text-xs font-bold ${h.status === 'success' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                  Rp {parseFloat(h.amount).toLocaleString('id-ID')}
                                </span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* --- Formulir Pembayaran In-Place --- */}
                {showPaymentForm && trackerData.invoice_number && (
                  <div className="border-t border-gray-100 pt-6 mt-6 animate-in slide-in-from-top-4 duration-300">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-extrabold text-gray-900">Konfirmasi Pembayaran Transfer</h4>
                      <button
                        onClick={() => setShowPaymentForm(false)}
                        className="p-1 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <form onSubmit={handleUploadPayment} className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-5 rounded-2xl border border-gray-100">

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Jenis Pembayaran</label>
                          <select
                            value={paymentType}
                            onChange={(e) => setPaymentType(e.target.value as "dp" | "full" | "installment")}
                            className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 text-sm font-semibold outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538]"
                          >
                            <option value="full">Bayar Sisa / Lunas</option>
                            {trackerData.invoice_status !== 'pending' && (
                              <>
                                <option value="dp">Bayar DP</option>
                                {trackerData.invoice_status === 'dp_paid' && (
                                  <option value="installment">Cicilan (Bebas Nominal)</option>
                                )}
                              </>
                            )}
                          </select>
                        </div>

                        {/* Input nominal cicilan - hanya muncul jika tipe installment */}
                        {paymentType === "installment" && (
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                              Nominal Cicilan
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">Rp</span>
                              <input
                                type="text"
                                id="installment-amount-input"
                                placeholder={`Maks: ${parseFloat(String(trackerData.remaining_amount || 0)).toLocaleString('id-ID')}`}
                                value={customInstallmentAmount}
                                onChange={(e) => {
                                  // Hanya angka
                                  const onlyNums = e.target.value.replace(/\D/g, '');
                                  setCustomInstallmentAmount(onlyNums);
                                }}
                                className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-9 pr-4 text-sm font-semibold outline-none focus:border-[#8A1538] focus:ring-1 focus:ring-[#8A1538]"
                              />
                            </div>
                            {trackerData.remaining_amount && (
                              <p className="text-[10px] text-amber-600 font-medium">
                                ⚠️ Sisa tagihan: Rp {parseFloat(String(trackerData.remaining_amount)).toLocaleString('id-ID')}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Upload Bukti Transfer</label>
                          <div className="relative">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => setTransferProof(e.target.files?.[0] || null)}
                              className="hidden"
                              id="transfer-proof-upload"
                            />
                            <label
                              htmlFor="transfer-proof-upload"
                              className="flex items-center justify-center w-full p-4 border-2 border-dashed border-gray-300 rounded-xl bg-white text-gray-500 hover:bg-gray-50 hover:border-[#8A1538] hover:text-[#8A1538] cursor-pointer transition-colors"
                            >
                              <div className="flex flex-col items-center gap-2">
                                <Upload size={24} />
                                <span className="text-sm font-semibold">
                                  {transferProof ? transferProof.name : "Pilih file gambar bukti transfer"}
                                </span>
                              </div>
                            </label>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isUploadingPayment}
                          className="w-full bg-[#8A1538] hover:bg-[#720e2a] text-white font-bold py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                        >
                          {isUploadingPayment ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />}
                          Kirim Bukti Pembayaran
                        </button>
                      </div>

                      {/* Rekening Tujuan */}
                      <div className="bg-white p-4 rounded-xl border border-gray-200">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-3">Transfer Ke Rekening</span>
                        {isLoadingBanks ? (
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <Loader2 size={16} className="animate-spin" /> Memuat data rekening...
                          </div>
                        ) : bankAccounts.length > 0 ? (
                          <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                            {bankAccounts.map((acc, idx) => (
                              <div key={idx} className="bg-gray-50 p-3 rounded-lg border border-gray-100 flex items-start gap-3">
                                <Building2 size={18} className="text-[#8A1538] shrink-0 mt-0.5" />
                                <div>
                                  <p className="font-bold text-sm text-gray-900">{acc.bank_name === 'other' ? acc.custom_bank_name : (acc.display_bank_name || acc.bank_name)}</p>
                                  <p className="font-mono text-xs font-bold text-gray-600 my-0.5">{acc.account_number}</p>
                                  <p className="text-[11px] text-gray-500">a/n {acc.account_holder_name}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Belum ada data rekening terdaftar.</p>
                        )}
                        <p className="text-[10px] text-gray-400 mt-4 leading-relaxed italic">
                          {paymentType === "installment"
                            ? "Transfer sesuai nominal cicilan yang Anda isi. Sisa tagihan dapat dilanjutkan kapan saja."
                            : "Pastikan Anda mentransfer sesuai dengan nominal yang tertera pada Rincian Tagihan. Pembayaran Anda akan diverifikasi oleh Admin."}
                        </p>
                      </div>
                    </form>
                  </div>
                )}

              </div>
            )}
          </div>
        )}

        {/* TAB 2 & TAB 3 LAYOUT */}
        {activeTab !== "tracker" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">

            {/* LEFT COLUMN: Input Form */}
            <div className="md:col-span-5 bg-white border border-gray-100 rounded-3xl p-6 lg:p-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] space-y-6">

              {activeTab === "manual" ? (
                <>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2.5">
                    <Timer size={20} strokeWidth={1.8} className="text-[#8A1538]" /> Parameter Hitung
                  </h2>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                        Tanggal Keberangkatan
                      </label>
                      <div className="relative">
                        <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="date"
                          className="w-full bg-gray-50 border-none rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:ring-2 focus:ring-[#8A1538]/20 text-sm font-medium text-gray-900 transition-all cursor-pointer"
                          value={departureDate}
                          onChange={(e) => setDepartureDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                        Durasi Masa Aktif (Hari)
                      </label>
                      <input
                        type="number"
                        placeholder={defaultDuration.toString()}
                        min="1"
                        max="365"
                        className="w-full bg-gray-50 border-none rounded-2xl py-3.5 px-4 outline-none focus:ring-2 focus:ring-[#8A1538]/20 text-sm font-medium text-gray-900 transition-all"
                        value={durationDays}
                        onChange={(e) => setDurationDays(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-2xl p-4 flex gap-3 border border-gray-100">
                    <ShieldCheck size={20} className="text-[#8A1538] shrink-0 mt-0.5" />
                    <p className="text-[11px] text-gray-500 font-light leading-relaxed">
                      Hasil kalkulasi bersifat informatif. Selalu cross-check dengan tanggal cetak visa resmi Anda.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2.5">
                    <Calendar size={20} strokeWidth={1.8} className="text-[#8A1538]" /> Pilih Jadwal Keberangkatan
                  </h2>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                        Nama Paket Keberangkatan
                      </label>
                      {isLoadingServices ? (
                        <div className="w-full bg-gray-50 py-3 px-4 rounded-2xl text-xs text-gray-400">
                          Memuat daftar paket...
                        </div>
                      ) : (
                        <select
                          className="w-full bg-gray-50 border-none rounded-2xl py-3.5 px-4 outline-none focus:ring-2 focus:ring-[#8A1538]/20 text-sm font-medium text-gray-900 transition-all cursor-pointer"
                          value={selectedPackageId}
                          onChange={(e) => setSelectedPackageId(e.target.value)}
                        >
                          <option value="">Pilih Paket</option>
                          {services.filter(s => s.is_active).map((service) => (
                            <option key={service.id} value={service.id}>
                              {service.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-2xl p-4 flex gap-3 border border-gray-100">
                    <ShieldCheck size={20} className="text-[#8A1538] shrink-0 mt-0.5" />
                    <p className="text-[11px] text-gray-500 font-light leading-relaxed">
                      Hitung mundur resmi jadwal bus yang telah diberangkatkan.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* RIGHT COLUMN: Results Display */}
            <div className="md:col-span-7 bg-white border border-gray-100 rounded-3xl p-6 lg:p-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] flex flex-col items-center justify-center min-h-[380px] relative overflow-hidden">
              {renderResults()}
            </div>

          </div>
        )}

      </div>

      {/* PHOTO-ONLY QUICK UPDATE MODAL */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">Perbarui Foto Dokumen</h3>
                <p className="text-xs text-gray-500">Upload ulang foto paspor atau KTP yang buram / tidak jelas.</p>
              </div>
              <button
                onClick={() => setShowPhotoModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!editPassportPhoto && !editKtpPhoto) {
                  toast.error("Pilih setidaknya satu foto untuk diperbarui.");
                  return;
                }
                setIsSavingEdit(true);
                try {
                  const formData = new FormData();
                  if (trackerData?.id) formData.append("jamaah_id", trackerData.id.toString());
                  if (editPassportPhoto) formData.append("passport_photo", editPassportPhoto);
                  if (editKtpPhoto) formData.append("ktp_photo", editKtpPhoto);
                  const response = await guestApi.patch("/v1/guest/jamaah-detail/", formData, {
                    headers: { "Content-Type": "multipart/form-data" }
                  });
                  const { type, data, message } = response.data;
                  if (data) {
                    setTrackerData({ ...data, type });
                    setEditFormData(data);
                    setEditPassportPhoto(null);
                    setEditKtpPhoto(null);
                    toast.success(message || "Foto berhasil diperbarui.");
                    setShowPhotoModal(false);
                  }
                } catch (err: any) {
                  toast.error(err.response?.data?.message || "Terjadi kesalahan saat memperbarui foto.");
                } finally {
                  setIsSavingEdit(false);
                }
              }}
              className="p-6 space-y-5"
            >
              {/* Passport Photo */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Foto Paspor Baru</label>
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    id="photo-modal-passport"
                    className="hidden"
                    onChange={e => setEditPassportPhoto(e.target.files?.[0] || null)}
                  />
                  <label
                    htmlFor="photo-modal-passport"
                    className="flex items-center gap-3 w-full p-3 border-2 border-dashed border-gray-200 hover:border-blue-400 rounded-xl bg-gray-50 cursor-pointer transition-colors group"
                  >
                    <div className="w-9 h-9 bg-blue-50 group-hover:bg-blue-100 rounded-xl flex items-center justify-center shrink-0 transition-colors">
                      <Upload size={18} className="text-blue-500" />
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-xs font-semibold text-gray-700 group-hover:text-blue-600 truncate transition-colors">
                        {editPassportPhoto ? editPassportPhoto.name : "Pilih foto paspor baru"}
                      </p>
                      {!editPassportPhoto && trackerData?.passport_photo && (
                        <p className="text-[10px] text-emerald-600">Foto saat ini sudah ada — unggah baru untuk mengganti.</p>
                      )}
                    </div>
                  </label>
                </div>
              </div>

              {/* KTP Photo */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Foto KTP Baru</label>
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    id="photo-modal-ktp"
                    className="hidden"
                    onChange={e => setEditKtpPhoto(e.target.files?.[0] || null)}
                  />
                  <label
                    htmlFor="photo-modal-ktp"
                    className="flex items-center gap-3 w-full p-3 border-2 border-dashed border-gray-200 hover:border-blue-400 rounded-xl bg-gray-50 cursor-pointer transition-colors group"
                  >
                    <div className="w-9 h-9 bg-blue-50 group-hover:bg-blue-100 rounded-xl flex items-center justify-center shrink-0 transition-colors">
                      <Upload size={18} className="text-blue-500" />
                    </div>
                    <div className="overflow-hidden">
                      <p className="text-xs font-semibold text-gray-700 group-hover:text-blue-600 truncate transition-colors">
                        {editKtpPhoto ? editKtpPhoto.name : "Pilih foto KTP baru"}
                      </p>
                      {!editKtpPhoto && trackerData?.ktp_photo && (
                        <p className="text-[10px] text-emerald-600">Foto saat ini sudah ada — unggah baru untuk mengganti.</p>
                      )}
                    </div>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoModal(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-70 flex items-center gap-2"
                >
                  {isSavingEdit ? <><Loader2 size={16} className="animate-spin" />Mengunggah...</> : <><Upload size={16} />Simpan Foto</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Ubah Data Jamaah</h3>
                <p className="text-xs text-gray-500">Perbarui data diri Anda yang terdaftar pada sistem.</p>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <form id="edit-form" onSubmit={handleUpdateData} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nama Lengkap</label>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none"
                    value={editFormData.full_name || ""}
                    onChange={e => setEditFormData({ ...editFormData, full_name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nomor HP</label>
                  <input type="tel" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none"
                    value={editFormData.phone || ""}
                    onChange={e => setEditFormData({ ...editFormData, phone: e.target.value.replace(/\D/g, "") })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Email</label>
                  <input type="email" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none"
                    value={editFormData.email || ""}
                    onChange={e => setEditFormData({ ...editFormData, email: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nomor Paspor</label>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none"
                    value={editFormData.passport_number || ""}
                    onChange={e => setEditFormData({ ...editFormData, passport_number: e.target.value })}
                  />
                  <p className="text-[10px] text-orange-500 mt-1">Jika diubah, login berikutnya gunakan paspor baru.</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nomor KTP (NIK)</label>
                  <input type="text" maxLength={16} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none"
                    value={editFormData.ktp_number || ""}
                    onChange={e => setEditFormData({ ...editFormData, ktp_number: e.target.value.replace(/\D/g, "") })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tempat Lahir</label>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none"
                    value={editFormData.place_of_birth || ""}
                    onChange={e => setEditFormData({ ...editFormData, place_of_birth: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tanggal Lahir</label>
                  <input type="date" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none"
                    value={editFormData.date_of_birth || ""}
                    onChange={e => setEditFormData({ ...editFormData, date_of_birth: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Upload Paspor Baru (Opsional)</label>
                  <input type="file" accept="image/*" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#8A1538]/10 file:text-[#8A1538] hover:file:bg-[#8A1538]/20"
                    onChange={e => setEditPassportPhoto(e.target.files?.[0] || null)}
                  />
                  {trackerData?.passport_photo && !editPassportPhoto && (
                    <p className="text-[10px] text-emerald-600 mt-1">Anda sudah memiliki foto paspor di sistem.</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Upload KTP Baru (Opsional)</label>
                  <input type="file" accept="image/*" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#8A1538]/10 file:text-[#8A1538] hover:file:bg-[#8A1538]/20"
                    onChange={e => setEditKtpPhoto(e.target.files?.[0] || null)}
                  />
                  {trackerData?.ktp_photo && !editKtpPhoto && (
                    <p className="text-[10px] text-emerald-600 mt-1">Anda sudah memiliki foto KTP di sistem.</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Alamat Domisili / Indonesia</label>
                  <textarea rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] outline-none resize-none"
                    value={editFormData.indonesia_address || ""}
                    onChange={e => setEditFormData({ ...editFormData, indonesia_address: e.target.value })}
                  />
                </div>
              </form>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50/50 rounded-b-3xl">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                form="edit-form"
                disabled={isSavingEdit}
                className="bg-[#D4AF37] hover:bg-[#b5952f] text-white px-6 py-2 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-70 flex items-center gap-2"
              >
                {isSavingEdit ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Perubahan"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalculatorPage;
