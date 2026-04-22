import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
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
  CalendarCheck
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";

interface Passenger {
  id: number;
  name: string;
  seat: string;
  image: string;
}

interface ScheduleItem {
  id: number;
  location: string;
  date: string;
  time: string;
  slots: string;
  statusText: string;
  statusColor: string;
}

const mockPassengers: Passenger[] = [
  { id: 1, name: "Budi Santoso", seat: "Kursi 01A", image: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?q=80&w=100&auto=format&fit=crop" },
  { id: 2, name: "Siti Rahayu", seat: "Kursi 01B", image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=100&auto=format&fit=crop" },
  { id: 3, name: "Ahmad Fauzi", seat: "Kursi 02A", image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=100&auto=format&fit=crop" },
];

interface MonthlySchedule {
  month: string;
  items: ScheduleItem[];
}

const JadwalBus: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleItem | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isAgreed, setIsAgreed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleCardClick = (item: ScheduleItem) => {
    setSelectedSchedule(item);
    setIsPopupOpen(true);
  };

  const schedules: MonthlySchedule[] = [
    {
      month: "Agustus",
      items: [
        {
          id: 1,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 3 Agustus 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "38/50",
          statusText: "Akan Berangkat Pada 3 Agustus 2026",
          statusColor: "bg-orange-400",
        },
        {
          id: 2,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 8 Agustus 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "21/50",
          statusText: "Akan Berangkat Pada 8 Agustus 2026",
          statusColor: "bg-emerald-500",
        },
        {
          id: 3,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 16 Agustus 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "4/50",
          statusText: "Akan Berangkat Pada 16 Agustus 2026",
          statusColor: "bg-emerald-500",
        }
      ]
    },
    {
      month: "September",
      items: [
        {
          id: 4,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 3 September 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "49/50",
          statusText: "Akan Berangkat Pada 3 September 2026",
          statusColor: "bg-rose-500",
        },
        {
          id: 5,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 3 September 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "1/50",
          statusText: "Akan Berangkat Pada 3 September 2026",
          statusColor: "bg-emerald-500",
        }
      ]
    }
  ];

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
            <button className={`px-7 py-2.5 rounded-full font-bold transition-all duration-300 hover:scale-[1.03] shadow-md ${isScrolled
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
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/10 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all text-lg"
          />
        </div>
      </div>

      {/* --- SCHEDULE LIST --- */}
      <div className="px-6 space-y-10 max-w-[1280px] w-full mx-auto lg:px-8">
        {schedules.map((section) => (
          <div key={section.month} className="space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight mb-6 text-white">{section.month}</h2>

            <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8">
              {section.items.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => handleCardClick(item)}
                  className="bg-[#7a1a36]/60 backdrop-blur-sm rounded-[24px] overflow-hidden border border-white/5 shadow-xl cursor-pointer active:scale-[0.98] transition-all"
                >
                  {/* Card Content */}
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-2 text-white/80">
                        <MapPin size={16} />
                        <span className="text-[14px] font-medium">{item.location}</span>
                      </div>
                      <button className="flex items-center gap-1 text-[11px] text-white/60 hover:text-white transition-colors uppercase tracking-wider font-bold">
                        Lihat List Penumpang <ChevronRight size={12} />
                      </button>
                    </div>

                    <div className="flex justify-between items-end">
                      <div>
                        <h3 className="text-[20px] font-bold mb-1 text-white">{item.date}</h3>
                        <p className="text-white/60 text-[13px]">{item.time}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-[28px] font-black leading-none mb-1 text-white">{item.slots}</div>
                        <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest leading-none">Slot Penumpang</p>
                      </div>
                    </div>
                  </div>

                  {/* Status Strip */}
                  <div className={`${item.statusColor} py-2.5 px-6 flex justify-end`}>
                    <span className="text-white text-[11px] font-bold">
                      {item.statusText}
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
            <h2 className="text-[22px] font-bold text-[#111] font-sans">Detail Keberangkatan</h2>

            {/* Featured Info Card (Yellow) */}
            <div className="bg-[#EAB308] rounded-[28px] p-6 text-[#111] space-y-4 shadow-lg shadow-yellow-600/10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <CalendarCheck size={20} className="text-[#111]" />
                </div>
                <span className="text-[16px] font-bold">{selectedSchedule?.date} • {selectedSchedule?.time.split(" ")[1]}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Bus size={20} className="text-[#111]" />
                </div>
                <span className="text-[16px] font-bold">Luxury Coach - Seat 2-2</span>
              </div>
            </div>

            {/* Passenger List Section */}
            <div className="space-y-5">
              <div className="flex justify-between items-center px-1">
                <h3 className="text-[18px] font-bold text-[#111]">Daftar Penumpang</h3>
                <span className="text-[14px] text-gray-400 font-medium tracking-tight">Terisi {selectedSchedule?.slots}</span>
              </div>

              <div className="space-y-2">
                {mockPassengers.map((passenger) => (
                  <div key={passenger.id} className="flex items-center justify-between p-3 rounded-2xl hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <img 
                        src={passenger.image} 
                        alt={passenger.name} 
                        className="w-12 h-12 rounded-full object-cover ring-2 ring-gray-100" 
                      />
                      <div>
                        <h4 className="text-[15px] font-bold text-[#333] leading-tight">{passenger.name}</h4>
                        <p className="text-[12px] font-medium text-gray-400 mt-1 uppercase tracking-wider">{passenger.seat}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Button */}
            <button 
              onClick={() => setIsTermsOpen(true)}
              className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-maroon-900/10 mt-4"
            >
              Pilih Jadwal Ini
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
            <div>
              <h3 className="text-[#8B1E3F] font-black text-[16px] mb-2">1. Ketentuan Umum</h3>
              <p className="text-[#333] text-[14px] leading-relaxed mb-3 font-medium">
                Dengan mengikuti layanan Exit by Misykat, peserta memahami bahwa perjalanan dilakukan untuk kebutuhan visa extension dan liburan singkat sesuai paket yang dipilih.
              </p>
              <p className="text-[#333] text-[14px] leading-relaxed font-medium">
                Peserta wajib memberikan data yang benar, aktif, dan dapat diverifikasi oleh tim kami. Kesalahan data yang menyebabkatn kendala keberangkatan menjadi tanggung jawab peserta.
              </p>
            </div>

            <div>
              <h3 className="text-[#8B1E3F] font-black text-[16px] mb-2">2. Dokumen Perjalanan</h3>
              <p className="text-[#333] text-[14px] leading-relaxed font-medium">
                Paspor harus masih berlaku sesuai ketentuan imigrasi yang berlaku. Peserta wajib membawa dokumen asli selama perjalanan dan memastikan tidak ada masalah hukum terkait dokumen tersebut. Tim Exit by Misykat berhak menolak keberangkatan apabila dokumen yang diberikan tidak lengkap, tidak valid, atau tidak sesuai dengan ketentuan operator perjalanan.
              </p>
            </div>

            <div>
              <h3 className="text-[#8B1E3F] font-black text-[16px] mb-2">3. Jadwal & Operasional</h3>
              <p className="text-[#333] text-[14px] leading-relaxed font-medium">
                Waktu keberangkatan, titik kumpul, dan estimasi tiba dapat berubah sesuai kondisi di lapangan, seperti cuaca, lalu lintas, dsb.
              </p>
            </div>
            
            {/* Gradient Overlay applied via parent for inner scroll fade if needed */}
          </div>

          {/* Fixed Bottom Section */}
          <div className="mt-auto space-y-6 shrink-0 relative bg-white pb-2 pt-2">
            {/* Gradient blend to connect beige box with white bottom */}
            <div className="absolute -top-16 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none"></div>
            
            <button 
              disabled={!isAgreed}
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
