import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useBookingStore } from "../../stores/bookingStore";
import { 
  Menu, 
  Search, 
  MapPin, 
  ChevronRight, 
  Bus,
  CalendarCheck,
  Loader2,
  Users,
  AlertCircle
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import Navbar from "../../components/guest/Navbar";
import api from "../../services/axios";

interface Passenger {
  id: number;
  full_name: string;
  status: string;
  invoice_status: string | null;
}

interface TravelPackageBackend {
  id: number;
  name: string;
  price: string;
  departure_date: string;
  quota: number;
  is_active: boolean;
}

interface GroupedPackage {
  month: string;
  items: TravelPackageBackend[];
}

const JadwalBus: React.FC = () => {
  const navigate = useNavigate();
  const { setSelectedPaket } = useBookingStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [packages, setPackages] = useState<TravelPackageBackend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail Sheet State
  const [selectedPackage, setSelectedPackage] = useState<TravelPackageBackend | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [isLoadingPassengers, setIsLoadingPassengers] = useState(false);
  const [passengerError, setPassengerError] = useState<string | null>(null);

  // Fetch packages on mount
  useEffect(() => {
    setIsLoading(true);
    api.get("/v1/paket/")
      .then((res) => {
        const payload = res.data?.results || res.data;
        if (Array.isArray(payload)) {
          // Only show active packages
          setPackages(payload.filter((p: TravelPackageBackend) => p.is_active));
        } else {
          setError("Gagal memuat jadwal keberangkatan.");
        }
      })
      .catch(() => {
        setError("Terjadi kesalahan saat menghubungi server.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Fetch passengers when a package is selected
  useEffect(() => {
    if (selectedPackage) {
      setIsLoadingPassengers(true);
      setPassengerError(null);
      setPassengers([]);
      api.get(`/v1/jamaah/all-with-visa/?package_id=${selectedPackage.id}`)
        .then((res) => {
          if (res.data?.status && Array.isArray(res.data?.data)) {
            setPassengers(res.data.data);
          } else {
            setPassengerError("Gagal memuat daftar penumpang.");
          }
        })
        .catch(() => {
          setPassengerError("Terjadi kesalahan saat memuat penumpang.");
        })
        .finally(() => {
          setIsLoadingPassengers(false);
        });
    }
  }, [selectedPackage]);

  const handleRegisterClick = () => {
    if (selectedPackage) {
      setSelectedPaket({
        id: selectedPackage.id,
        name: selectedPackage.name,
        price: selectedPackage.price,
        departure_date: selectedPackage.departure_date,
        quota: selectedPackage.quota,
        is_active: selectedPackage.is_active,
      } as any);
      navigate("/register");
    }
  };

  const handleCardClick = (item: TravelPackageBackend) => {
    setSelectedPackage(item);
    setIsPopupOpen(true);
  };

  // Helper to format date into Indonesian style (e.g. "Senin, 3 Agustus 2026")
  const formatIndoDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  // Helper to get Indonesian Month Name
  const getMonthName = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("id-ID", { month: "long" });
    } catch {
      return "Lainnya";
    }
  };

  // Group and filter packages
  const getGroupedPackages = (): GroupedPackage[] => {
    const filtered = packages.filter((pkg) => {
      const formattedDate = formatIndoDate(pkg.departure_date).toLowerCase();
      const nameMatch = pkg.name.toLowerCase().includes(searchQuery.toLowerCase());
      const dateMatch = formattedDate.includes(searchQuery.toLowerCase());
      return nameMatch || dateMatch;
    });

    // Group by Month
    const groups: { [key: string]: TravelPackageBackend[] } = {};
    filtered.forEach((pkg) => {
      const month = getMonthName(pkg.departure_date);
      if (!groups[month]) {
        groups[month] = [];
      }
      groups[month].push(pkg);
    });

    return Object.keys(groups).map((month) => ({
      month,
      items: groups[month].sort((a, b) => new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime())
    }));
  };

  // Helper to get initials for avatar placeholder
  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0] ? parts[0][0].toUpperCase() : "P";
  };

  // Helper to translate status
  const translateStatus = (status: string) => {
    switch (status) {
      case "active": return "Aktif";
      case "departed": return "Berangkat";
      case "returned": return "Kembali";
      default: return status;
    }
  };

  const groupedPackages = getGroupedPackages();

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] font-sans pb-32 lg:pb-24 selection:bg-[#8A1538] selection:text-white">
      <Navbar activeKey="jadwal-bus" />

      {/* --- HEADER SECTION --- */}
      <section className="relative w-full pt-12 pb-16 lg:pt-40 lg:pb-32 bg-[#8A1538] rounded-b-[40px] lg:rounded-b-[60px] overflow-hidden shadow-xl shadow-[#8A1538]/10">
        <div className="absolute inset-0 z-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1626233486392-4f33fd2993cf?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538] to-transparent z-0"></div>
        
        {/* Mobile Nav Top */}
        <header className="relative z-10 flex lg:hidden items-center justify-between px-6 mb-8">
          <button className="p-2 -ml-2 text-white">
            <Menu size={28} />
          </button>
          <img src="/images/logo_exit_by_misykat.png" alt="ExitByMisykat Logo" className="h-8 w-auto object-contain brightness-0 invert" />
          <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-gray-500 flex items-center justify-center text-white text-xs font-bold">
            EM
          </div>
        </header>

        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 text-center lg:text-left flex flex-col lg:flex-row justify-between lg:items-end gap-8">
          <div>
            <h2 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 drop-shadow-md">Perjalanan Premium</h2>
            <h1 className="text-[32px] lg:text-[56px] font-black text-white leading-[1.1]">Jadwal Berangkat <br className="hidden lg:block"/> Bus Misykat</h1>
          </div>
          
          {/* SEARCH BAR IN HEADER */}
          <div className="relative group w-full lg:w-[450px]">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <Search size={20} className="text-[#8A1538]/60" />
            </div>
            <input
              type="text"
              placeholder="Cari tanggal atau paket..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white rounded-full py-4 pl-14 pr-6 text-[#111] placeholder:text-gray-400 focus:outline-none shadow-[0_15px_30px_rgba(0,0,0,0.15)] font-medium text-[16px] transition-all"
            />
          </div>
        </div>
      </section>

      {/* --- SCHEDULE LIST --- */}
      <div className="px-6 space-y-12 max-w-[1280px] w-full mx-auto lg:px-8 -mt-6 relative z-20">
        {isLoading ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="animate-spin text-[#8A1538] mb-4" size={40} />
            <p className="text-gray-500 font-medium">Memuat jadwal keberangkatan...</p>
          </div>
        ) : error ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm text-rose-600 min-h-[300px] flex flex-col items-center justify-center">
            <AlertCircle size={40} className="mb-4" />
            <p className="font-bold">{error}</p>
          </div>
        ) : groupedPackages.length === 0 ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm min-h-[300px] flex flex-col items-center justify-center">
            <Users size={40} className="text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">Tidak ada jadwal keberangkatan ditemukan.</p>
          </div>
        ) : (
          groupedPackages.map((section) => (
            <div key={section.month} className="space-y-6">
              <h2 className="text-[28px] font-black tracking-tight text-[#111] border-l-4 border-[#8A1538] pl-4">{section.month} <span className="text-[#D4AF37] relative -top-1 ml-1 text-xl">•</span></h2>

              <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8">
                {section.items.map((item) => (
                  <div 
                    key={item.id} 
                    onClick={() => handleCardClick(item)}
                    className="bg-white rounded-[28px] overflow-hidden border border-gray-100/50 shadow-[0_15px_40px_-15px_rgba(0,0,0,0.05)] cursor-pointer hover:shadow-[0_20px_50px_-15px_rgba(138,21,56,0.1)] hover:-translate-y-1 transition-all duration-300 relative group"
                  >
                    <div className="p-8">
                      <div className="flex items-center gap-2 mb-6 mt-2">
                        <div className="w-8 h-8 rounded-full bg-[#FAFAFA] flex items-center justify-center">
                          <MapPin size={16} className="text-[#8A1538]" />
                        </div>
                        <span className="text-[15px] font-bold text-gray-500">Rute Exit to Qatar</span>
                      </div>

                      <div className="flex justify-between items-end">
                        <div>
                          <h3 className="text-[20px] font-black mb-1.5 text-[#111] group-hover:text-[#8A1538] transition-colors line-clamp-1">
                            {item.name}
                          </h3>
                          <p className="text-gray-500 font-medium text-[14px] flex items-center gap-2">
                            <Bus size={14} className="text-[#D4AF37]" /> 
                            {formatIndoDate(item.departure_date)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[30px] font-black leading-none mb-1 text-[#8A1538] drop-shadow-sm">
                            {item.quota}
                          </div>
                          <p className="text-[11px] text-gray-400 font-extrabold uppercase tracking-widest leading-none">Total Kuota</p>
                        </div>
                      </div>
                    </div>

                    {/* Clean Bottom Bar */}
                    <div className="border-t border-gray-50 bg-[#FAFAFA] py-4 px-8 flex justify-between items-center group-hover:bg-[#FDFBF7] transition-colors">
                      <span className="text-[#555] font-semibold text-[13px] text-ellipsis overflow-hidden whitespace-nowrap pr-4">
                        <span className="inline-block w-2 h-2 rounded-full bg-[#D4AF37] mr-2"></span>
                        Klik untuk melihat daftar penumpang resmi
                      </span>
                      <button className="flex items-center justify-center w-8 h-8 rounded-full bg-white shadow-sm text-[#8A1538] group-hover:bg-[#8A1538] group-hover:text-white transition-colors shrink-0">
                        <ChevronRight size={16} strokeWidth={3} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* --- DETAIL POPUP (BOTTOM SHEET) --- */}
      <Sheet open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-8 pt-2 pb-10 sm:max-w-md mx-auto border-none bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-2xl" showCloseButton={false}>
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8 mt-2" />
          
          {selectedPackage && (
            <div className="space-y-8">
              <h2 className="text-[22px] font-black text-[#111] font-sans">Detail Keberangkatan</h2>

              {/* Featured Info Card */}
              <div className="bg-[#FDFBF7] border border-[#F5F1EB] rounded-[28px] p-6 text-[#111] space-y-4 shadow-[0_10px_20px_-10px_rgba(212,175,55,0.15)] relative overflow-hidden">
                <div className="absolute -right-4 -bottom-4 opacity-5 text-[#D4AF37]">
                  <Bus size={120} />
                </div>
                <div className="flex items-center gap-4 relative z-10">
                  <div className="w-12 h-12 rounded-[14px] bg-[#8A1538] flex items-center justify-center text-white shadow-lg">
                    <CalendarCheck size={20} />
                  </div>
                  <div>
                    <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Jadwal Bus</p>
                    <span className="text-[15px] font-black">{formatIndoDate(selectedPackage.departure_date)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 relative z-10">
                  <div className="w-12 h-12 rounded-[14px] bg-white border border-gray-100 flex items-center justify-center text-[#D4AF37] shadow-sm">
                    <Bus size={20} />
                  </div>
                  <div>
                    <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Tipe Armada</p>
                    <span className="text-[15px] font-black">Luxury Premium Coach</span>
                  </div>
                </div>
              </div>

              {/* Passenger List Section */}
              <div className="space-y-5">
                <div className="flex justify-between items-end px-1">
                  <div>
                    <h3 className="text-[18px] font-black text-[#111]">Daftar Penumpang</h3>
                    <p className="text-[13px] text-gray-500 font-medium">Berdasarkan data manifest resmi</p>
                  </div>
                  <div className="bg-[#8A1538]/10 text-[#8A1538] px-3 py-1 rounded-full text-[12px] font-black">
                    Terisi {passengers.length} / {selectedPackage.quota}
                  </div>
                </div>

                {isLoadingPassengers ? (
                  <div className="py-8 text-center flex flex-col items-center justify-center gap-2">
                    <Loader2 className="animate-spin text-[#8A1538]" size={24} />
                    <span className="text-xs text-gray-400">Memuat manifest penumpang...</span>
                  </div>
                ) : passengerError ? (
                  <div className="py-8 text-center text-xs text-rose-500 font-medium">
                    {passengerError}
                  </div>
                ) : passengers.length === 0 ? (
                  <div className="py-8 text-center text-xs text-gray-400">
                    Belum ada penumpang terdaftar di paket ini.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                    {passengers.map((passenger) => (
                      <div key={passenger.id} className="flex items-center justify-between p-4 bg-[#FAFAFA] border border-gray-100 rounded-2xl hover:bg-white transition-all hover:shadow-sm cursor-default">
                        <div className="flex items-center gap-4">
                          {/* Avatar Initials Placeholder */}
                          <div className="w-11 h-11 rounded-full bg-[#8A1538]/10 text-[#8A1538] flex items-center justify-center font-bold text-sm">
                            {getInitials(passenger.full_name)}
                          </div>
                          <div>
                            <h4 className="text-[15px] font-bold text-[#111] leading-tight">{passenger.full_name}</h4>
                            <p className="text-[11px] text-gray-400 mt-1 uppercase tracking-wider font-semibold">
                              Status: {translateStatus(passenger.status)}
                            </p>
                          </div>
                        </div>
                        {passenger.invoice_status && (
                          <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider shrink-0 ${
                            passenger.invoice_status === "fully_paid" 
                              ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                              : "bg-amber-50 text-amber-600 border border-amber-100"
                          }`}>
                            {passenger.invoice_status === "fully_paid" ? "Lunas" : "DP Paid"}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-3 mt-6">
                <button 
                  onClick={handleRegisterClick}
                  className="w-full flex items-center justify-center bg-[#8A1538] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-4 rounded-full text-[15px] shadow-xl shadow-[#8A1538]/20"
                >
                  Daftar Sekarang
                </button>
                <button 
                  onClick={() => setIsPopupOpen(false)}
                  className="w-full bg-gray-100 hover:bg-gray-200 active:scale-[0.98] transition-all text-gray-700 font-bold py-4 rounded-full text-[15px]"
                >
                  Tutup Detail
                </button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default JadwalBus;
