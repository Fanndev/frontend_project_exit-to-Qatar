import React, { useState, useEffect } from "react";
import { Calendar, Timer, AlertCircle, ShieldCheck, HelpCircle } from "lucide-react";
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

const CalculatorPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"manual" | "package">("manual");

  // --- Manual Calculator State ---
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

  // Manual calculation logic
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

  // Package Status Styles Config
  const packageStatusConfig: Record<string, typeof statusConfig.aman> = {
    departed: {
      label: "Sudah Berangkat",
      textColor: "text-slate-600",
      bgColor: "bg-slate-100",
      borderColor: "border-slate-200",
      ringColor: "#64748b",
      iconColor: "text-slate-500",
      description: "Paket ini telah diberangkatkan menuju Qatar."
    },
    today: {
      label: "Berangkat Hari Ini",
      textColor: "text-emerald-600",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-200",
      ringColor: "#10b981",
      iconColor: "text-emerald-500",
      description: "Hari keberangkatan paket! Harap berkumpul di titik keberangkatan."
    },
    urgent: {
      label: "Segera Berangkat",
      textColor: "text-rose-600",
      bgColor: "bg-rose-50",
      borderColor: "border-rose-200",
      ringColor: "#f43f5e",
      iconColor: "text-rose-500",
      description: "Keberangkatan dalam kurun waktu kurang dari 7 hari."
    },
    active: {
      label: "Aktif / Menunggu",
      textColor: "text-[#8A1538]",
      bgColor: "bg-[#8A1538]/5",
      borderColor: "border-[#8A1538]/20",
      ringColor: "#8A1538",
      iconColor: "text-[#8A1538]",
      description: "Paket aktif, proses persiapan dokumen & visa sedang berjalan."
    }
  };

  const currentConfig = status ? statusConfig[status] : null;

  // SVG Circular Progress Config
  const radius = 65;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentRemaining / 100) * circumference;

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

      return (
        <div className="w-full text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Hitung Mundur Keberangkatan
            </span>
            <h3 className="text-5xl font-black tracking-tight text-gray-900">
              {packageCountdown.days_remaining > 0 ? (
                <>
                  {packageCountdown.days_remaining} <span className="text-2xl font-bold text-[#8A1538]">Hari</span>
                </>
              ) : (
                <span className="text-3xl font-serif text-slate-500">
                  {packageCountdown.status_text}
                </span>
              )}
            </h3>
          </div>

          <div className="space-y-5">
            <div className="flex flex-col items-center gap-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tanggal Keberangkatan Resmi</span>
              <span className="text-2xl font-bold text-gray-900">
                {new Date(packageCountdown.departure_date).toLocaleDateString('id-ID', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                })}
              </span>
            </div>

            {packageStatusConfig[packageCountdown.status] && (
              <div className={`mx-auto max-w-sm rounded-2xl p-4 border ${packageStatusConfig[packageCountdown.status].bgColor} ${packageStatusConfig[packageCountdown.status].borderColor} ${packageStatusConfig[packageCountdown.status].textColor} transition-all`}>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <AlertCircle size={16} className={packageStatusConfig[packageCountdown.status].iconColor} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {packageStatusConfig[packageCountdown.status].label}
                  </span>
                </div>
                <p className="text-[11px] font-light leading-relaxed">
                  {packageStatusConfig[packageCountdown.status].description}
                </p>
              </div>
            )}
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
      <section className="relative w-full pt-12 pb-24 lg:pt-40 lg:pb-36 bg-[#8A1538] rounded-b-[40px] lg:rounded-b-[80px] overflow-hidden shadow-xl shadow-[#8A1538]/10 shrink-0">
        <div className="absolute inset-0 z-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1626233486392-4f33fd2993cf?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538] to-transparent z-0"></div>
        
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 drop-shadow-md">Misykat Utility</h2>
          <h1 className="text-[32px] lg:text-[56px] font-black text-white leading-[1.1]">Kalkulator & Countdown <br /> <span className="text-[#D4AF37]">Masa Aktif</span></h1>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-4xl mx-auto px-6 -mt-10 relative z-20">
        
        {/* TAB SWITCHER */}
        <div className="flex justify-center mb-8">
          <div className="bg-white border border-gray-100 rounded-full p-1.5 shadow-md flex gap-2">
            <button
              onClick={() => setActiveTab("manual")}
              className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeTab === "manual"
                  ? "bg-[#8A1538] text-white shadow-sm"
                  : "text-gray-500 hover:text-[#8A1538]"
              }`}
            >
              Hitung Mandiri (Visa)
            </button>
            <button
              onClick={() => setActiveTab("package")}
              className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all ${
                activeTab === "package"
                  ? "bg-[#8A1538] text-white shadow-sm"
                  : "text-gray-500 hover:text-[#8A1538]"
              }`}
            >
              Keberangkatan Paket
            </button>
          </div>
        </div>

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
                        className="w-full bg-gray-50 border-none rounded-2xl py-3.5 pl-12 pr-4 outline-none focus:ring-2 focus:ring-[#8A1538]/20 text-sm font-medium text-gray-900 transition-all"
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
                  <Calendar size={20} strokeWidth={1.8} className="text-[#8A1538]" /> Pilih Paket Aktif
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
                    Hitung mundur resmi dari jadwal keberangkatan bus yang telah ditentukan oleh Misykat.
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
      </div>
    </div>
  );
};

export default CalculatorPage;
