import React, { useState } from "react";
import { 
  Menu, 
  Search, 
  MapPin, 
  ChevronRight, 
  Bus,
  CalendarCheck
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import Navbar from "../../components/guest/Navbar";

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
  statusBg: string;
  statusTextClass: string;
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
          statusText: "Berangkat 3 Ags",
          statusColor: "text-amber-600",
          statusBg: "bg-amber-100",
          statusTextClass: "Akan Berangkat Pada 3 Agustus 2026"
        },
        {
          id: 2,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 8 Agustus 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "21/50",
          statusText: "Berangkat 8 Ags",
          statusColor: "text-emerald-700",
          statusBg: "bg-emerald-100",
          statusTextClass: "Akan Berangkat Pada 8 Agustus 2026"
        },
        {
          id: 3,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 16 Agustus 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "4/50",
          statusText: "Hampir Penuh",
          statusColor: "text-rose-700",
          statusBg: "bg-rose-100",
          statusTextClass: "Sisa 4 Kursi - Segera Booking"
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
          statusText: "Tersedia",
          statusColor: "text-emerald-700",
          statusBg: "bg-emerald-100",
          statusTextClass: "Akan Berangkat Pada 3 September 2026"
        },
        {
          id: 5,
          location: "Aziziyyah, Makkah.",
          date: "Senin, 10 September 2026",
          time: "Pukul 16.00 (Waktu Lokal Saudi)",
          slots: "1/50",
          statusText: "Sisa 1 Kursi",
          statusColor: "text-rose-700",
          statusBg: "bg-rose-100",
          statusTextClass: "Sisa 1 Kursi Terakhir"
        }
      ]
    }
  ];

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
          <h1 className="text-xl font-black tracking-tight text-white">ExitByMisykat.</h1>
          <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-gray-500">
            <img
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=100&auto=format&fit=crop"
              alt="User"
              className="w-full h-full object-cover"
            />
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
              placeholder="Cari bulan atau lokasi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white rounded-full py-4 pl-14 pr-6 text-[#111] placeholder:text-gray-400 focus:outline-none shadow-[0_15px_30px_rgba(0,0,0,0.15)] font-medium text-[16px] transition-all"
            />
          </div>
        </div>
      </section>

      {/* --- SCHEDULE LIST --- */}
      <div className="px-6 space-y-12 max-w-[1280px] w-full mx-auto lg:px-8 -mt-6 relative z-20">
        {schedules.map((section) => (
          <div key={section.month} className="space-y-6">
            <h2 className="text-[28px] font-black tracking-tight text-[#111] border-l-4 border-[#8A1538] pl-4">{section.month} <span className="text-[#D4AF37] relative -top-1 ml-1 text-xl">•</span></h2>

            <div className="space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8">
              {section.items.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => handleCardClick(item)}
                  className="bg-white rounded-[28px] overflow-hidden border border-gray-100/50 shadow-[0_15px_40px_-15px_rgba(0,0,0,0.05)] cursor-pointer hover:shadow-[0_20px_50px_-15px_rgba(138,21,56,0.1)] hover:-translate-y-1 transition-all duration-300 relative group"
                >
                  {/* Status Strip Top Left Overlay */}
                  <div className={`absolute top-6 right-6 ${item.statusBg} ${item.statusColor} px-3 py-1.5 rounded-full text-[12px] font-bold tracking-wide`}>
                    {item.statusText}
                  </div>

                  <div className="p-8">
                    <div className="flex items-center gap-2 mb-8 mt-2">
                       <div className="w-8 h-8 rounded-full bg-[#FAFAFA] flex items-center justify-center">
                         <MapPin size={16} className="text-[#8A1538]" />
                       </div>
                       <span className="text-[15px] font-bold text-gray-500">{item.location}</span>
                    </div>

                    <div className="flex justify-between items-end">
                      <div>
                        <h3 className="text-[22px] font-black mb-1.5 text-[#111] group-hover:text-[#8A1538] transition-colors">{item.date}</h3>
                        <p className="text-gray-500 font-medium text-[14px] flex items-center gap-2">
                          <Bus size={14} className="text-[#D4AF37]" /> {item.time}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-[32px] font-black leading-none mb-1 text-[#8A1538] drop-shadow-sm">{item.slots}</div>
                        <p className="text-[11px] text-gray-400 font-extrabold uppercase tracking-widest leading-none">Slot Kouta</p>
                      </div>
                    </div>
                  </div>

                  {/* Clean Bottom Bar */}
                  <div className="border-t border-gray-50 bg-[#FAFAFA] py-4 px-8 flex justify-between items-center group-hover:bg-[#FDFBF7] transition-colors">
                    <span className="text-[#555] font-semibold text-[13px] text-ellipsis overflow-hidden whitespace-nowrap pr-4">
                      <span className="inline-block w-2 h-2 rounded-full bg-[#D4AF37] mr-2"></span>
                      {item.statusTextClass}
                    </span>
                    <button className="flex items-center justify-center w-8 h-8 rounded-full bg-white shadow-sm text-[#8A1538] group-hover:bg-[#8A1538] group-hover:text-white transition-colors shrink-0">
                      <ChevronRight size={16} strokeWidth={3} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* --- DETAIL POPUP (BOTTOM SHEET) --- */}
      <Sheet open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-8 pt-2 pb-10 sm:max-w-md mx-auto border-none bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-2xl" showCloseButton={false}>
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8 mt-2" />
          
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
                  <span className="text-[16px] font-black">{selectedSchedule?.date}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 relative z-10">
                <div className="w-12 h-12 rounded-[14px] bg-white border border-gray-100 flex items-center justify-center text-[#D4AF37] shadow-sm">
                  <Bus size={20} />
                </div>
                <div>
                  <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Tipe Armada</p>
                  <span className="text-[16px] font-black">Luxury Premium Coach</span>
                </div>
              </div>
            </div>

            {/* Passenger List Section */}
            <div className="space-y-5">
              <div className="flex justify-between items-end px-1">
                <div>
                  <h3 className="text-[18px] font-black text-[#111]">Daftar Penumpang</h3>
                  <p className="text-[13px] text-gray-500 font-medium">Berdasarkan nama pendaftar</p>
                </div>
                <div className="bg-[#8A1538]/10 text-[#8A1538] px-3 py-1 rounded-full text-[12px] font-black">
                  Terisi {selectedSchedule?.slots}
                </div>
              </div>

              <div className="space-y-3">
                {mockPassengers.map((passenger) => (
                  <div key={passenger.id} className="flex items-center justify-between p-4 bg-[#FAFAFA] border border-gray-100 rounded-2xl hover:bg-white transition-colors hover:shadow-md cursor-default">
                    <div className="flex items-center gap-4">
                      <img 
                        src={passenger.image} 
                        alt={passenger.name} 
                        className="w-12 h-12 rounded-full object-cover" 
                      />
                      <div>
                        <h4 className="text-[16px] font-bold text-[#111] leading-tight">{passenger.name}</h4>
                        <p className="text-[12px] font-bold text-[#D4AF37] mt-1">{passenger.seat}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Button */}
            <button 
              onClick={() => setIsTermsOpen(true)}
              className="w-full bg-[#8A1538] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-5 rounded-full text-[16px] shadow-xl shadow-[#8A1538]/20 mt-4"
            >
              Lanjutkan Booking
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* --- TERMS & CONDITIONS POPUP (BOTTOM SHEET) --- */}
      <Sheet open={isTermsOpen} onOpenChange={setIsTermsOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-6 pt-8 pb-8 sm:max-w-md mx-auto border-none bg-white h-[90dvh] flex flex-col outline-none no-scrollbar shadow-[0_-20px_50px_rgba(0,0,0,0.1)]" showCloseButton={false}>
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-[26px] font-black text-[#111] font-sans leading-tight max-w-[200px]">Syarat & Ketentuan</h2>
            <button 
              onClick={() => setIsTermsOpen(false)}
              className="bg-[#FAFAFA] text-[#555] font-bold text-[14px] px-5 py-2.5 rounded-full hover:bg-gray-100 border border-gray-100 transition-colors"
            >
              Tutup
            </button>
          </div>

          {/* Scrollable Content Box */}
          <div className="flex-1 bg-[#FAFAFA] border border-gray-50 rounded-[28px] p-6 lg:p-8 overflow-y-auto mb-6 relative custom-scrollbar space-y-8">
            <div>
              <h3 className="text-[#D4AF37] font-black text-[18px] mb-3 border-b border-gray-200 pb-2">1. Ketentuan Umum</h3>
              <p className="text-gray-600 text-[14px] leading-relaxed mb-3 font-medium">
                Dengan mengikuti layanan Exit by Misykat, peserta memahami bahwa perjalanan dilakukan untuk kebutuhan visa extension dan liburan singkat sesuai paket yang dipilih.
              </p>
              <p className="text-gray-600 text-[14px] leading-relaxed font-medium">
                Peserta wajib memberikan data yang benar, aktif, dan dapat diverifikasi oleh tim kami. Kesalahan data yang menyebabkan kendala keberangkatan menjadi tanggung jawab peserta.
              </p>
            </div>

            <div>
              <h3 className="text-[#D4AF37] font-black text-[18px] mb-3 border-b border-gray-200 pb-2">2. Dokumen Perjalanan</h3>
              <p className="text-gray-600 text-[14px] leading-relaxed font-medium">
                Paspor harus masih berlaku sesuai ketentuan imigrasi yang berlaku. Peserta wajib membawa dokumen asli selama perjalanan dan memastikan tidak ada masalah hukum. Tim Exit by Misykat berhak menolak keberangkatan apabila dokumen tidak valid.
              </p>
            </div>

            <div>
              <h3 className="text-[#D4AF37] font-black text-[18px] mb-3 border-b border-gray-200 pb-2">3. Jadwal & Operasional</h3>
              <p className="text-gray-600 text-[14px] leading-relaxed font-medium">
                 Waktu keberangkatan, titik kumpul, dan estimasi tiba dapat berubah sewaktu-waktu menyesuaikan kondisi di lapangan, seperti cuaca dan lalu lintas.
              </p>
            </div>
          </div>

          {/* Fixed Bottom Section */}
          <div className="mt-auto space-y-6 shrink-0 relative bg-white pb-2 pt-2">
            <div className="absolute -top-16 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none"></div>
            
            <button 
              disabled={!isAgreed}
              className={`relative z-10 w-full font-bold py-5 rounded-full text-[16px] transition-all shadow-xl -mt-8 ${
                isAgreed 
                ? "bg-[#D4AF37] text-white hover:bg-[#c49f30] shadow-[#D4AF37]/20 active:scale-[0.98]" 
                : "bg-gray-100 text-gray-400 shadow-transparent"
              }`}
            >
              Setuju & Lanjut Pembayaran
            </button>
             
            <label className="flex items-start gap-4 cursor-pointer px-2 z-10 relative">
              <div className="relative flex items-center justify-center mt-0.5 shrink-0">
                <input 
                  type="checkbox" 
                  checked={isAgreed}
                  onChange={(e) => setIsAgreed(e.target.checked)}
                  className="peer appearance-none w-6 h-6 bg-[#FAFAFA] border-2 border-gray-200 rounded-[8px] checked:bg-[#8A1538] checked:border-[#8A1538] transition-colors cursor-pointer"
                />
                <div className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity">
                  <svg width="12" height="10" viewBox="0 0 14 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              <span className="text-[14px] font-bold text-[#111] leading-snug pt-0.5">
                Saya telah membaca dan menyetujui seluruh syarat & ketentuan layanan.
              </span>
            </label>
          </div>
        </SheetContent>
      </Sheet>

      {/* --- MOBILE BOTTOM NAVIGATION --- REMOVED (Navbar handles this) */}
    </div>
  );
};

export default JadwalBus;
