import PrivateRegistrationDocuments from "../../components/guest/PrivateRegistrationDocuments";
import { requestIssuedTravelDocument, saveDocumentBlob } from "../../services/registrationDocuments";
import React, { useState, useEffect, useRef } from "react";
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
  ArrowRight,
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
  Lock,
  RefreshCw,
  Headphones,
  Bookmark,
  Camera,
  MessageCircle,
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

interface PackageCountdownData {
  package_id: number;
  package_name: string;
  departure_date: string;
  days_remaining: number;
  status: string;
  status_text: string;
}

interface GuestJamaahDetail {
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

  const resetTracker = () => {
    trackerRequest.current?.abort();
    setIsLoadingTracker(false);
    setIsLoadingHistories(false);
    setIsLoadingChecklist(false);
    setPaymentHistories([]);
    setTrackerPassportNumber("");
    setTrackerData(null);
    setTrackerError(null);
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
        void fetchChecklistData(passport, controller.signal);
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
                stroke={currentConfig?.ringColor || "#4D0021"}
                strokeWidth={strokeWidth}
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-3xl font-black font-serif text-gray-900 tracking-tight leading-none">
                {daysRemaining !== null ? (daysRemaining < 0 ? 0 : daysRemaining) : 0}
              </span>
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mt-1">Hari Tersisa</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tanggal Expiry (Batas Akhir)</span>
              <span className="text-2xl font-bold font-serif text-gray-900">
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
            <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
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

      const depDate = new Date(`${packageCountdown.departure_date}T00:00:00`);
      const displayRemaining = Math.abs(packageCountdown.days_remaining);
      const packageConfig = {
        ...packageStatusConfig.waiting,
        label: packageCountdown.status_text,
        description: packageCountdown.status === "departed"
          ? "Jadwal keberangkatan ini telah berlalu. Masa aktif visa mengikuti data masing-masing jamaah."
          : "Hitung mundur mengikuti tanggal keberangkatan yang tercatat pada sistem.",
      };
      const strokeOffset = 0;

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
              <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mt-1">{packageCountdown.status === "departed" ? "Hari Sejak Berangkat" : "Hari Menuju Berangkat"}</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tanggal Keberangkatan</span>
              <span className="text-base font-bold text-gray-900">
                {depDate.toLocaleDateString('id-ID', {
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
    <div className="min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white pb-24 lg:pb-16">
      {/* Navigation */}
      <Navbar activeKey="calculator" />

      {/* ─── 1. HERO HEADER (KONSISTEN DENGAN LANDING & DESIGN REFERENCE) ─── */}
      <section className="relative w-full min-h-[580px] sm:min-h-[660px] lg:min-h-[720px] xl:min-h-[760px] flex items-center justify-center overflow-hidden pt-28 sm:pt-32 lg:pt-36 pb-20 sm:pb-24 lg:pb-32">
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
              Lacak Pembayaran & Cek Status Visa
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
          <div className="!bg-white border border-slate-100 rounded-full p-1.5 shadow-[0_10px_30px_-5px_rgba(0,0,0,0.08)] flex items-center gap-1 max-w-full overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setActiveTab("tracker");
                resetTracker();
              }}
              className={`px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === "tracker"
                  ? "!bg-brand-primary !text-white shadow-sm"
                  : "!bg-transparent !text-slate-600 hover:!text-brand-primary hover:!bg-slate-50"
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
              className={`px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === "manual"
                  ? "!bg-brand-primary !text-white shadow-sm"
                  : "!bg-transparent !text-slate-600 hover:!text-brand-primary hover:!bg-slate-50"
              }`}
            >
              <Calendar size={14} className={activeTab === "manual" ? "text-white" : "text-slate-400"} />
              <span>Hitung Mandiri (Visa)</span>
              {activeTab === "manual"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("package")}
              className={`px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === "package"
                  ? "!bg-brand-primary !text-white shadow-sm"
                  : "!bg-transparent !text-slate-600 hover:!text-brand-primary hover:!bg-slate-50"
              }`}
            >
              <Bus size={14} className={activeTab === "package" ? "text-white" : "text-slate-400"} />
              <span>Keberangkatan Paket</span>
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 !bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-full ml-0.5">
                SEGERA
              </span>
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
                <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-10 lg:p-12 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.06)] text-center animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <form onSubmit={handleCheckVisa} className="space-y-6">
                    <div className="space-y-3">
                      <div className="w-14 h-14 bg-brand-primary/5 rounded-2xl flex items-center justify-center mx-auto text-brand-primary mb-4 shadow-xs">
                        <Ticket size={24} className="rotate-[-6deg]" />
                      </div>
                      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                        Cek Pendaftaran & Status Visa
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto font-light leading-relaxed">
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
                          className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 text-sm font-semibold tracking-wider text-slate-800 placeholder:text-slate-400 uppercase transition-all shadow-sm"
                          value={trackerPassportNumber}
                          onChange={(e) => {
                            resetTracker();
                            setTrackerPassportNumber(e.target.value.toUpperCase());
                            if (trackerError) setTrackerError(null);
                          }}
                        />
                      </div>

                      {/* Petunjuk pencarian */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 pt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-400 font-bold">ⓘ</span>
                          <span>Gunakan nomor paspor terdaftar.</span>
                        </div>

                      </div>

                      {trackerError && (
                        <div className="bg-rose-50 border border-rose-100 rounded-xl p-3.5 flex gap-3 text-rose-600 animate-in fade-in duration-200">
                          <AlertCircle size={18} className="shrink-0 mt-0.5" />
                          <p className="text-xs font-semibold leading-relaxed">{trackerError}</p>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isLoadingTracker}
                        className="w-full !bg-brand-primary hover:brightness-110 active:scale-[0.99] !text-white font-bold py-3.5 sm:py-4 px-6 rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed text-sm tracking-wide mt-2 cursor-pointer"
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
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 text-left flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-brand-primary/5 text-brand-primary flex items-center justify-center">
                        <Lock size={18} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100/80 px-2.5 py-0.5 rounded-full border border-slate-200/60">
                        PROTECTED
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-bold text-slate-900 text-sm mb-1.5">Data Terenkripsi 256-bit</h3>
                      <p className="text-xs text-slate-500 font-light leading-relaxed">
                        Privasi identitas dan paspor jamaah terjamin aman dengan standar proteksi bank.
                      </p>
                    </div>
                  </div>

                  {/* Card 2: Sinkronisasi Real-Time */}
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 text-left flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                        <RefreshCw size={18} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                        LIVE SYNC
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-bold text-slate-900 text-sm mb-1.5">Sinkronisasi Real-Time</h3>
                      <p className="text-xs text-slate-500 font-light leading-relaxed">
                        Terhubung langsung dengan manifes armada bus & imigrasi Arab Saudi - Qatar.
                      </p>
                    </div>
                  </div>

                  {/* Card 3: Bantuan Kendala 24 Jam */}
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 text-left flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-brand-primary/5 text-brand-primary flex items-center justify-center">
                        <Headphones size={18} />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        ONLINE 24/7
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-bold text-slate-900 text-sm mb-1.5">Bantuan Kendala 24 Jam</h3>
                      <p className="text-xs text-slate-500 font-light leading-relaxed">
                        Tim support siap membantu via WhatsApp operasional jika ada kendala paspor.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Panduan Informasi Resmi & Ketentuan Exit Qatar Card */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-8">
                  {/* Eyebrow */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-bold uppercase tracking-wider mb-3">
                    <span>ⓘ</span>
                    <span>PANDUAN INFORMASI RESMI</span>
                  </div>

                  {/* Header row with FAQ link */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 mb-1">
                        Panduan Informasi Resmi & Ketentuan Exit Qatar
                      </h2>
                      <p className="text-xs text-slate-500 font-light">
                        Ketahui syarat mutlak dokumen dan jadwal sebelum keberangkatan rombongan bus.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/infoterkini')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold !text-slate-700 !bg-white hover:!bg-slate-50 transition-colors shrink-0 cursor-pointer"
                    >
                      <span>Baca FAQ Selengkapnya</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>

                  {/* 3 Step Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Step 1 */}
                    <div className="bg-slate-50/70 rounded-2xl border border-slate-100 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-black uppercase tracking-wider text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-md">
                            LANGKAH 01
                          </span>
                          <div className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center">
                            <Bookmark size={14} />
                          </div>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-base mb-1.5 leading-snug">
                          Masa Berlaku Paspor Minimal 6 Bulan
                        </h4>
                        <p className="text-[11px] sm:text-xs text-slate-500 font-light leading-relaxed mb-4">
                          Pastikan paspor Anda masih memiliki masa berlaku minimal 6 bulan saat hari keberangkatan menuju perbatasan Salwa - Abu Samra.
                        </p>
                      </div>
                      <div className="border-t border-slate-200/60 pt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                        <CheckCircle2 size={13} />
                        <span>Wajib Paspor Asli</span>
                      </div>
                    </div>

                    {/* Step 2 */}
                    <div className="bg-slate-50/70 rounded-2xl border border-slate-100 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-md">
                            LANGKAH 02
                          </span>
                          <div className="w-7 h-7 rounded-lg bg-amber-100/60 text-amber-700 flex items-center justify-center">
                            <FileText size={14} />
                          </div>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-base mb-1.5 leading-snug">
                          Penerbitan E-Visa Qatar H-3
                        </h4>
                        <p className="text-[11px] sm:text-xs text-slate-500 font-light leading-relaxed mb-4">
                          Bagi paket Bus + Visa, e-visa akan diterbitkan tim MisyKat H-3 sebelum jadwal perjalanan dan otomatis tersinkron di sistem ini.
                        </p>
                      </div>
                      <div className="border-t border-slate-200/60 pt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                        <RefreshCw size={13} />
                        <span>Otomatis via Sistem</span>
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div className="bg-slate-50/70 rounded-2xl border border-slate-100 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                            LANGKAH 03
                          </span>
                          <div className="w-7 h-7 rounded-lg bg-emerald-100/60 text-emerald-700 flex items-center justify-center">
                            <Ticket size={14} />
                          </div>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs sm:text-base mb-1.5 leading-snug">
                          Verifikasi Manifes di Basecamp Mekkah
                        </h4>
                        <p className="text-[11px] sm:text-xs text-slate-500 font-light leading-relaxed mb-4">
                          Tunjukkan hasil tangkapan layar status terverifikasi ini kepada kru bus MisyKat di basecamp titik kumpul saat boarding.
                        </p>
                      </div>
                      <div className="border-t border-slate-200/60 pt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-brand-primary">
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
              <div className="bg-white border border-slate-100 rounded-3xl p-6 lg:p-10 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.06)]">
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
                              Masa aktif visa akan ditampilkan setelah tanggal resminya tersedia pada sistem.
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
                      <User size={20} className="text-brand-primary/70" />
                      {trackerData.full_name}
                    </h3>
                    <p className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                      <Compass size={16} className="text-gray-400" />
                      {trackerData.package_name || "Paket Tidak Terdaftar"}
                    </p>
                  </div>

                  <div className="flex flex-col md:items-end gap-2">
                    {trackerData.type === 'full_package' && (
                      <span className="bg-brand-primary/10 text-brand-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-center">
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
                      <button
                        onClick={() => setTrackerData(null)}
                        className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs text-rose-700 transition-all font-semibold"
                      >
                        <ArrowLeft size={14} /> Kembali
                      </button>
                    </div>
                    {!trackerData.can_edit_data && (
                      <div className="mt-4 bg-amber-50 border border-amber-200/60 rounded-2xl p-4 text-amber-700 text-xs font-semibold text-center leading-relaxed">
                        Akses ubah data ditutup. Silakan hubungi admin untuk mengizinkan perubahan data.
                      </div>
                    )}
                  </div>
                </div>

                <PrivateRegistrationDocuments jamaahId={trackerData.id} serviceType={trackerData.type || trackerData.service_type}/>
                {/* --- Dokumen Perjalanan yang diterbitkan admin --- */}
                {(trackerData.has_visa_document || trackerData.has_ticket_document) && (
                  <div className="bg-gray-50 border border-gray-100 rounded-3xl p-5 flex flex-col gap-3 shadow-sm">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
                      Dokumen Perjalanan yang Diterbitkan Admin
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
                                : "border-slate-200 text-slate-700 hover:border-brand-primary hover:text-brand-primary"
                          }`}
                        >
                          {isDownloadingDoc === "visa" ? (
                            <><Loader2 size={16} className="animate-spin" /> Mengunduh Visa...</>
                          ) : downloadedDoc === "visa" ? (
                            <><CheckCircle size={16} /> Berhasil Diunduh!</>
                          ) : (
                            <><FileText size={16} /> Unduh Dokumen Visa Terbit</>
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
                                : "border-slate-200 text-slate-700 hover:border-brand-primary hover:text-brand-primary"
                          }`}
                        >
                          {isDownloadingDoc === "ticket" ? (
                            <><Loader2 size={16} className="animate-spin" /> Mengunduh Tiket...</>
                          ) : downloadedDoc === "ticket" ? (
                            <><CheckCircle size={16} /> Berhasil Diunduh!</>
                          ) : (
                            <><Ticket size={16} /> Unduh Tiket Perjalanan Terbit</>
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
                                ? "!bg-brand-primary text-white"
                                : "bg-gray-200 text-gray-400"
                                } ${isActive ? "ring-4 ring-brand-primary/20 scale-110" : ""}`}>
                                {isCompleted ? "✓" : idx + 1}
                              </div>
                              <span className={`text-[11px] font-bold mt-2 transition-all ${isCompleted ? "text-gray-900" : "text-gray-400"
                                } ${isActive ? "text-brand-primary" : ""}`}>
                                {step.label}
                              </span>
                            </div>
                            {idx < arr.length - 1 && (
                              <div className="hidden md:block flex-1 h-0.5 relative -top-3">
                                <div className={`h-full w-full transition-all ${currentIdx > stepIdx ? "bg-brand-primary" : "bg-gray-200"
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
                          {trackerData.invoice_status !== 'fully_paid' && trackerData.invoice_number && (
                            <div className="mt-3">
                              {trackerData.pending_payment_method === 'bayar_di_tempat' || trackerData.pending_payment_method === 'cash' ? (
                                <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                                  Menunggu verifikasi pembayaran <b>{trackerData.pending_payment_method === 'cash' ? 'Cash di Kantor' : 'Bayar di Tempat'}</b>.
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    if (booking.currentInvoice?.invoice_number === trackerData.invoice_number && booking.currentJamaah?.id === trackerData.id && booking.registrationToken) {
                                      navigate('/package-payment/' + encodeURIComponent(trackerData.invoice_number!));
                                    } else {
                                      toast.info('Sesi pemilik invoice tidak tersedia. Hubungi operator untuk melanjutkan pembayaran.');
                                    }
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
                            <span className="font-semibold text-gray-900">{formatMoney(trackerData.total_amount, readCurrency(trackerData.currency))}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Sudah Dibayar</span>
                            <span className="font-semibold text-emerald-600">
                              {formatMoney(moneyDifference(trackerData.total_amount, trackerData.remaining_amount), readCurrency(trackerData.currency))}
                            </span>
                          </div>
                          <div className="flex justify-between pt-2 border-t border-gray-200 mt-2">
                            <span className="font-bold text-gray-900">Sisa Tagihan</span>
                            <span className="font-black text-brand-primary">{formatMoney(trackerData.remaining_amount, readCurrency(trackerData.currency))}</span>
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
                            className={`mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer ${
                              downloadedQR
                                ? "!bg-emerald-600 hover:!bg-emerald-700"
                                : isDownloadingQR
                                  ? "!bg-gray-400 cursor-wait"
                                  : "!bg-brand-primary hover:brightness-110 active:scale-95"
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
                {trackerData.type === 'full_package' && readCurrency(trackerData.currency) && moneyDifference(trackerData.total_amount, trackerData.remaining_amount) !== null && (
                  <div className="border-t border-gray-100 pt-6 mt-6 space-y-4">
                    {/* Progress Bar Pelunasan */}
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Progress Pelunasan</span>
                        <span className="text-xs font-bold text-brand-primary">
                          {Math.round(((parseFloat(String(trackerData.total_amount)) - parseFloat(String(trackerData.remaining_amount || 0))) / parseFloat(String(trackerData.total_amount))) * 100)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2.5">
                        <div
                          className="bg-gradient-to-r from-brand-primary to-brand-gold h-2.5 rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.round(((parseFloat(String(trackerData.total_amount)) - parseFloat(String(trackerData.remaining_amount || 0))) / parseFloat(String(trackerData.total_amount))) * 100))}%`
                          }}
                        />
                      </div>
                      <div className="flex justify-between mt-1.5 text-[10px] text-gray-400">
                        <span>Terbayar: {formatMoney(moneyDifference(trackerData.total_amount, trackerData.remaining_amount), readCurrency(trackerData.currency))}</span>
                        <span>Sisa: {formatMoney(trackerData.remaining_amount, readCurrency(trackerData.currency))}</span>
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
                                  {formatMoney(h.amount, readCurrency(h.currency))}
                                </span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}


                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2 & TAB 3 LAYOUT */}
        {activeTab !== "tracker" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">

            {/* LEFT COLUMN: Input Form */}
            <div className="md:col-span-5 bg-white border border-slate-100 rounded-3xl p-6 lg:p-8 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.06)] space-y-6">

              {activeTab === "manual" ? (
                <>
                  <h2 className="font-serif text-xl font-bold text-slate-900 flex items-center gap-2.5">
                    <Timer size={20} strokeWidth={2} className="text-brand-primary" /> Parameter Hitung Mandiri
                  </h2>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                        Tanggal Keberangkatan
                      </label>
                      <div className="relative">
                        <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="date"
                          className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 text-sm font-semibold text-slate-800 transition-all cursor-pointer shadow-xs"
                          value={departureDate}
                          onChange={(e) => setDepartureDate(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                        Durasi Masa Aktif (Hari)
                      </label>
                      <input
                        type="number"
                        placeholder={defaultDuration.toString()}
                        min="1"
                        max="365"
                        className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 px-4 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 text-sm font-semibold text-slate-800 transition-all shadow-xs"
                        value={durationDays}
                        onChange={(e) => setDurationDays(Number(e.target.value))}
                      />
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
            <div className="md:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 lg:p-8 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.06)] flex flex-col items-center justify-center min-h-[380px] relative overflow-hidden">
              {renderResults()}
            </div>

          </div>
        )}

      </main>

      {/* ─── 6. CALL TO ACTION CONTAINER (KONSISTEN DENGAN BRAND THEME) ──────── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="relative rounded-3xl bg-brand-primary p-8 sm:p-12 lg:p-14 text-center text-white overflow-hidden shadow-2xl">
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
                href="https://wa.me/966500000000"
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
                  formData.append("auth_passport_number", trackerPassportNumber);
                  if (editPassportPhoto) formData.append("passport_photo", editPassportPhoto);
                  if (editKtpPhoto) formData.append("ktp_photo", editKtpPhoto);
                  const response = await publicApi.patch("/v1/guest/jamaah-detail/", formData, {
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
