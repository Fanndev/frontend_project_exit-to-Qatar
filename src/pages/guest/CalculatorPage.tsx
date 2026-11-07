import GuestTrackerOverview from "../../components/guest/GuestTrackerOverview";
import type { TrackerTiming } from "../../utils/guestTracker";
import PrivateRegistrationDocuments from "../../components/guest/PrivateRegistrationDocuments";
import { requestIssuedTravelDocument, saveDocumentBlob } from "../../services/registrationDocuments";
import React, { useState, useEffect, useRef } from "react";
import {
  Calendar,
  Timer,
  Clock,
  AlertCircle,
  ShieldCheck,
  HelpCircle,
  Search,
  FileText,
  CheckCircle2,
  ArrowRight,
  User,
  CreditCard,
  Bus,
  Loader2,
  CheckCircle,
  Building2,
  Upload,
  Download,
  X,
  Ticket,
  Lock,
  RefreshCw,
  Headphones,
  Bookmark,
  Camera,
  MessageCircle,
  MapPin,
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import DepartureChecklistPanel from "../../components/guest/DepartureChecklistPanel";
import type { ChecklistData } from "../../components/guest/DepartureChecklistPanel";
import usePaketStore from "../../stores/usePaketStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { publicApi } from "../../services/axios";
import { downloadTicketImage } from "../../utils/ticketGenerator";
import { useBookingStore } from '../../stores/bookingStore';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatMoney, readCurrency } from '../../utils/currency';
import type { StoredCurrency } from '../../types/currency';
import { moneyDifference } from '../../utils/guestPayment';
import { toast } from "react-toastify";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../components/ui/dialog";

interface PackageCountdownData {
  package_id: number;
  package_name: string;
  departure_date: string;
  days_remaining: number;
  status: string;
  status_text: string;
}

interface GuestJamaahDetail extends TrackerTiming {
  currency: StoredCurrency;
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
  type?: "visa_only" | "full_package" | "reactivation_visa";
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

function DocumentPhotoField({
  label,
  existingUrl,
  selectedFile,
  onSelect,
  disabled,
}: {
  label: string;
  existingUrl?: string | null;
  selectedFile: File | null;
  onSelect: (file: File | null) => void;
  disabled: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentImageFailed, setCurrentImageFailed] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  useEffect(() => setCurrentImageFailed(false), [existingUrl]);

  const selectFile = (file: File | null) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error(`${label}: pilih gambar JPG, PNG, atau WEBP.`);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error(`${label}: ukuran foto maksimal 10 MB.`);
      return;
    }
    onSelect(file);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700">{label}</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="min-w-0">
          <p className="mb-1.5 text-[11px] font-semibold text-slate-500">Foto tersimpan</p>
          {existingUrl ? (
            <a href={existingUrl} target="_blank" rel="noreferrer" className="block rounded-xl border border-slate-200 bg-white overflow-hidden focus-visible:outline-2 focus-visible:outline-brand-primary">
              {currentImageFailed ? (
                <div className="flex aspect-[4/3] items-center justify-center p-3 text-center text-xs text-slate-500">Pratinjau tidak tersedia. Buka foto.</div>
              ) : (
                <img src={existingUrl} alt={`${label} yang tersimpan`} onError={() => setCurrentImageFailed(true)} className="w-full aspect-[4/3] object-contain" />
              )}
            </a>
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-center text-xs text-slate-500">Belum ada foto</div>
          )}
        </div>
        <div className="min-w-0">
          <p className="mb-1.5 text-[11px] font-semibold text-slate-500">Foto pengganti</p>
          {previewUrl ? (
            <img src={previewUrl} alt={`Pratinjau ${label} baru`} className="w-full aspect-[4/3] rounded-xl border border-emerald-200 bg-white object-contain" />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white text-center text-xs text-slate-500">Belum dipilih</div>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={`Unggah ${label.toLowerCase()} baru`}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-brand-primary/25 bg-white px-4 py-2 text-xs font-bold text-brand-primary hover:bg-brand-primary/5 focus-visible:outline-2 focus-visible:outline-brand-primary disabled:opacity-60 cursor-pointer"
      >
        <Upload size={15} /> {existingUrl ? "Ganti foto" : "Unggah foto"}
      </button>
      {selectedFile && <p className="text-xs text-emerald-700 break-all">Siap diunggah: {selectedFile.name}</p>}
    </div>
  );
}

const INVOICE_STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  fully_paid: { label: "Lunas", color: "text-green-700", bg: "bg-green-100" },
  dp_paid: { label: "Bayar Sebagian (DP)", color: "text-yellow-700", bg: "bg-yellow-100" },
  pending: { label: "Belum Dibayar / Pending", color: "text-red-700", bg: "bg-red-100" },
  cancelled: { label: "Dibatalkan", color: "text-slate-700", bg: "bg-slate-100" },
  refunded: { label: "Refunded", color: "text-orange-700", bg: "bg-orange-100" },
};
const CalculatorPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const trackerRequest = useRef<AbortController | null>(null);
  useEffect(() => () => trackerRequest.current?.abort(), []);
  const booking = useBookingStore();
  const [activeTab, setActiveTab] = useState<"tracker" | "manual" | "package">("tracker");

  // --- Detail Jamaah State ---
  const [trackerPassportNumber, setTrackerPassportNumber] = useState<string>(() => searchParams.get("passport") || "");
  const [trackerData, setTrackerData] = useState<GuestJamaahDetail | null>(null);
  const [isLoadingTracker, setIsLoadingTracker] = useState<boolean>(false);
  const [trackerError, setTrackerError] = useState<string | null>(null);
  const [isRefreshingTracker, setIsRefreshingTracker] = useState(false);
  const [trackerSyncError, setTrackerSyncError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showPhotoModal, setShowPhotoModal] = useState<boolean>(false);
  const [paymentSessionOpen, setPaymentSessionOpen] = useState(false);
  const [paymentCode, setPaymentCode] = useState("");
  const [paymentCodeSent, setPaymentCodeSent] = useState(false);
  const [demoPaymentCode, setDemoPaymentCode] = useState("");
  const [paymentSessionBusy, setPaymentSessionBusy] = useState(false);
  const [paymentSessionError, setPaymentSessionError] = useState("");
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

  const [paymentHistories, setPaymentHistories] = useState<any[]>([]);
  const [isLoadingHistories, setIsLoadingHistories] = useState<boolean>(false);
  const fetchPaymentHistories = async (passport: string, signal: AbortSignal) => {
    if (signal.aborted) return;
    setIsLoadingHistories(true);
    try {
      const response = await publicApi.post("/v1/guest/payment-history/", { passport_number: passport }, { signal });
      const data = response.data?.results ?? response.data?.data ?? response.data;
      if (!Array.isArray(data)) throw new Error("Riwayat pembayaran tidak valid.");
      if (!signal.aborted) setPaymentHistories(data);
    } catch {
      if (!signal.aborted) setPaymentHistories([]);
    } finally {
      if (!signal.aborted) setIsLoadingHistories(false);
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
  const { pakets: services, getAllData, isLoading: isLoadingServices, isError: hasPackageError } = usePaketStore();
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [packageCountdown, setPackageCountdown] = useState<PackageCountdownData | null>(null);
  const [isLoadingCountdown, setIsLoadingCountdown] = useState<boolean>(false);
  const [countdownError, setCountdownError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === "package") void getAllData();
  }, [activeTab, getAllData]);

  useEffect(() => {
    setPackageCountdown(null);
    setCountdownError(null);
    if (activeTab !== "package" || !selectedPackageId) {
      setIsLoadingCountdown(false);
      return;
    }
    const controller = new AbortController();
    setIsLoadingCountdown(true);
    publicApi.get(`/v1/paket/${encodeURIComponent(selectedPackageId)}/countdown/`, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const data = response.data?.data;
        if (response.data?.status !== true || data?.package_id !== Number(selectedPackageId) || !Number.isInteger(data?.days_remaining)) {
          throw new Error("Data hitung mundur belum tersedia.");
        }
        setPackageCountdown(data);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setCountdownError(failure.response?.data?.message || "Gagal memuat hitung mundur dari server.");
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoadingCountdown(false); });
    return () => controller.abort();
  }, [selectedPackageId, activeTab]);

  // Manual local calculation logic
  useEffect(() => {
    if (!departureDate || !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) {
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

  const resetTracker = () => {
    trackerRequest.current?.abort();
    setIsLoadingTracker(false);
    setIsLoadingHistories(false);
    setIsLoadingChecklist(false);
    setPaymentHistories([]);
    setTrackerPassportNumber("");
    setTrackerData(null);
    setTrackerError(null);
    setTrackerSyncError(null);
    setIsRefreshingTracker(false);
    setChecklistData(null);
  };

  // --- Fetch Checklist Data (dipanggil saat trackerData ditemukan) ---
  const fetchChecklistData = async (passportNumber: string, signal: AbortSignal) => {
    setIsLoadingChecklist(true);
    try {
      const res = await publicApi.get(`/v1/guest/departure-checklist/`, {
        params: { passport_number: passportNumber }, signal,
      });
      if (!signal.aborted && res.data?.status && res.data?.data) {
        setChecklistData(res.data.data as ChecklistData);
      }
    } catch {
      // Checklist tidak tersedia untuk jamaah ini — tidak perlu error
    } finally {
      if (!signal.aborted) setIsLoadingChecklist(false);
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

  // Handle Fetch Jamaah Detail by Passport Number
  const handleCheckVisa = async (e?: React.FormEvent, suppliedPassport = trackerPassportNumber) => {
    if (e) e.preventDefault();
    const passport = suppliedPassport.replace(/\s+/g, "").toUpperCase();
    if (!passport) {
      setTrackerError("Nomor paspor tidak boleh kosong.");
      return;
    }

    trackerRequest.current?.abort();
    const controller = new AbortController();
    trackerRequest.current = controller;
    setChecklistData(null);
    setPaymentHistories([]);
    setIsLoadingHistories(false);
    setIsLoadingChecklist(false);
    setIsLoadingTracker(true);
    setTrackerError(null);
    setTrackerSyncError(null);
    setTrackerData(null);

    try {
      const response = await publicApi.post(`/v1/guest/jamaah-detail/`, {
        passport_number: passport,
      }, { signal: controller.signal });
      if (controller.signal.aborted) return;

      if (response.data?.type && response.data?.data) {
        const data = response.data.data;
        setTrackerData({
          ...data,
          type: response.data.type
        });
        setEditFormData(data);
        // Muat riwayat pembayaran jika invoice_id tersedia
        if (data.invoice_id) {
          void fetchPaymentHistories(passport, controller.signal);
        }
        // Muat data checklist kesiapan keberangkatan
        if (!data.departure_completed_at && data.package_stage !== 'journey_completed' && data.departure_information_stage !== 'journey_completed') {
          void fetchChecklistData(passport, controller.signal);
        }
      } else {
        setTrackerError(response.data?.message || "Gagal memuat data tracker.");
      }
    } catch (err: any) {
      if (controller.signal.aborted) return;
      const error = err as { response?: { status?: number; data?: { message?: string, detail?: string } } };
      if (error.response?.status === 404) {
        setTrackerError(
          error.response?.data?.message || error.response?.data?.detail ||
          "Nomor paspor tidak ditemukan, pastikan pendaftaran Anda valid."
        );
      } else {
        setTrackerError(
          error.response?.data?.message || error.response?.data?.detail ||
          "Terjadi kesalahan koneksi. Silakan coba beberapa saat lagi."
        );
      }
    } finally {
      if (!controller.signal.aborted) setIsLoadingTracker(false);
    }
  };

  useEffect(() => {
    const passport = searchParams.get("passport");
    if (passport) {
      setTrackerPassportNumber(passport.toUpperCase());
      void handleCheckVisa(undefined, passport);
    }
  }, [searchParams]);

  useEffect(() => {
    const passport = trackerPassportNumber.replace(/\s+/g, "").toUpperCase();
    if (!trackerData?.id || !passport || activeTab !== "tracker" || showEditModal || showPhotoModal || paymentSessionOpen) return;
    const jamaahId = trackerData.id;
    let disposed = false;
    let inFlight = false;
    let controller: AbortController | null = null;
    const refresh = async () => {
      if (disposed || inFlight || document.visibilityState !== "visible") return;
      inFlight = true;
      controller = new AbortController();
      setIsRefreshingTracker(true);
      try {
        const response = await publicApi.post("/v1/guest/jamaah-detail/", { passport_number: passport }, { signal: controller.signal });
        if (disposed || !response.data?.data || response.data.data.id !== jamaahId) return;
        const data = response.data.data as GuestJamaahDetail;
        setTrackerData({ ...data, type: response.data.type });
        setTrackerSyncError(null);
        if (data.invoice_id) void fetchPaymentHistories(passport, controller.signal);
        if (!data.departure_completed_at && data.package_stage !== "journey_completed" && data.departure_information_stage !== "journey_completed") {
          void fetchChecklistData(passport, controller.signal);
        }
      } catch {
        if (!disposed && !controller.signal.aborted) setTrackerSyncError("Pembaruan otomatis belum berhasil. Data terakhir tetap ditampilkan; coba tombol Refresh.");
      } finally {
        if (!disposed) setIsRefreshingTracker(false);
        inFlight = false;
      }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    const interval = window.setInterval(() => void refresh(), 30_000);
    return () => {
      disposed = true;
      controller?.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [trackerData?.id, trackerPassportNumber, activeTab, showEditModal, showPhotoModal, paymentSessionOpen]);

  const handleUpdateData = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingEdit(true);
    try {
      const formData = new FormData();
      formData.append("auth_passport_number", trackerPassportNumber);

      // Append fields
      Object.keys(editFormData).forEach((key) => {
        if (editFormData[key] !== null && editFormData[key] !== undefined) {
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

      const response = await publicApi.patch("/v1/guest/jamaah-detail/", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const { type, data, message } = response.data;
      if (data) {
        setTrackerData({
          ...data,
          type
        });
        setEditFormData(data);
        setEditPassportPhoto(null);
        setEditKtpPhoto(null);

        if (editFormData.passport_number) setTrackerPassportNumber(editFormData.passport_number.toUpperCase());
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
    setIsDownloadingDoc(docType);
    setDownloadedDoc(null);
    try {
      const passport = trackerPassportNumber;
      const signal = trackerRequest.current?.signal;
      const result = await requestIssuedTravelDocument(passport, docType, signal);
      if (signal?.aborted) return;
      saveDocumentBlob(result.blob, result.filename);
      setDownloadedDoc(docType);
      setTimeout(() => setDownloadedDoc(null), 2500);
    } catch {
      toast.error("Gagal mengunduh dokumen perjalanan yang diterbitkan. Pastikan dokumen sudah diunggah admin dan coba lagi.");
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
        passportNumber: trackerPassportNumber || "-",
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
      if (!departureDate || !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) {
        return (
          <div className="text-center p-8 space-y-4">
            <div className="w-16 h-16 bg-brand-primary/5 border border-brand-primary/10 rounded-full flex items-center justify-center mx-auto text-brand-primary/60">
              <HelpCircle size={28} strokeWidth={1.5} />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-serif text-lg font-bold text-slate-900">Hasil Menunggu Input</h3>
              <p className="text-xs text-slate-500 font-normal max-w-xs mx-auto leading-relaxed">
                Lengkapi tanggal keberangkatan dan durasi 1–365 hari untuk melihat estimasi masa aktif visa.
              </p>
            </div>
          </div>
        );
      }

      const safeDaysRemaining = daysRemaining !== null ? (daysRemaining < 0 ? 0 : daysRemaining) : 0;

      return (
        <div className="w-full text-center space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-300">
          {/* Circular Progress Gauge */}
          <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
              <circle cx="80" cy="80" r={radius} className="stroke-slate-100" strokeWidth={strokeWidth} fill="transparent" />
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke={currentConfig?.ringColor || "#BD0050"}
                strokeWidth={strokeWidth}
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span className="text-4xl sm:text-5xl font-black font-serif text-slate-900 tracking-tight leading-none">
                {safeDaysRemaining}
              </span>
              <span className="text-[11px] font-bold text-brand-primary uppercase tracking-widest mt-1.5">
                Hari Tersisa
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 sm:p-5 flex flex-col items-center gap-1.5 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Estimasi Batas Akhir Visa (Expiry)
              </span>
              <span className="text-lg sm:text-xl font-bold font-serif text-slate-900">
                {expiryDate ? new Date(expiryDate).toLocaleDateString('id-ID', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                }) : "-"}
              </span>
            </div>

            {currentConfig && (
              <div className={`mx-auto max-w-md rounded-2xl p-4 sm:p-5 border text-left ${currentConfig.bgColor} ${currentConfig.borderColor} ${currentConfig.textColor} transition-all shadow-2xs`}>
                <div className="flex items-center gap-2 mb-1.5">
                  <AlertCircle size={16} className={currentConfig.iconColor} />
                  <span className="text-xs font-bold uppercase tracking-wider">{currentConfig.label}</span>
                </div>
                <p className="text-xs font-normal leading-relaxed text-slate-700">{currentConfig.description}</p>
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
            <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-slate-500 font-medium">Menghitung mundur keberangkatan bus...</p>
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
            <div className="w-16 h-16 bg-brand-primary/5 border border-brand-primary/10 rounded-full flex items-center justify-center mx-auto text-brand-primary/60">
              <Bus size={28} strokeWidth={1.5} />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-serif text-lg font-bold text-slate-900">Pilih Paket Keberangkatan</h3>
              <p className="text-xs text-slate-500 font-normal max-w-xs mx-auto leading-relaxed">
                Silakan pilih salah satu paket keberangkatan aktif di kolom kiri untuk melihat jadwal dan hitung mundur resmi.
              </p>
            </div>
          </div>
        );
      }

      const depDate = new Date(`${packageCountdown.departure_date}T00:00:00`);
      const displayRemaining = Math.abs(packageCountdown.days_remaining);
      const isDeparted = packageCountdown.status === "departed";
      const ringColor = isDeparted ? "#730031" : "#BD0050";
      const strokeOffset = 0;

      return (
        <div className="w-full text-center space-y-6 sm:space-y-7 animate-in fade-in zoom-in-95 duration-300">
          {/* Header Card Info */}
          <div className="w-full bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 sm:p-5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary text-[10px] font-bold uppercase tracking-wider">
                <Bus size={12} />
                <span>Paket Keberangkatan Resmi</span>
              </div>
              <h3 className="font-serif font-bold text-base sm:text-lg text-slate-900">
                {packageCountdown.package_name}
              </h3>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Calendar size={13} className="text-brand-primary shrink-0" />
                <span>
                  Jadwal: {depDate.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              </div>
            </div>
            <div className="shrink-0">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                isDeparted
                  ? "bg-amber-50 text-amber-800 border-amber-200/80"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200/80"
              }`}>
                {isDeparted ? "Jadwal Lewat" : "Terjadwal"}
              </span>
            </div>
          </div>

          {/* SVG Circular Progress Gauge */}
          <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
              <circle cx="80" cy="80" r={radius} className="stroke-slate-100" strokeWidth={strokeWidth} fill="transparent" />
              <circle
                cx="80"
                cy="80"
                r={radius}
                stroke={ringColor}
                strokeWidth={strokeWidth}
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span className="text-4xl sm:text-5xl font-black font-serif text-slate-900 tracking-tight leading-none">
                {displayRemaining}
              </span>
              <span className="text-[11px] font-bold text-brand-primary uppercase tracking-widest mt-1.5">
                {isDeparted ? "Hari Lewat" : "Hari Lagi"}
              </span>
            </div>
          </div>

          {/* Explanation & Status Card */}
          <div className="space-y-4">
            <p className="text-xs text-slate-500 font-medium max-w-sm mx-auto">
              {isDeparted
                ? `Tanggal keberangkatan yang tercatat telah berlalu ${displayRemaining} hari. Konfirmasikan progres aktual kepada tim layanan.`
                : `Hitung mundur menuju waktu keberangkatan rombongan bus menuju perbatasan Qatar.`}
            </p>

            <div className={`mx-auto w-full max-w-md rounded-2xl p-4 sm:p-5 border text-left transition-all shadow-2xs ${
              isDeparted
                ? "bg-amber-50/70 border-amber-200/80 text-amber-950"
                : "bg-brand-primary/5 border-brand-primary/20 text-slate-900"
            }`}>
              <div className="flex items-center gap-2 mb-1.5">
                {isDeparted ? (
                  <AlertCircle size={16} className="text-amber-700 shrink-0" />
                ) : (
                  <Clock size={16} className="text-brand-primary shrink-0" />
                )}
                <span className="text-xs font-bold uppercase tracking-wider">
                  {isDeparted ? "Jadwal Keberangkatan Telah Lewat" : "Persiapan Menuju Keberangkatan"}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                {isDeparted
                  ? "Gunakan tab Cek Pendaftaran & Visa untuk melihat progres aktual dan masa tinggal sesuai data pendaftaran Anda."
                  : "Jadwal bus telah terdaftar pada sistem MisyKat. Pastikan seluruh dokumen paspor dan administrasi Anda telah lengkap sebelum hari H."}
              </p>
            </div>
          </div>
        </div>
      );
    }
  };

  const completedTrip = trackerData?.type === 'full_package' && Boolean(
    trackerData.departure_completed_at || trackerData.package_stage === 'journey_completed' || trackerData.departure_information_stage === 'journey_completed'
  );

  return (
    <div className="min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white pb-24 lg:pb-16">
      {/* Navigation */}
      <Navbar activeKey="calculator" />

      {/* ─── 1. HERO HEADER (KONSISTEN DENGAN LANDING & DESIGN REFERENCE) ─── */}
      <section className="relative w-full min-h-[460px] sm:min-h-[540px] md:min-h-[600px] lg:min-h-[680px] flex items-center justify-center overflow-hidden pt-24 sm:pt-28 lg:pt-32 pb-16 sm:pb-20 lg:pb-28">
        {/* Background Image & Atmospheric Warm Sunset Layers */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/Background_SectionHero_MenuLayanan.jpeg"
            alt="Doha Skyline Qatar Architecture"
            className="w-full h-full object-cover object-[center_35%] pointer-events-none select-none"
            fetchPriority="high"
          />

          {/* Top Navbar Dark Gradient Transition */}
          <div className="absolute top-0 left-0 right-0 w-full pointer-events-none select-none z-[1]">
            <img
              src="/assets/TopBackgroundNavbar_heroSection.png"
              alt="Top Navbar Shadow"
              className="w-full h-32 sm:h-44 md:h-56 lg:h-64 object-fill object-top select-none pointer-events-none opacity-85 mix-blend-multiply"
            />
          </div>

          {/* Brand Overlays: Darkening for text contrast + Brand Maroon Tint */}
          <div className="absolute inset-0 bg-black/40 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/25 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade ke bg-brand-bg */}
          <div className="absolute bottom-0 left-0 right-0 h-36 sm:h-48 md:h-56 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-45% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Content Container (Standard width 1280px) */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 text-center text-white">
          <div className="max-w-3xl mx-auto space-y-4">
            {/* Eyebrow Badge Pill */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#5A2C17]/75 backdrop-blur-md border border-[#C68D37]/50 text-[#F5DE98] text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-sm">
              <span>MISYKAT UTILITY & STATUS</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-serif font-bold text-white tracking-tight leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
              Lacak Pembayaran & Cek<br className="hidden sm:inline" /> Status Visa
            </h1>

            {/* Subtitle */}
            <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
              Cek rekapitulasi data pembayaran paket, status e-visa transit Qatar, serta validitas jadwal keberangkatan bus Anda secara real-time.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-20 pb-8">

        {/* TAB SWITCHER CAPSULE */}
        <div className="flex justify-center -mt-7 sm:-mt-8 mb-8 relative z-30 px-2">
          <div className="!bg-white border border-slate-200/90 rounded-2xl sm:rounded-full p-1.5 shadow-xs flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setActiveTab("tracker");
                resetTracker();
              }}
              className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === "tracker"
                  ? "!bg-brand-primary !text-white shadow-xs"
                  : "!bg-transparent !text-slate-600 hover:!text-slate-900 hover:!bg-slate-50"
              }`}
            >
              <Ticket size={14} className={activeTab === "tracker" ? "text-white" : "text-slate-400"} />
              <span>Cek Pendaftaran & Visa</span>
              {activeTab === "tracker"}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("manual");
                resetManual();
              }}
              className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === "manual"
                  ? "!bg-brand-primary !text-white shadow-xs"
                  : "!bg-transparent !text-slate-600 hover:!text-slate-900 hover:!bg-slate-50"
              }`}
            >
              <Calendar size={14} className={activeTab === "manual" ? "text-white" : "text-slate-400"} />
              <span>Hitung Mandiri (Visa)</span>
              {activeTab === "manual"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("package")}
              className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-full text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === "package"
                  ? "!bg-brand-primary !text-white shadow-xs"
                  : "!bg-transparent !text-slate-600 hover:!text-slate-900 hover:!bg-slate-50"
              }`}
            >
              <Bus size={14} className={activeTab === "package" ? "text-white" : "text-slate-400"} />
              <span>Keberangkatan Paket</span>
              {activeTab === "package"}
            </button>
          </div>
        </div>

        {/* TAB 1: DETAIL & TRACKER JAMAAH */}
        {activeTab === "tracker" && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* INITIAL STATE & SEARCH FORM */}
            {!trackerData && !isLoadingTracker && (
              <>
                {/* 1. Main Tracker Search Card */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-10 lg:p-12 shadow-xs text-center animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <form onSubmit={handleCheckVisa} className="space-y-6">
                    <div className="space-y-2.5">
                      <div className="w-13 h-13 sm:w-14 sm:h-14 bg-[#F6EFF1] text-brand-primary rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-2xs border border-brand-primary/10">
                        <Ticket size={24} className="rotate-[-6deg]" />
                      </div>
                      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                        Cek Pendaftaran & Status Visa
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto font-normal leading-relaxed">
                        Masukkan nomor paspor resmi Anda untuk memeriksa rekapitulasi status pembayaran, validitas e-visa transit Qatar, dan manifes bus Anda.
                      </p>
                    </div>

                    <div className="space-y-3.5 max-w-xl mx-auto text-left">
                      <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                        NOMOR PASPOR RESMI
                      </label>

                      <div className="relative">
                        <Camera size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Masukkan nomor paspor terdaftar"
                          className="w-full bg-white border border-slate-300 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 text-sm font-semibold tracking-wider text-slate-800 placeholder:text-slate-400 uppercase transition-all shadow-2xs"
                          value={trackerPassportNumber}
                          onChange={(e) => {
                            resetTracker();
                            setTrackerPassportNumber(e.target.value.toUpperCase());
                            if (trackerError) setTrackerError(null);
                          }}
                        />
                      </div>

                      {/* Petunjuk pencarian & Quick test chips */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs text-slate-500 pt-1">
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <span className="text-slate-400 font-bold">ⓘ</span>
                          <span>Gunakan nomor paspor terdaftar.</span>
                        </div>

                        {/* Quick test chips per reference mockup */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-slate-400 font-medium">Coba:</span>
                          <button
                            type="button"
                            onClick={() => {
                              resetTracker();
                              setTrackerPassportNumber("DEMO010002");
                              void handleCheckVisa(undefined, "DEMO010002");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors border border-slate-200/80 cursor-pointer"
                          >
                            <span className="font-semibold text-slate-900">DEMO010002</span>
                            <span className="text-[10px] text-emerald-700 font-semibold">(Lunas)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resetTracker();
                              setTrackerPassportNumber("DEMO010001");
                              void handleCheckVisa(undefined, "DEMO010001");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors border border-slate-200/80 cursor-pointer"
                          >
                            <span className="font-semibold text-slate-900">DEMO010001</span>
                            <span className="text-[10px] text-amber-700 font-semibold">(Menunggu)</span>
                          </button>
                        </div>
                      </div>

                      {trackerError && (
                        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex gap-3 text-rose-700 animate-in fade-in duration-200">
                          <AlertCircle size={18} className="shrink-0 mt-0.5" />
                          <p className="text-xs font-semibold leading-relaxed">{trackerError}</p>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isLoadingTracker}
                        className="w-full !bg-brand-primary hover:!bg-[#72112e] active:scale-[0.99] !text-white font-bold py-3.5 sm:py-4 px-6 rounded-xl shadow-xs transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed text-sm tracking-wide mt-2 cursor-pointer"
                      >
                        <Search size={18} strokeWidth={2.5} />
                        <span>{isLoadingTracker ? "Mencari Data..." : "Cek Detail Jamaah"}</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* 2. 3 Trust / Feature Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Card 1: Data Terenkripsi 256-bit */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 text-left flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#F6EFF1] text-brand-primary flex items-center justify-center border border-brand-primary/10">
                        <Lock size={18} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200/80">
                        PROTECTED
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-bold text-slate-900 text-sm mb-1.5">Data Terenkripsi 256-bit</h3>
                      <p className="text-xs text-slate-600 font-normal leading-relaxed">
                        Privasi identitas dan paspor jamaah terjamin aman dengan standar proteksi bank.
                      </p>
                    </div>
                  </div>

                  {/* Card 2: Sinkronisasi Real-Time */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 text-left flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200/60">
                        <RefreshCw size={18} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200/80">
                        LIVE SYNC
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-bold text-slate-900 text-sm mb-1.5">Sinkronisasi Real-Time</h3>
                      <p className="text-xs text-slate-600 font-normal leading-relaxed">
                        Terhubung langsung dengan manifes armada bus & imigrasi Arab Saudi - Qatar.
                      </p>
                    </div>
                  </div>

                  {/* Card 3: Bantuan Kendala 24 Jam */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 text-left flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200/60">
                        <Headphones size={18} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/80">
                        ONLINE 24/7
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-bold text-slate-900 text-sm mb-1.5">Bantuan Kendala 24 Jam</h3>
                      <p className="text-xs text-slate-600 font-normal leading-relaxed">
                        Tim support siap membantu via WhatsApp operasional jika ada kendala paspor.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Panduan Informasi Resmi & Ketentuan Exit Qatar Card */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 sm:p-8">
                  {/* Eyebrow */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-bold uppercase tracking-wider mb-3">
                    <span>ⓘ</span>
                    <span>PANDUAN INFORMASI RESMI</span>
                  </div>

                  {/* Header row with FAQ link */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 mb-1">
                        Panduan Informasi Resmi & Ketentuan Exit Qatar
                      </h2>
                      <p className="text-xs text-slate-600 font-normal">
                        Ketahui syarat mutlak dokumen dan jadwal sebelum keberangkatan rombongan bus.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/infoterkini')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold !text-slate-700 !bg-white hover:!bg-slate-50 transition-colors shrink-0 cursor-pointer shadow-2xs"
                    >
                      <span>Baca FAQ Selengkapnya</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  {/* 3 Step Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Step 1 */}
                    <div className="bg-slate-50/70 rounded-xl border border-slate-200/70 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-md">
                            LANGKAH 01
                          </span>
                          <div className="w-7 h-7 rounded-lg bg-rose-100/60 text-brand-primary flex items-center justify-center">
                            <Bookmark size={14} />
                          </div>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-base mb-1.5 leading-snug">
                          Masa Berlaku Paspor Minimal 6 Bulan
                        </h4>
                        <p className="text-[11px] sm:text-xs text-slate-600 font-normal leading-relaxed mb-4">
                          Pastikan paspor Anda masih memiliki masa berlaku minimal 6 bulan saat hari keberangkatan menuju perbatasan Salwa - Abu Samra.
                        </p>
                      </div>
                      <div className="border-t border-slate-200/80 pt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 size={13} />
                        <span>Wajib Paspor Asli</span>
                      </div>
                    </div>

                    {/* Step 2 */}
                    <div className="bg-slate-50/70 rounded-xl border border-slate-200/70 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-md">
                            LANGKAH 02
                          </span>
                          <div className="w-7 h-7 rounded-lg bg-amber-100/60 text-amber-700 flex items-center justify-center">
                            <FileText size={14} />
                          </div>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-base mb-1.5 leading-snug">
                          Penerbitan E-Visa Qatar H-3
                        </h4>
                        <p className="text-[11px] sm:text-xs text-slate-600 font-normal leading-relaxed mb-4">
                          Bagi paket Bus + Visa, e-visa akan diterbitkan tim MisyKat H-3 sebelum jadwal perjalanan dan otomatis tersinkron di sistem ini.
                        </p>
                      </div>
                      <div className="border-t border-slate-200/80 pt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                        <RefreshCw size={13} />
                        <span>Otomatis via Sistem</span>
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div className="bg-slate-50/70 rounded-xl border border-slate-200/70 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                            LANGKAH 03
                          </span>
                          <div className="w-7 h-7 rounded-lg bg-emerald-100/60 text-emerald-700 flex items-center justify-center">
                            <Ticket size={14} />
                          </div>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-base mb-1.5 leading-snug">
                          Verifikasi Manifes di Basecamp Mekkah
                        </h4>
                        <p className="text-[11px] sm:text-xs text-slate-600 font-normal leading-relaxed mb-4">
                          Tunjukkan hasil tangkapan layar status terverifikasi ini kepada kru bus MisyKat di basecamp titik kumpul saat boarding.
                        </p>
                      </div>
                      <div className="border-t border-slate-200/80 pt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-brand-primary">
                        <Ticket size={13} />
                        <span>Boarding Pass Resmi</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* SKELETON LOADING STATE */}
            {isLoadingTracker && (
              <div className="bg-white border border-slate-100 rounded-3xl p-8 sm:p-12 shadow-sm">
                <div className="space-y-8 animate-pulse max-w-xl mx-auto">
                  <div className="border-b border-gray-100 pb-5 space-y-2 text-center">
                    <div className="h-6 bg-gray-200 rounded-md w-1/3 mx-auto"></div>
                    <div className="h-4 bg-gray-200 rounded-md w-2/3 mx-auto"></div>
                  </div>
                  <div className="h-28 bg-gray-200 rounded-2xl w-full"></div>
                </div>
              </div>
            )}

            {/* SUCCESS STATE - DETAIL JAMAAH */}
            {trackerData && !isLoadingTracker && (
              <div className="bg-white border border-slate-100 rounded-3xl p-4 sm:p-6 lg:p-8 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.06)]">
              <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500" role="status">
                  <span>{isRefreshingTracker ? "Memperbarui data dari server…" : "Data diperbarui otomatis saat halaman aktif."}</span>
                  {trackerSyncError && <span className="text-amber-800">{trackerSyncError}</span>}
                </div>
                <GuestTrackerOverview
                  key={trackerData.id}
                  data={trackerData}
                  passport={trackerPassportNumber}
                  onRefresh={() => void handleCheckVisa()}
                  onBack={resetTracker}
                  onEdit={() => setShowEditModal(true)}
                  onPhotos={() => { setEditPassportPhoto(null); setEditKtpPhoto(null); setShowPhotoModal(true); }}
                />
                <PrivateRegistrationDocuments jamaahId={trackerData.id} serviceType={trackerData.type || trackerData.service_type}/>

                {/* --- Dokumen Perjalanan yang diterbitkan admin --- */}
                {(trackerData.has_visa_document || trackerData.has_ticket_document) && (
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col gap-3 shadow-xs">
                    <div className="flex items-center gap-2 mb-1">
                      <FileText size={16} className="text-brand-primary" />
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-widest">
                        Dokumen Perjalanan Resmi (Diterbitkan Admin)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {trackerData.has_visa_document && (
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc("visa")}
                          disabled={isDownloadingDoc === "visa"}
                          className={`!min-h-0 flex items-center justify-center gap-2.5 p-4 rounded-2xl text-xs font-bold transition-all shadow-2xs border cursor-pointer ${
                            downloadedDoc === "visa"
                              ? "!border-emerald-300 !text-emerald-700 !bg-emerald-50"
                              : isDownloadingDoc === "visa"
                                ? "!border-slate-200 !text-slate-400 !bg-slate-50 cursor-wait"
                                : "!border-slate-200 !bg-white !text-slate-800 hover:!border-brand-primary hover:!text-brand-primary hover:!bg-amber-50/20"
                          }`}
                        >
                          {isDownloadingDoc === "visa" ? (
                            <><Loader2 size={16} className="animate-spin text-brand-primary" /> Mengunduh Visa...</>
                          ) : downloadedDoc === "visa" ? (
                            <><CheckCircle size={16} className="text-emerald-600" /> Berhasil Diunduh!</>
                          ) : (
                            <><FileText size={16} className="text-brand-primary" /> Unduh Dokumen Visa Terbit</>
                          )}
                        </button>
                      )}
                      {trackerData.has_ticket_document && (
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc("ticket")}
                          disabled={isDownloadingDoc === "ticket"}
                          className={`!min-h-0 flex items-center justify-center gap-2.5 p-4 rounded-2xl text-xs font-bold transition-all shadow-2xs border cursor-pointer ${
                            downloadedDoc === "ticket"
                              ? "!border-emerald-300 !text-emerald-700 !bg-emerald-50"
                              : isDownloadingDoc === "ticket"
                                ? "!border-slate-200 !text-slate-400 !bg-slate-50 cursor-wait"
                                : "!border-slate-200 !bg-white !text-slate-800 hover:!border-brand-primary hover:!text-brand-primary hover:!bg-amber-50/20"
                          }`}
                        >
                          {isDownloadingDoc === "ticket" ? (
                            <><Loader2 size={16} className="animate-spin text-brand-primary" /> Mengunduh Tiket...</>
                          ) : downloadedDoc === "ticket" ? (
                            <><CheckCircle size={16} className="text-emerald-600" /> Berhasil Diunduh!</>
                          ) : (
                            <><Ticket size={16} className="text-brand-primary" /> Unduh Tiket Perjalanan Terbit</>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* ── Checklist Kesiapan Keberangkatan H-7 ── */}
                {isLoadingChecklist && (
                  <div className="mt-6 flex items-center gap-2 text-sm text-gray-400 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    <Loader2 size={14} className="animate-spin" /> Memuat data checklist keberangkatan...
                  </div>
                )}
                {!completedTrip && !isLoadingChecklist && checklistData && (
                  <DepartureChecklistPanel
                    data={checklistData}
                    onChecklistUpdated={(updated) =>
                      setChecklistData((prev) => prev ? { ...prev, ...updated } : prev)
                    }
                  />
                )}
                {trackerData.type === 'full_package' && (() => {
                  const rawCurrency = trackerData.currency === "SAR" ? "SAR" : "IDR";
                  const totalAmt = parseFloat(String(trackerData.total_amount || 0));
                  const remAmt = parseFloat(String(trackerData.remaining_amount ?? trackerData.total_amount ?? 0));
                  const paidDiff = moneyDifference(trackerData.total_amount, trackerData.remaining_amount);
                  const paidAmt = paidDiff !== null ? paidDiff : Math.max(0, totalAmt - remAmt);
                  const percentPaid = totalAmt > 0 ? Math.min(100, Math.max(0, Math.round(((totalAmt - remAmt) / totalAmt) * 100))) : 0;
                  const invoiceInfo = trackerData.invoice_status ? INVOICE_STATUS_MAP[trackerData.invoice_status] : null;

                  const formatClean = (val: number | string | null | undefined, cur?: string | null) => {
                    const c = (cur || rawCurrency) === "SAR" ? "SAR" : "Rp";
                    const num = typeof val === "number" ? val : parseFloat(String(val || 0));
                    if (isNaN(num)) return "—";
                    return `${c} ${new Intl.NumberFormat("id-ID").format(num)}`;
                  };

                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 items-stretch">

                      {/* ════════════════════════════════════════════════════════════
                          KOLOM 1: STATUS TAGIHAN & KEUANGAN
                      ════════════════════════════════════════════════════════════ */}
                      <div className="min-w-0 bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/90 shadow-xs flex flex-col justify-between">
                        <div className="space-y-5">
                          {/* Header Invoice */}
                          <div className="flex flex-col items-start border-b border-slate-100 pb-4 gap-3">
                            <div className="flex items-center gap-3 min-w-0 w-full">
                              <div className="w-11 h-11 bg-brand-primary/10 text-brand-primary border border-brand-primary/20 rounded-xl flex items-center justify-center shrink-0 shadow-2xs">
                                <CreditCard size={20} />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                                  INVOICE &amp; KEUANGAN
                                </span>
                                <h4 className="font-serif text-lg font-bold text-slate-900 leading-snug break-words">
                                  Tagihan Layanan Perjalanan
                                </h4>
                              </div>
                            </div>

                            {invoiceInfo ? (
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap ${invoiceInfo.bg} ${invoiceInfo.color} border border-current/20 shadow-2xs`}>
                                {invoiceInfo.label}
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">-</span>
                            )}
                          </div>

                          {/* Progress Pelunasan */}
                          <div className="space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-slate-600">Progres Pelunasan Tagihan</span>
                              <span className="font-bold text-brand-primary font-mono text-xs sm:text-sm">
                                {percentPaid}% Terbayar
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-brand-primary via-[#BD0050] to-emerald-600 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${percentPaid}%` }}
                              />
                            </div>
                          </div>

                          {/* Tabel Rincian Biaya (Bersih, Rapi, Non-Breaking) */}
                          <div className="border border-slate-100 rounded-xl divide-y divide-slate-100 overflow-hidden bg-slate-50/40">
                            <div className="flex items-center justify-between px-4 py-3 text-xs sm:text-sm">
                              <span className="text-slate-500">Total Tagihan Paket</span>
                              <span className="font-semibold text-slate-900 font-mono whitespace-nowrap">
                                {formatClean(trackerData.total_amount)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between px-4 py-3 text-xs sm:text-sm">
                              <span className="text-slate-500">Telah Dibayarkan (DP/Cicilan)</span>
                              <span className="font-bold text-emerald-600 font-mono whitespace-nowrap">
                                {formatClean(paidAmt)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between px-4 py-3.5 bg-brand-primary/[0.03]">
                              <div className="pr-2">
                                <span className="text-xs font-bold text-slate-800 block">Sisa Tagihan Pelunasan</span>
                                <span className="text-[10px] text-slate-400 block">Wajib dilunasi sebelum jadwal keberangkatan</span>
                              </div>
                              <span className="text-base sm:text-lg font-black font-mono text-brand-primary whitespace-nowrap shrink-0">
                                {formatClean(trackerData.remaining_amount)}
                              </span>
                            </div>
                          </div>

                          {/* Action Button Bayar Sisa Tagihan */}
                          {trackerData.invoice_status !== 'fully_paid' && trackerData.remaining_amount && Number(trackerData.remaining_amount) > 0 && (
                            <div>
                              {trackerData.status === 'unverified' || trackerData.status === 'pending_approval' ? (
                                <div className="text-center py-2.5 px-3 bg-amber-50/90 border border-amber-200/90 rounded-xl text-amber-800 text-xs font-medium">
                                  Menunggu persetujuan data dari admin sebelum pelunasan dibuka.
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (booking.currentInvoice?.invoice_number === trackerData.invoice_number && booking.currentJamaah?.id === trackerData.id && booking.registrationToken) {
                                      navigate('/package-payment/' + encodeURIComponent(trackerData.invoice_number!));
                                    } else {
                                      setPaymentCode("");
                                      setPaymentCodeSent(false);
                                      setDemoPaymentCode("");
                                      setPaymentSessionError("");
                                      setPaymentSessionOpen(true);
                                    }
                                  }}
                                  className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold text-white bg-brand-primary hover:bg-[#730031] shadow-xs hover:shadow transition-all cursor-pointer active:scale-[0.98]"
                                >
                                  <CreditCard size={16} />
                                  <span>Bayar Sisa Tagihan Sekarang</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Riwayat Pembayaran & Cicilan (Lapang, Teks Wrap Terkontrol) */}
                        <div className="border-t border-slate-100 pt-4 mt-5 space-y-2.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                            Riwayat Pembayaran &amp; Cicilan
                          </span>
                          {isLoadingHistories ? (
                            <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                              <Loader2 size={14} className="animate-spin text-brand-primary" /> Memuat riwayat pembayaran...
                            </div>
                          ) : paymentHistories && paymentHistories.length > 0 ? (
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {paymentHistories
                                .filter(h => h.payment_type === 'installment' || h.payment_type === 'dp')
                                .map((h: any, idx: number) => (
                                  <div key={idx} className="flex items-center justify-between gap-3 bg-slate-50/70 rounded-xl px-3.5 py-2.5 border border-slate-100">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className={`w-2 h-2 rounded-full shrink-0 ${h.status === 'success' ? 'bg-emerald-500' : h.status === 'pending' ? 'bg-amber-400' : 'bg-red-400'}`} />
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-800 truncate">
                                          {h.payment_type === 'dp' ? 'Pembayaran Uang Muka (DP)' : 'Cicilan Tagihan'}
                                        </p>
                                        <p className="text-[11px] text-slate-400">
                                          {new Date(h.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </p>
                                      </div>
                                    </div>
                                    <span className={`text-xs font-bold font-mono whitespace-nowrap shrink-0 text-right ${h.status === 'success' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                      {formatClean(h.amount, h.currency)}
                                    </span>
                                  </div>
                                ))}
                            </div>
                          ) : (
                            <div className="text-xs text-slate-400 italic py-1">
                              Belum ada rincian cicilan tambahan tercatat.
                            </div>
                          )}
                        </div>
                      </div>

                      {/* ════════════════════════════════════════════════════════════
                          KOLOM 2: ALOKASI BUS & BOARDING PASS
                      ════════════════════════════════════════════════════════════ */}
                      <div className="min-w-0 bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/90 shadow-xs flex flex-col justify-between">
                        <div className="space-y-5">
                          {/* Header: Bus & Kursi */}
                          <div className="flex flex-col items-start border-b border-slate-100 pb-4 gap-3">
                            <div className="flex items-center gap-3 min-w-0 w-full">
                              <div className="w-11 h-11 bg-brand-primary/10 text-brand-primary border border-brand-primary/20 rounded-xl flex items-center justify-center shrink-0 shadow-2xs">
                                <Bus size={20} />
                              </div>
                              <div className="min-w-0">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                                  LOGISTIK &amp; ARMADA
                                </span>
                                <h4 className="font-serif text-lg font-bold text-slate-900 leading-snug break-words">
                                  Alokasi Bus &amp; Boarding Pass
                                </h4>
                              </div>
                            </div>

                            {trackerData.bus_number && trackerData.seat_number ? (
                              <span className="text-xs font-bold whitespace-nowrap bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200/80 shadow-2xs">
                                Kursi Terkonfirmasi
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">Dalam Proses</span>
                            )}
                          </div>

                          {/* Visual Card Alokasi Kursi & Bus */}
                          <div className="bg-slate-50/70 rounded-xl p-4 border border-slate-100 space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div className="bg-white p-3 rounded-lg border border-slate-200/70 shadow-2xs text-center">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Armada Bus</span>
                                <span className="font-serif text-base font-bold text-slate-900 block mt-0.5">
                                  {trackerData.bus_number ? `Bus ${String(trackerData.bus_number).replace(/^Bus\s*/i, '')}` : '—'}
                                </span>
                              </div>
                              <div className="bg-white p-3 rounded-lg border border-slate-200/70 shadow-2xs text-center">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Nomor Kursi</span>
                                <span className="font-serif text-base font-bold text-brand-primary block mt-0.5">
                                  {trackerData.seat_number ? `Kursi No. ${trackerData.seat_number}` : '—'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5 px-0.5">
                              <span>Rute: Makkah ➔ Abu Samra ➔ Doha</span>
                              <span className="font-medium text-slate-700">Bus Full AC &amp; Bagasi</span>
                            </div>
                          </div>

                          {/* Boarding QR / Status Display (Elegansi E-Ticket) */}
                          <div className="flex-1 flex flex-col items-center justify-center text-center py-2">
                            {completedTrip ? (
                              <div className="space-y-2.5 py-4 max-w-xs">
                                <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-2xs">
                                  <CheckCircle2 size={24} />
                                </div>
                                <h5 className="font-serif text-base font-bold text-slate-900">Perjalanan Telah Selesai</h5>
                                <p className="text-xs leading-relaxed text-slate-500 font-normal">
                                  Sesi keberangkatan bus telah ditutup untuk jadwal ini. Berkas perjalanan Anda tersimpan di sistem.
                                </p>
                              </div>
                            ) : trackerData.is_checked_in ? (
                              <div className="flex flex-col items-center gap-2 py-4">
                                <div className="w-14 h-14 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-2xs">
                                  <CheckCircle2 size={28} />
                                </div>
                                <h5 className="font-serif text-base font-bold text-emerald-800">Sudah Melakukan Check-in</h5>
                                {trackerData.check_in_time && (
                                  <span className="text-xs text-emerald-700 font-medium bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                                    Diverifikasi: {new Date(trackerData.check_in_time).toLocaleString('id-ID')}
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
                                <div className="bg-white p-3 rounded-2xl border border-amber-200/80 shadow-xs">
                                  <QRCodeSVG
                                    id="guest-qr-code"
                                    value={trackerData.qr_token!}
                                    size={140}
                                    level="H"
                                    includeMargin
                                  />
                                </div>
                                <p className="text-xs text-slate-500 leading-relaxed px-4 max-w-xs">
                                  Tunjukkan QR Code ini kepada kru bus MisyKat saat proses boarding di titik kumpul.
                                </p>
                                <button
                                  type="button"
                                  onClick={handleDownloadQR}
                                  disabled={isDownloadingQR}
                                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer ${
                                    downloadedQR
                                      ? "bg-emerald-600 text-white"
                                      : isDownloadingQR
                                        ? "bg-slate-200 text-slate-400 cursor-wait"
                                        : "bg-brand-primary hover:bg-[#730031] text-white active:scale-[0.98]"
                                  }`}
                                >
                                  {isDownloadingQR ? (
                                    <><Loader2 size={14} className="animate-spin text-amber-200" /> Menyiapkan Tiket...</>
                                  ) : downloadedQR ? (
                                    <><CheckCircle size={14} /> Berhasil Diunduh!</>
                                  ) : (
                                    <><Download size={14} /> Download Tiket QR</>
                                  )}
                                </button>
                              </div>
                            ) : (
                              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-5 flex flex-col items-center gap-2.5 max-w-sm w-full">
                                <div className="w-12 h-12 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary rounded-full flex items-center justify-center shadow-2xs">
                                  <Ticket size={22} />
                                </div>
                                <div className="space-y-1">
                                  <h5 className="font-serif text-base font-bold text-slate-900">E-Ticket &amp; QR Boarding</h5>
                                  <p className="text-xs text-slate-500 font-normal leading-relaxed">
                                    {trackerData.status === "pending_approval" || trackerData.status === "unverified"
                                      ? "Pendaftaran Anda masih dalam antrean verifikasi & persetujuan admin."
                                      : "Barcode QR boarding pass akan otomatis aktif dan dapat diunduh setelah sisa tagihan dilunasi."}
                                  </p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-primary bg-brand-primary/5 px-3 py-1 rounded-full border border-brand-primary/15 whitespace-nowrap">
                                  Menunggu Pelunasan (Sisa: {formatClean(trackerData.remaining_amount)})
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Titik Kumpul & Petunjuk Keberangkatan */}
                        <div className="border-t border-slate-100 pt-3.5 mt-5 flex items-center justify-between text-xs text-slate-600 bg-slate-50/60 px-4 py-3 rounded-xl border border-slate-100">
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin size={15} className="text-brand-primary shrink-0" />
                            <span className="truncate">Titik Kumpul: <strong className="text-slate-900">Aziziyah, Makkah</strong></span>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap shrink-0">Stand by H-3 Jam</span>
                        </div>
                      </div>

                    </div>
                  );
                })()}

                </div>
              </div>
            )}
          </div>
        )}


        {activeTab !== "tracker" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">

            {/* LEFT COLUMN: Input Form */}
            <div className="md:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-6 lg:p-8 shadow-xs space-y-6">

              {activeTab === "manual" ? (
                <>
                  <h2 className="font-serif text-xl font-bold text-slate-900 flex items-center gap-2.5">
                    <Timer size={20} strokeWidth={2} className="text-brand-primary" /> Parameter Hitung Mandiri
                  </h2>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label htmlFor="manual-departure-date" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                        Tanggal Keberangkatan
                      </label>
                      <div className="relative">
                        <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="date"
                          id="manual-departure-date"
                          className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 text-sm font-semibold text-slate-800 transition-all cursor-pointer shadow-xs"
                          value={departureDate}
                          onChange={(e) => setDepartureDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="manual-duration-days" className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                        Durasi Masa Aktif (Hari)
                      </label>
                      <input
                        type="number"
                        id="manual-duration-days"
                        aria-invalid={!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365}
                        placeholder={defaultDuration.toString()}
                        min="1"
                        max="365"
                        className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 px-4 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 text-sm font-semibold text-slate-800 transition-all shadow-xs"
                        value={durationDays}
                        onChange={(e) => setDurationDays(Number(e.target.value))}
                      />
                      {(!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 365) && <p role="alert" className="text-xs text-rose-700">Masukkan durasi 1–365 hari dalam bilangan bulat.</p>}
                    </div>
                  </div>

                  <div className="bg-amber-50/80 rounded-2xl p-4 flex gap-3 border border-amber-200/60">
                    <ShieldCheck size={20} className="text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-amber-900/80 font-medium leading-relaxed">
                      Hasil kalkulasi bersifat informatif. Selalu periksa kembali dengan tanggal cetak visa resmi yang tertera di paspor Anda.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-serif text-xl font-bold text-slate-900 flex items-center gap-2.5">
                    <Calendar size={20} strokeWidth={2} className="text-brand-primary" /> Pilih Jadwal Keberangkatan
                  </h2>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                        Nama Paket Keberangkatan
                      </label>
                      {hasPackageError && <div role="alert" className="mb-3 text-sm text-rose-700">Daftar paket belum dapat dimuat. <button type="button" onClick={() => void getAllData()} className="rounded-lg px-3 py-2 text-white">Coba lagi</button></div>}
                      {isLoadingServices ? (
                        <div className="w-full bg-slate-50 py-3.5 px-4 rounded-2xl text-xs text-slate-400 border border-slate-100">
                          Memuat daftar paket...
                        </div>
                      ) : (
                        <select
                          className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 px-4 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 text-sm font-semibold text-slate-800 transition-all cursor-pointer shadow-xs"
                          value={selectedPackageId}
                          onChange={(e) => setSelectedPackageId(e.target.value)}
                        >
                          <option value="">Pilih Paket</option>
                          {services.filter(s => s.is_active && s.package_type === "full_package").map((service) => (
                            <option key={service.id} value={service.id}>
                              {service.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

{selectedPackageId && (
                    <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3 animate-in fade-in duration-200">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Informasi Operasional Rombongan
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                          <span className="text-slate-500">Rute Perjalanan</span>
                          <span className="font-semibold text-slate-900">Saudi ➔ Abu Samra ➔ Doha</span>
                        </div>
                        <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                          <span className="text-slate-500">Titik Kumpul</span>
                          <span className="font-semibold text-slate-900">Aziziyah, Makkah</span>
                        </div>
                        <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                          <span className="text-slate-500">Armada Transportasi</span>
                          <span className="font-semibold text-slate-900">Bus Eksekutif Full AC</span>
                        </div>
                        <div className="flex justify-between items-center py-1">
                          <span className="text-slate-500">Handling Lapangan</span>
                          <span className="font-semibold text-slate-900">Muthawwif &amp; Imigrasi</span>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-slate-500">Informasi rute ini merupakan gambaran layanan umum. Konfirmasikan titik kumpul dan armada untuk jadwal Anda kepada petugas.</p>
                    </div>
                  )}

                  <div className="bg-amber-50/80 rounded-2xl p-4 flex gap-3 border border-amber-200/60">
                    <ShieldCheck size={20} className="text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-amber-900/80 font-medium leading-relaxed">
                      Hitung mundur resmi jadwal bus yang telah dijadwalkan oleh sistem MisyKat.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* RIGHT COLUMN: Results Display */}
            <div className="md:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-6 lg:p-8 shadow-xs flex flex-col items-center justify-center min-h-[380px] relative overflow-hidden">
              {renderResults()}
            </div>

          </div>
        )}

      </main>

      {/* ─── 6. CALL TO ACTION CONTAINER (KONSISTEN DENGAN BRAND THEME) ──────── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="relative rounded-2xl sm:rounded-3xl bg-brand-primary p-8 sm:p-12 lg:p-14 text-center text-white overflow-hidden shadow-xl border border-white/10">
          {/* Subtle Brand Radial Glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#730031_0%,transparent_75%)] opacity-80 pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            {/* Top Eyebrow Tag */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-bold mb-4 backdrop-blur-xs border border-white/15">
              <MessageCircle size={13} className="text-brand-gold" />
              <span>Pusat Bantuan Jamaah 24/7</span>
            </div>

            {/* Title */}
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight leading-snug mb-3">
              Butuh Bantuan Terkait Pengecekan Status atau Visa?
            </h2>

            {/* Description */}
            <p className="text-xs sm:text-sm text-white/85 font-normal leading-relaxed mb-7 sm:mb-8 max-w-xl mx-auto">
              Jika paspor Anda belum terdaftar atau terdapat kendala pencarian data pembayaran dan jadwal bus, tim support MisyKat Group siap membantu Anda 24 jam.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <a
                href="/kontak"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3.5 !bg-brand-gold hover:brightness-110 active:scale-95 !text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle size={16} />
                <span>Hubungi Helpdesk WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => navigate("/kontak")}
                className="w-full sm:w-auto px-6 py-3.5 !bg-white/10 hover:!bg-white/20 active:scale-95 !text-white font-bold text-xs sm:text-sm rounded-xl transition-all border border-white/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Headphones size={16} />
                <span>Bantuan & FAQ</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <Footer />

      {/* PHOTO-ONLY QUICK UPDATE MODAL */}
      <Dialog open={paymentSessionOpen} onOpenChange={(open) => { if (!paymentSessionBusy) setPaymentSessionOpen(open); }}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-2xl bg-white p-5 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-brand-primary">Verifikasi Pembayaran</DialogTitle>
            <DialogDescription>Untuk membuka pelunasan invoice {trackerData?.invoice_number}, verifikasi nomor WhatsApp yang tercatat saat pendaftaran.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {!paymentCodeSent ? (
              <button type="button" disabled={paymentSessionBusy} onClick={async () => {
                if (!trackerData?.invoice_number) return;
                setPaymentSessionBusy(true); setPaymentSessionError("");
                try {
                  const response = await publicApi.post('/v1/guest/payment-session/', { invoice_number: trackerData.invoice_number, passport_number: trackerPassportNumber.trim().toUpperCase() });
                  setDemoPaymentCode(typeof response.data?.demo_code === 'string' ? response.data.demo_code : '');
                  setPaymentCodeSent(true);
                } catch (error: any) {
                  setPaymentSessionError(error?.response?.data?.detail || 'Kode belum dapat dikirim. Hubungi operator untuk melanjutkan.');
                } finally { setPaymentSessionBusy(false); }
              }} className="min-h-11 w-full rounded-xl bg-brand-primary px-4 text-sm font-bold text-white disabled:opacity-60">{paymentSessionBusy ? 'Mengirim kode…' : 'Kirim Kode ke WhatsApp Saya'}</button>
            ) : (
              <form className="space-y-3" onSubmit={async (event) => {
                event.preventDefault();
                if (!trackerData?.invoice_number || paymentSessionBusy) return;
                setPaymentSessionBusy(true); setPaymentSessionError("");
                try {
                  const response = await publicApi.put('/v1/guest/payment-session/', { invoice_number: trackerData.invoice_number, passport_number: trackerPassportNumber.trim().toUpperCase(), code: paymentCode.trim() });
                  booking.setRegistration(response.data);
                  setPaymentSessionOpen(false);
                  navigate('/package-payment/' + encodeURIComponent(trackerData.invoice_number));
                } catch (error: any) {
                  setPaymentSessionError(error?.response?.data?.detail || 'Kode tidak dapat diverifikasi. Coba lagi.');
                } finally { setPaymentSessionBusy(false); }
              }}>
                <label htmlFor="payment-session-code" className="block text-sm font-semibold text-slate-800">Kode verifikasi 6 angka</label>
                <input id="payment-session-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={paymentCode} onChange={(event) => setPaymentCode(event.target.value.replace(/\D/g, ''))} className="min-h-11 w-full rounded-xl border border-slate-300 px-4 text-center text-lg tracking-[0.4em] focus:border-brand-primary focus:outline-none" />
                {demoPaymentCode && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Kode pengujian lokal: <strong className="font-mono">{demoPaymentCode}</strong></p>}
                <button type="submit" disabled={paymentSessionBusy || paymentCode.length !== 6} className="min-h-11 w-full rounded-xl bg-brand-primary px-4 text-sm font-bold text-white disabled:opacity-60">{paymentSessionBusy ? 'Memeriksa…' : 'Buka Pembayaran'}</button>
              </form>
            )}
            {paymentSessionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{paymentSessionError}</p>}
            <p className="text-xs leading-relaxed text-slate-600">Jika tidak dapat menerima kode, hubungi operator melalui halaman Kontak dengan menyebut nomor invoice.</p>
          </div>
        </DialogContent>
      </Dialog>
      {showPhotoModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="document-photo-title" className="bg-white rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h3 id="document-photo-title" className="text-base font-bold text-gray-900">Perbarui Foto Dokumen</h3>
                <p className="text-xs text-gray-500">Lihat foto tersimpan, lalu unggah pengganti untuk dokumen yang perlu diperbarui.</p>
              </div>
              <button
                type="button"
                aria-label="Tutup perbarui foto"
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
                  formData.append("auth_passport_number", trackerPassportNumber);
                  if (editPassportPhoto) formData.append("passport_photo", editPassportPhoto);
                  if (editKtpPhoto) formData.append("ktp_photo", editKtpPhoto);
                  const response = await publicApi.patch("/v1/guest/jamaah-detail/", formData);
                  const { type, data, message } = response.data;
                  if (data) {
                    setTrackerData({ ...data, type });
                    setEditFormData(data);
                    setEditPassportPhoto(null);
                    setEditKtpPhoto(null);
                    toast.success(message || "Foto berhasil diperbarui.");
                    setShowPhotoModal(false);
                  } else {
                    toast.error(message || "Foto belum dapat diperbarui. Silakan coba lagi.");
                  }
                } catch (err: any) {
                  const error = err.response?.data;
                  toast.error(error?.passport_photo?.[0] || error?.ktp_photo?.[0] || error?.message || error?.detail || "Terjadi kesalahan saat memperbarui foto.");
                } finally {
                  setIsSavingEdit(false);
                }
              }}
              className="p-5 sm:p-6 space-y-5 overflow-y-auto"
            >
              <DocumentPhotoField label="Foto paspor" existingUrl={trackerData?.passport_photo} selectedFile={editPassportPhoto} onSelect={setEditPassportPhoto} disabled={isSavingEdit} />
              <DocumentPhotoField label="Foto KTP" existingUrl={trackerData?.ktp_photo} selectedFile={editKtpPhoto} onSelect={setEditKtpPhoto} disabled={isSavingEdit} />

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
                  className="!bg-brand-gold hover:brightness-110 active:scale-95 !text-slate-950 px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-70 flex items-center gap-2 cursor-pointer"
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
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none"
                    value={editFormData.full_name || ""}
                    onChange={e => setEditFormData({ ...editFormData, full_name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nomor HP</label>
                  <input type="tel" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none"
                    value={editFormData.phone || ""}
                    onChange={e => setEditFormData({ ...editFormData, phone: e.target.value.replace(/\D/g, "") })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Email</label>
                  <input type="email" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none"
                    value={editFormData.email || ""}
                    onChange={e => setEditFormData({ ...editFormData, email: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nomor Paspor</label>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none"
                    value={editFormData.passport_number || ""}
                    onChange={e => setEditFormData({ ...editFormData, passport_number: e.target.value })}
                  />
                  <p className="text-[10px] text-orange-500 mt-1">Jika diubah, login berikutnya gunakan paspor baru.</p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Nomor KTP (NIK)</label>
                  <input type="text" maxLength={16} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none"
                    value={editFormData.ktp_number || ""}
                    onChange={e => setEditFormData({ ...editFormData, ktp_number: e.target.value.replace(/\D/g, "") })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tempat Lahir</label>
                  <input type="text" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none"
                    value={editFormData.place_of_birth || ""}
                    onChange={e => setEditFormData({ ...editFormData, place_of_birth: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Tanggal Lahir</label>
                  <input type="date" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none"
                    value={editFormData.date_of_birth || ""}
                    onChange={e => setEditFormData({ ...editFormData, date_of_birth: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Upload Paspor Baru (Opsional)</label>
                  <input type="file" accept="image/*" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-primary/10 file:text-brand-primary hover:file:bg-brand-primary/20"
                    onChange={e => setEditPassportPhoto(e.target.files?.[0] || null)}
                  />
                  {trackerData?.passport_photo && !editPassportPhoto && (
                    <p className="text-[10px] text-emerald-600 mt-1">Anda sudah memiliki foto paspor di sistem.</p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Upload KTP Baru (Opsional)</label>
                  <input type="file" accept="image/*" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-primary/10 file:text-brand-primary hover:file:bg-brand-primary/20"
                    onChange={e => setEditKtpPhoto(e.target.files?.[0] || null)}
                  />
                  {trackerData?.ktp_photo && !editKtpPhoto && (
                    <p className="text-[10px] text-emerald-600 mt-1">Anda sudah memiliki foto KTP di sistem.</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Alamat Domisili / Indonesia</label>
                  <textarea rows={2} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-brand-primary/15 focus:border-brand-primary outline-none resize-none"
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
                className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                form="edit-form"
                disabled={isSavingEdit}
                className="!bg-brand-gold hover:brightness-110 active:scale-95 !text-slate-950 px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all disabled:opacity-70 flex items-center gap-2 cursor-pointer"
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
