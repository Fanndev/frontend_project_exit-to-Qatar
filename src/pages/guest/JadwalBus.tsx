import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Menu, 
  Search, 
  MapPin, 
  ChevronRight, 
  Home as HomeIcon, 
  Calendar, 
  Compass, 
  MessageCircle,
  Bus,
  CalendarCheck,
  Loader2,
  AlertCircle
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import { usePaket } from "../../hooks/usePaket";
import { useBookingStore } from "../../stores/bookingStore";
import type { Paket } from "../../types/paket";

const formatDate = (dateString: string, formatStr: "MMMM" | "full") => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Tanggal tidak valid";
    
    if (formatStr === "MMMM") {
      return new Intl.DateTimeFormat("id-ID", { month: "long" }).format(date);
    }
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(date);
  } catch (e) {
    return "Tanggal tidak valid";
  }
};

const JadwalBus: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSchedule, setSelectedSchedule] = useState<Paket | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isAgreed, setIsAgreed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  
  const { pakets, loading, error } = usePaket();
  const { setSelectedPaket } = useBookingStore();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleCardClick = (paket: Paket) => {
    setSelectedSchedule(paket);
    setIsPopupOpen(true);
  };

  const handleContinue = () => {
    if (selectedSchedule) {
      setSelectedPaket(selectedSchedule);
      navigate("/register");
    }
  };

  const filteredPakets = pakets.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.group.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Grouping by month
  const groupedPakets: { [key: string]: Paket[] } = {};
  filteredPakets.forEach(paket => {
    try {
      const month = formatDate(paket.departure_date, "MMMM");
      if (!groupedPakets[month]) groupedPakets[month] = [];
      groupedPakets[month].push(paket);
    } catch (e) {
      console.error("Invalid date", paket.departure_date);
    }
  });

  return (
    <div className="min-h-[100dvh] bg-[#8B1E3F] text-white font-sans pb-32 lg:pb-10">
      {/* --- DESKTOP NAVIGATION --- */}
      <nav
        className={`hidden lg:flex fixed top-0 w-full z-50 transition-all duration-300 ease-in-out ${isScrolled ? "bg-white/90 backdrop-blur-md shadow-sm py-4" : "bg-transparent py-6"
          }`}
      >
        <div className="max-w-[1280px] w-full mx-auto px-8 flex justify-between items-center">
          <div className="w-[30%]">
            <Link to="/" className={`text-2xl font-bold tracking-tight ${isScrolled ? "text-[#8B1E3F]" : "text-white"}`}>
              ExitByMisykat
            </Link>
          </div>

          <div className="flex-1 flex justify-center items-center space-x-10">
            <Link to="/" className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}>Beranda</Link>
            <Link to="/jadwal-bus" className={`text-[15px] font-bold transition-all hover:!no-underline ${isScrolled ? "text-[#8B1E3F]" : "text-white drop-shadow-md"}`}>Jadwal Bus</Link>
            <Link to="/destinasi" className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}>Destinasi</Link>
            <Link to="/#tentang" className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}>Tentang</Link>
            <Link to="/kontak" className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}>Kontak</Link>
          </div>
          
          <div className="w-[30%] flex justify-end">
            <button 
              onClick={() => {
                const firstAvailable = filteredPakets.find(p => p.is_active);
                if (firstAvailable) handleCardClick(firstAvailable);
              }}
              className={`px-7 py-2.5 rounded-full font-bold transition-all duration-300 hover:scale-[1.03] shadow-md ${isScrolled
              ? "bg-[#8B1E3F] text-white hover:bg-[#7a1a36]"
              : "bg-white text-[#8B1E3F] hover:bg-gray-100"
              }`}>
              Booking Sekarang
            </button>
          </div>
        </div>
      </nav>

      {/* --- HEADER --- */}
      <header className="flex lg:hidden items-center justify-between px-6 py-6 pt-12">
        <button className="p-2 -ml-2">
          <Menu size={28} />
        </button>
        <h1 className="text-xl font-bold tracking-tight text-white">ExitByMisykat</h1>
        <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-gray-500">
          <img
            src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=100&auto=format&fit=crop"
            alt="User"
            className="w-full h-full object-cover"
          />
        </div>
      </header>

      {/* --- SEARCH BAR --- */}
      <div className="px-6 mb-8 max-w-[1280px] w-full mx-auto lg:px-8 lg:pt-32">
        <div className="relative group w-full lg:max-w-xl">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search size={22} className="text-white/60 group-focus-within:text-white transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Cari Paket Perjalanan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/10 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all text-lg"
          />
        </div>
      </div>

      {/* --- SCHEDULE LIST --- */}
      <div className="px-6 space-y-10 max-w-[1280px] w-full mx-auto lg:px-8">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="animate-spin text-white mb-4" size={48} />
            <p className="text-white/80 font-medium">Memuat jadwal bus...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-2xl p-6 flex items-center gap-4">
            <AlertCircle className="text-red-400" size={32} />
            <div>
              <h3 className="font-bold text-red-100">Gagal Memuat Jadwal</h3>
              <p className="text-red-200/80 text-sm">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && Object.keys(groupedPakets).length === 0 && (
          <div className="text-center py-20">
            <p className="text-white/60 text-lg italic">Tidak ada jadwal tersedia untuk pencarian ini.</p>
          </div>
        )}

        {!loading && !error && Object.entries(groupedPakets).map(([month, items]) => (
          <div key={month} className="space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight mb-6 text-white">{month}</h2>

            <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8">
              {items.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => handleCardClick(item)}
                  className="bg-[#7a1a36]/60 backdrop-blur-sm rounded-[24px] overflow-hidden border border-white/5 shadow-xl cursor-pointer active:scale-[0.98] transition-all group hover:bg-[#7a1a36]/80"
                >
                  {/* Card Content */}
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2 text-white/80">
                        <MapPin size={16} />
                        <span className="text-[14px] font-medium">{item.group}</span>
                      </div>
                      <div className="bg-white/10 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                        {item.is_active ? "Tersedia" : "Penuh"}
                      </div>
                    </div>

                    <div className="flex justify-between items-end">
                      <div>
                        <h3 className="text-[20px] font-bold mb-1 text-white">
                          {formatDate(item.departure_date, "full")}
                        </h3>
                        <p className="text-white/60 text-[13px]">{item.name}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-[24px] font-black leading-none mb-1 text-white">SR {Number(item.price).toLocaleString()}</div>
                        <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest leading-none">Harga Paket</p>
                      </div>
                    </div>
                  </div>

                  {/* Status Strip */}
                  <div className={`bg-emerald-500 py-2.5 px-6 flex justify-between items-center`}>
                    <span className="text-white text-[11px] font-bold">
                      Batas Kuota: {item.quota} Orang
                    </span>
                    <span className="text-white text-[11px] font-bold flex items-center gap-1">
                      Pilih Jadwal <ChevronRight size={12} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* --- DETAIL POPUP (BOTTOM SHEET) --- */}
      <Sheet open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-8 pt-2 pb-10 sm:max-w-md mx-auto border-none bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar" showCloseButton={false}>
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8 mt-2" />
          
          <div className="space-y-8">
            <div className="flex justify-between items-center">
              <h2 className="text-[22px] font-bold text-[#111] font-sans">Detail Keberangkatan</h2>
              <span className="bg-[#8B1E3F]/10 text-[#8B1E3F] px-3 py-1 rounded-full text-xs font-bold">
                {selectedSchedule?.group}
              </span>
            </div>

            {/* Featured Info Card (Yellow) */}
            <div className="bg-[#EAB308] rounded-[28px] p-6 text-[#111] space-y-4 shadow-lg shadow-yellow-600/10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <CalendarCheck size={20} className="text-[#111]" />
                </div>
                <span className="text-[16px] font-bold">
                  {selectedSchedule && formatDate(selectedSchedule.departure_date, "full")}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Bus size={20} className="text-[#111]" />
                </div>
                <span className="text-[16px] font-bold">Luxury Coach - Maks {selectedSchedule?.quota} Peserta</span>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="bg-gray-50 rounded-[28px] p-6 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Harga Total</span>
                <span className="text-xl font-black text-[#111]">SR {Number(selectedSchedule?.price || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500 font-medium">Minimal DP</span>
                <span className="font-bold text-emerald-600">SR {Number(selectedSchedule?.dp || 0).toLocaleString()}</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-2 italic">* Pelunasan dapat dilakukan sebelum keberangkatan.</p>
            </div>

            {/* Terms Teaser */}
            <div className="px-1">
              <h3 className="text-[18px] font-bold text-[#111] mb-2">Deskripsi</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                {selectedSchedule?.description || "Nikmati perjalanan nyaman dengan fasilitas terbaik kami."}
              </p>
            </div>

            {/* Footer Button */}
            <button 
              onClick={() => setIsTermsOpen(true)}
              className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-[#8B1E3F]/10 mt-4"
            >
              Booking Sekarang
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* --- TERMS & CONDITIONS POPUP (BOTTOM SHEET) --- */}
      <Sheet open={isTermsOpen} onOpenChange={setIsTermsOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-6 pt-8 pb-8 sm:max-w-md mx-auto border-none bg-white h-[90dvh] flex flex-col outline-none no-scrollbar shadow-2xl" showCloseButton={false}>
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-[22px] font-bold text-[#111] font-sans leading-tight max-w-[200px]">Syarat & Ketentuan Layanan</h2>
            <button 
              onClick={() => setIsTermsOpen(false)}
              className="bg-gray-100 text-[#555] font-bold text-[14px] px-5 py-2.5 rounded-full hover:bg-gray-200 transition-colors"
            >
              Tutup
            </button>
          </div>

          {/* Scrollable Content Box */}
          <div className="flex-1 bg-[#F5F1EB] rounded-[24px] p-6 overflow-y-auto mb-6 relative custom-scrollbar space-y-6">
            <div className="prose prose-sm prose-stone">
              <div dangerouslySetInnerHTML={{ __html: selectedSchedule?.terms_and_conditions || "Syarat dan ketentuan berlaku." }} />
            </div>
          </div>

          {/* Fixed Bottom Section */}
          <div className="mt-auto space-y-6 shrink-0 relative bg-white pb-2 pt-2">
            <div className="absolute -top-16 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none"></div>
            
            <button 
              disabled={!isAgreed}
              onClick={handleContinue}
              className={`relative z-10 w-full font-bold py-5 rounded-[24px] text-[16px] transition-all shadow-xl -mt-8 ${
                isAgreed 
                ? "bg-[#EAB308] text-[#111] hover:bg-yellow-400 shadow-yellow-600/10 active:scale-[0.98]" 
                : "bg-[#E9E4DB] text-[#A8A096] shadow-transparent"
              }`}
            >
              Setuju & Lanjut
            </button>
             
            <label className="flex items-start gap-4 cursor-pointer px-2 z-10 relative">
              <div className="relative flex items-center justify-center mt-0.5 shrink-0">
                <input 
                  type="checkbox" 
                  checked={isAgreed}
                  onChange={(e) => setIsAgreed(e.target.checked)}
                  className="peer appearance-none w-6 h-6 bg-[#E0Dcd3] border-none rounded-[6px] checked:bg-[#EAB308] transition-colors cursor-pointer"
                />
                <div className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity">
                  <svg width="12" height="10" viewBox="0 0 14 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              <span className="text-[14px] font-bold text-[#111] leading-snug pt-0.5">
                Saya telah membaca, memahami, dan setuju dengan semua syarat & ketentuan
              </span>
            </label>
          </div>
        </SheetContent>
      </Sheet>

      {/* --- MOBILE BOTTOM NAVIGATION --- */}
      <nav className="fixed lg:hidden bottom-0 w-full bg-white text-[#9CA3AF] z-50 border-t border-gray-100 flex justify-around items-center pt-3 pb-8 px-2 max-w-md mx-auto left-0 right-0 rounded-t-[24px] shadow-[0_-8px_20px_rgba(0,0,0,0.05)]">
        {/* Beranda */}
        <Link to="/" className="flex flex-col items-center justify-center w-[72px] gap-1">
          <HomeIcon size={24} className="text-[#9CA3AF]" strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none text-[#9CA3AF]">Beranda</span>
        </Link>

        {/* Jadwal Bus */}
        <Link to="/jadwal-bus" className="flex flex-col items-center justify-center w-[72px] gap-1">
          <Calendar size={24} className="text-[#8B1E3F]" strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none text-[#8B1E3F]">Jadwal Bus</span>
        </Link>

        {/* Destinasi */}
        <Link to="/destinasi" className="flex flex-col items-center justify-center w-[72px] gap-1 text-[#9CA3AF]">
          <Compass size={24} strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none">Destinasi</span>
        </Link>

        {/* Kontak */}
        <Link to="/kontak" className="flex flex-col items-center justify-center w-[72px] gap-1 text-[#9CA3AF]">
          <MessageCircle size={24} strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none">Kontak</span>
        </Link>

        {/* Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] bg-[#111]/10 rounded-full"></div>
      </nav>
    </div>
  );
};

export default JadwalBus;
