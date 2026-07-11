import React, { useState, useEffect } from "react";
import {
  Calendar,
  Timer,
  AlertCircle,
  ShieldCheck,
  HelpCircle,
  Search,
  FileText,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  User,
  Compass,
  Hourglass,
  Check,
  CalendarCheck
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import useServiceStore from "../../stores/serviceStore";
import api from "../../services/axios";

interface PackageCountdownData {
  package_id: number;
  package_name: string;
  departure_date: string;
  days_remaining: number;
  status: string;
  status_text: string;
}

interface TrackerStep {
  step_info: string;
  status: "SELESAI" | "DIPROSES" | "MENUNGGU";
}

interface TrackerData {
  invoice_number: string;
  nama_jamaah: string;
  package_name: string | null;

  // Phase ACTIVE specific fields
  visa_status_visual?: "AMAN" | "PERINGATAN" | "KRITIS";
  visa_expiry_date?: string | null;
  visa_days_remaining?: number | null;
  max_visa_days?: number;

  // Phase ON_PROCESS specific fields
  timeline_steps?: TrackerStep[];
}

const CalculatorPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"tracker" | "manual" | "package">("tracker");

  // --- Tracker State ---
  const [trackerPassportNumber, setTrackerPassportNumber] = useState<string>("");
  const [trackerPhase, setTrackerPhase] = useState<"ON_PROCESS" | "ACTIVE" | null>(null);
  const [trackerData, setTrackerData] = useState<TrackerData | null>(null);
  const [isLoadingTracker, setIsLoadingTracker] = useState<boolean>(false);
  const [trackerError, setTrackerError] = useState<string | null>(null);

  // --- Manual Calculator State (90-day local) ---
  const [departureDate, setDepartureDate] = useState<string>("");
  const [durationDays, setDurationDays] = useState<number>(90);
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
      api.get(`/v1/paket/${selectedPackageId}/countdown/`)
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
      description: "Visa paket ini telah melewati batas masa aktif 90 hari. Risiko overstay."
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

  // Handle Fetch Visa Tracker by Passport Number
  const handleCheckVisa = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trackerPassportNumber.trim()) {
      setTrackerError("Nomor paspor tidak boleh kosong.");
      return;
    }

    // Passport validation (alphanumeric, spaces, hyphens, length 5-20)
    const passportRegex = /^[A-Z0-9\s-]{5,20}$/i;
    if (!passportRegex.test(trackerPassportNumber.trim())) {
      setTrackerError("Format nomor paspor tidak valid. Harus alfanumerik, spasi, atau tanda hubung (5-20 karakter).");
      return;
    }

    setIsLoadingTracker(true);
    setTrackerError(null);
    setTrackerData(null);
    setTrackerPhase(null);

    try {
      const response = await api.get(`/v1/jamaah/track-visa/`, {
        params: { passport_number: trackerPassportNumber.trim().toUpperCase() }
      });

      if (response.data?.status === "success" && response.data?.data) {
        setTrackerPhase(response.data.phase);
        setTrackerData(response.data.data);
      } else {
        setTrackerError(response.data?.message || "Gagal memuat data tracker.");
      }
    } catch (err: any) {
      if (err.response?.status === 404) {
        setTrackerError(
          err.response?.data?.message ||
          "Nomor paspor tidak ditemukan, pastikan visa Anda sudah diproses admin."
        );
      } else {
        setTrackerError(
          err.response?.data?.message ||
          "Terjadi kesalahan koneksi. Silakan coba beberapa saat lagi."
        );
      }
    } finally {
      setIsLoadingTracker(false);
    }
  };

  const resetTracker = () => {
    setTrackerData(null);
    setTrackerPhase(null);
    setTrackerError(null);
    setTrackerPassportNumber("");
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

      // Calculate Visa Countdown (departure_date + 90 days)
      const depDate = new Date(packageCountdown.departure_date);
      depDate.setHours(0, 0, 0, 0);

      const expDate = new Date(depDate.getTime() + 90 * 24 * 60 * 60 * 1000);
      expDate.setHours(0, 0, 0, 0);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let visaRemaining = 90;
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

  // Helper config for active visa visual status
  const getTrackerStatusStyle = (status?: "AMAN" | "PERINGATAN" | "KRITIS") => {
    switch (status) {
      case "KRITIS":
        return {
          bg: "bg-rose-600",
          text: "text-white border-rose-700",
          progressColor: "bg-rose-600",
          label: "KRITIS",
          desc: "Masa aktif visa sangat kritis! Segera lakukan proses keluar/exit.",
          icon: <AlertTriangle size={15} className="mr-1.5 text-white" />
        };
      case "PERINGATAN":
        return {
          bg: "bg-amber-500",
          text: "text-amber-950 border-amber-600",
          progressColor: "bg-amber-500",
          label: "PERINGATAN",
          desc: "Masa aktif visa mendekati batas terakhir. Mulai persiapkan rencana exit.",
          icon: <AlertCircle size={15} className="mr-1.5 text-amber-950" />
        };
      case "AMAN":
      default:
        return {
          bg: "bg-emerald-500",
          text: "text-white border-emerald-600",
          progressColor: "bg-emerald-500",
          label: "AMAN",
          desc: "Masa aktif visa Anda masih panjang dan berada dalam zona aman.",
          icon: <CheckCircle2 size={15} className="mr-1.5 text-white" />
        };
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
            {activeTab === "tracker" ? "Tracker Visa Mandiri" : "Kalkulator & Countdown"} <br />
            <span className="text-[#D4AF37]">Masa Aktif</span>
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
                : "text-gray-500 hover:text-[#8A1538]"
                }`}
            >
              Tracker Visa Mandiri
            </button>
            <button
              onClick={() => {
                setActiveTab("manual");
                resetManual();
              }}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${activeTab === "manual"
                ? "bg-[#8A1538] text-white shadow-sm"
                : "text-gray-500 hover:text-[#8A1538]"
                }`}
            >
              Hitung Mandiri (Visa)
            </button>
            <button
              onClick={() => setActiveTab("package")}
              className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all ${activeTab === "package"
                ? "bg-[#8A1538] text-white shadow-sm"
                : "text-gray-500 hover:text-[#8A1538]"
                }`}
            >
              Keberangkatan Paket
            </button>
          </div>
        </div>

        {/* TAB 1: TRACKER VISA MANDIRI */}
        {activeTab === "tracker" && (
          <div className="max-w-2xl mx-auto bg-white border border-gray-100 rounded-3xl p-6 lg:p-10 shadow-[0_20px_50px_-15px_rgba(138,21,56,0.08)]">

            {/* INITIAL STATE & SEARCH FORM */}
            {!trackerData && !isLoadingTracker && (
              <form onSubmit={handleCheckVisa} className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="text-center space-y-2">
                  <div className="w-14 h-14 bg-[#8A1538]/5 rounded-2xl flex items-center justify-center mx-auto text-[#8A1538]">
                    <Search size={26} strokeWidth={2} />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">Masukkan Nomor Paspor Anda</h2>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto font-light leading-relaxed">
                    Sistem akan melacak sisa masa aktif visa Anda berdasarkan riwayat keberangkatan terdaftar.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="relative">
                    <FileText size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Contoh: A1234567"
                      className="w-full bg-gray-50 border border-gray-200/60 rounded-2xl py-4 pl-12 pr-4 outline-none focus:ring-2 focus:ring-[#8A1538]/20 focus:border-[#8A1538] text-sm font-semibold tracking-wide text-gray-900 transition-all placeholder:text-gray-400 uppercase"
                      value={trackerPassportNumber}
                      onChange={(e) => {
                        setTrackerPassportNumber(e.target.value);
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
                    className="w-full bg-[#8A1538] hover:bg-[#720e2a] text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-[#8A1538]/10 hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                  >
                    <span>Cek Status Visa</span>
                  </button>

                  <p className="text-[11px] text-gray-400 text-center font-light leading-relaxed max-w-xs mx-auto">
                    Nomor paspor jemaah yang didaftarkan oleh admin.
                  </p>
                </div>
              </form>
            )}

            {/* SKELETON LOADING STATE */}
            {isLoadingTracker && (
              <div className="space-y-8 animate-pulse">
                {/* Profile Skeleton */}
                <div className="border-b border-gray-100 pb-5 space-y-2">
                  <div className="h-4 bg-gray-200 rounded-md w-1/3"></div>
                  <div className="h-7 bg-gray-200 rounded-md w-2/3"></div>
                  <div className="h-4 bg-gray-200 rounded-md w-1/2"></div>
                </div>

                {/* Progress / Timeline Skeleton */}
                <div className="flex flex-col items-center space-y-4 py-4">
                  <div className="h-6 bg-gray-200 rounded-full w-24"></div>
                  <div className="h-10 bg-gray-200 rounded-md w-4/5"></div>
                  <div className="w-full h-3 bg-gray-200 rounded-full"></div>
                  <div className="h-4 bg-gray-200 rounded-md w-1/3"></div>
                </div>

                {/* Disclaimer Skeleton */}
                <div className="border border-dashed border-gray-200 rounded-2xl p-6 h-28 bg-gray-50/50"></div>
              </div>
            )}

            {/* SUCCESS STATE - SEARCH RESULTS (PHASE 1: ON_PROCESS) */}
            {trackerData && !isLoadingTracker && trackerPhase === "ON_PROCESS" && (
              <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
                {/* Profile Header */}
                <div className="relative border-b border-gray-100 pb-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      Detail Jamaah
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                      <User size={20} className="text-[#8A1538]/60" />
                      {trackerData.nama_jamaah}
                    </h3>
                    <p className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                      <Compass size={16} className="text-gray-400" />
                      {trackerData.package_name || "Paket Tidak Terdaftar"}
                    </p>
                  </div>

                  <button
                    onClick={resetTracker}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#8A1538] text-xs text-gray-500 hover:text-[#8A1538] transition-all font-semibold"
                  >
                    <ArrowLeft size={14} /> Cari Lagi
                  </button>
                </div>

                {/* Vertical Timeline Steps */}
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Tahapan Pengajuan Visa</span>
                    <span className="text-xs bg-[#8A1538]/5 text-[#8A1538] px-2.5 py-1 rounded-full font-bold uppercase tracking-wide">
                      Dalam Proses
                    </span>
                  </div>

                  <div className="relative pl-6 space-y-8 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gray-100">
                    {trackerData.timeline_steps?.map((step, idx) => {
                      let badge = null;
                      let circleBg = "bg-gray-200 text-gray-500";
                      let textColor = "text-gray-400";
                      let fontStyle = "font-medium";

                      if (step.status === "SELESAI") {
                        circleBg = "bg-emerald-500 text-white";
                        textColor = "text-gray-800";
                        fontStyle = "font-semibold";
                        badge = (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                            SELESAI
                          </span>
                        );
                      } else if (step.status === "DIPROSES") {
                        circleBg = "bg-amber-400 text-amber-950 animate-pulse";
                        textColor = "text-gray-900";
                        fontStyle = "font-bold";
                        badge = (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/50 animate-pulse">
                            DIPROSES
                          </span>
                        );
                      } else {
                        badge = (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-gray-50 text-gray-400 border border-gray-100">
                            MENUNGGU
                          </span>
                        );
                      }

                      return (
                        <div key={idx} className="relative flex items-center justify-between gap-4 group">
                          {/* Dot Indicator */}
                          <div className={`absolute -left-[21px] w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all shadow-sm ${circleBg} z-10`}>
                            {step.status === "SELESAI" ? (
                              <Check size={12} strokeWidth={3} />
                            ) : step.status === "DIPROSES" ? (
                              <RefreshCw size={12} className="animate-spin" />
                            ) : (
                              <span>{idx + 1}</span>
                            )}
                          </div>

                          {/* Step Content */}
                          <div className="flex-1 pl-4">
                            <h4 className={`text-sm ${fontStyle} ${textColor}`}>
                              {step.step_info}
                            </h4>
                          </div>

                          {/* Action Status Badge */}
                          <div className="shrink-0">
                            {badge}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Document Validity Card - Menunggu Keberangkatan Resmi */}
                <div className="w-full bg-gray-50 rounded-2xl p-5 border border-gray-100 flex items-center gap-4">
                  <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
                    <Hourglass size={20} className="animate-pulse" />
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">
                      MASA BERLAKU DOKUMEN
                    </span>
                    <span className="text-sm font-bold text-gray-800">
                      Menunggu Keberangkatan Resmi
                    </span>
                  </div>
                </div>

                {/* ZONA 3: DISCLAIMER HUKUM/SOP */}
                <div className="border border-dashed border-rose-600 rounded-2xl p-5 lg:p-6 bg-rose-50/40 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full translate-x-8 -translate-y-8 pointer-events-none"></div>
                  <p className="text-xs text-rose-800 font-medium leading-relaxed">
                    <span className="font-bold text-rose-900 block mb-1.5 flex items-center gap-1.5">
                      ⚠️ PERINGATAN SOP / DISCLAIMER HUKUM:
                    </span>
                    Pembaruan dan masa berlaku dokumen visa sepenuhnya merupakan tanggung jawab pemegang invoice/jamaah setelah melewati batas yang ditentukan. Kelalaian yang mengakibatkan visa overdue berada di luar tanggung jawab pihak agensi.
                  </p>
                </div>
              </div>
            )}

            {/* SUCCESS STATE - SEARCH RESULTS (PHASE 2: ACTIVE) */}
            {trackerData && !isLoadingTracker && trackerPhase === "ACTIVE" && (
              <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">

                {/* ZONA 1: INFO PROFIL RINGKAS */}
                <div className="relative border-b border-gray-100 pb-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      Detail Jamaah
                    </span>
                    <h3 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                      <User size={20} className="text-[#8A1538]/60" />
                      {trackerData.nama_jamaah}
                    </h3>
                    <p className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                      <Compass size={16} className="text-gray-400" />
                      {trackerData.package_name || "Paket Tidak Terdaftar"}
                    </p>
                  </div>

                  <button
                    onClick={resetTracker}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#8A1538] text-xs text-gray-500 hover:text-[#8A1538] transition-all font-semibold"
                  >
                    <ArrowLeft size={14} /> Cari Lagi
                  </button>
                </div>

                {/* ZONA 2: VISUAL COUNTDOWN & PROGRESS BAR */}
                {(() => {
                  const style = getTrackerStatusStyle(trackerData.visa_status_visual);
                  const remaining = trackerData.visa_days_remaining || 0;
                  const maxDays = trackerData.max_visa_days || 90;

                  const rawPercentage = (remaining / maxDays) * 100;
                  const progressPercentage = Math.min(100, Math.max(0, rawPercentage));

                  return (
                    <div className="flex flex-col items-center text-center space-y-6 py-2">
                      {/* Badge status */}
                      <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold tracking-wider uppercase border shadow-sm ${style.bg} ${style.text}`}>
                        {style.icon}
                        {style.label}
                      </span>

                      {/* Large text countdown */}
                      <div className="space-y-1">
                        <h4 className="text-3xl lg:text-4xl font-black text-gray-900 tracking-tight">
                          Sisa Waktu Visa Anda: <br className="hidden sm:inline" />
                          <span className="text-[#8A1538]">{remaining} Hari Lagi</span>
                        </h4>
                        <p className="text-xs text-gray-400 font-medium">
                          {style.desc}
                        </p>
                      </div>

                      {/* Progress bar */}
                      <div className="w-full space-y-2">
                        <div className="w-full bg-gray-100 rounded-full h-3.5 overflow-hidden p-0.5 border border-gray-100">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ease-out ${style.progressColor}`}
                            style={{ width: `${progressPercentage}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                          <span>0 Hari</span>
                          <span>Batas Max ({maxDays} Hari)</span>
                        </div>
                      </div>

                      {/* Expiry Date Card */}
                      <div className="w-full bg-gray-50 rounded-2xl p-5 border border-gray-100 flex items-center gap-4">
                        <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                          <CalendarCheck size={20} />
                        </div>
                        <div className="text-left">
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">
                            MASA BERLAKU DOKUMEN
                          </span>
                          <span className="text-sm font-bold text-gray-800">
                            {trackerData.visa_expiry_date || "Tanggal Tidak Terdaftar"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* ZONA 3: DISCLAIMER HUKUM/SOP */}
                <div className="border border-dashed border-rose-600 rounded-2xl p-5 lg:p-6 bg-rose-50/40 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full translate-x-8 -translate-y-8 pointer-events-none"></div>
                  <p className="text-xs text-rose-800 font-medium leading-relaxed">
                    <span className="font-bold text-rose-900 block mb-1.5 flex items-center gap-1.5">
                      ⚠️ PERINGATAN SOP / DISCLAIMER HUKUM:
                    </span>
                    Pembaruan dan masa berlaku dokumen visa sepenuhnya merupakan tanggung jawab pemegang invoice/jamaah setelah melewati batas yang ditentukan. Kelalaian yang mengakibatkan visa overdue berada di luar tanggung jawab pihak agensi.
                  </p>
                </div>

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
                        placeholder="90"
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
    </div>
  );
};

export default CalculatorPage;
