import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, MapPin, ChevronRight,
  Calendar, Loader2, AlertCircle, Users, Bus, CalendarCheck, Menu
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import { usePaket } from "../../hooks/usePaket";
import { useBookingStore } from "../../stores/bookingStore";
import type { Paket } from "../../types/paket";
import { formatRupiah } from "../../utils/formatRupiah";
import Navigation from "../../components/guest/Navigation";

// ── Helpers ────────────────────────────────────────────────────────────────────
const formatDate = (dateString: string, fmt: "full" | "monthYear") => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "—";
    const locale = "id-ID";
    if (fmt === "full")
      return new Intl.DateTimeFormat(locale, {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
      }).format(date);
    return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
  } catch { return "—"; }
};

const isUpcoming = (dateString: string) => {
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return d >= today;
};

const getDaysLeft = (dateString: string) => {
  const d = new Date(dateString);
  const today = new Date(); today.setHours(0, 0, 0, 0); d.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

const PALETTES = [
  { from: "from-[#8B1E3F]", to: "to-[#C0395C]", text: "text-rose-600", light: "bg-rose-50", dot: "bg-[#8B1E3F]", shadow: "shadow-rose-900/25" },
  { from: "from-[#1A5276]", to: "to-[#2E86C1]", text: "text-blue-600", light: "bg-blue-50", dot: "bg-[#1A5276]", shadow: "shadow-blue-900/25" },
  { from: "from-[#145A32]", to: "to-[#1E8449]", text: "text-emerald-600", light: "bg-emerald-50", dot: "bg-[#145A32]", shadow: "shadow-emerald-900/25" },
  { from: "from-[#6C3483]", to: "to-[#9B59B6]", text: "text-purple-600", light: "bg-purple-50", dot: "bg-[#6C3483]", shadow: "shadow-purple-900/25" },
  { from: "from-[#784212]", to: "to-[#CA6F1E]", text: "text-orange-600", light: "bg-orange-50", dot: "bg-[#784212]", shadow: "shadow-orange-900/25" },
];

const JadwalBus: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSchedule, setSelectedSchedule] = useState<Paket | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isAgreed, setIsAgreed] = useState(false);

  const { pakets, loading, error } = usePaket();
  const { setSelectedPaket } = useBookingStore();
  const navigate = useNavigate();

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

  const upcomingPakets = pakets
    .filter((p) => isUpcoming(p.departure_date))
    .filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.group.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime());

  const groupedPakets: Record<string, { paket: Paket; globalIdx: number }[]> = {};
  upcomingPakets.forEach((paket, globalIdx) => {
    const key = formatDate(paket.departure_date, "monthYear");
    if (!groupedPakets[key]) groupedPakets[key] = [];
    groupedPakets[key].push({ paket, globalIdx });
  });

  return (
    <div className="min-h-[100dvh] bg-[#8B1E3F] text-white font-sans pb-32 lg:pb-10">
      <Navigation />

      {/* ── MOBILE HEADER ── */}
      <header className="flex lg:hidden items-center justify-between px-6 py-6 pt-12">
        <button className="p-2 -ml-2"><Menu size={28} /></button>
        <h1 className="text-xl font-bold tracking-tight">ExitByMisykat</h1>
        <div className="w-10 h-10 rounded-full border-2 border-white/20 bg-white/10" />
      </header>

      {/* ── PAGE TITLE ── */}
      <div className="px-6 max-w-[1280px] w-full mx-auto lg:px-8 lg:pt-32 mb-4">
        <h1 className="text-4xl font-extrabold tracking-tight text-white mb-1">Jadwal Bus</h1>
        <p className="text-white/60 text-sm">Pilih jadwal keberangkatan yang sesuai</p>
      </div>

      {/* ── SEARCH BAR ── */}
      <div className="px-6 mb-8 max-w-[1280px] w-full mx-auto lg:px-8">
        <div className="relative group w-full lg:max-w-xl">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search size={20} className="text-white/60 group-focus-within:text-white transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Cari paket perjalanan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/10 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all text-base"
          />
        </div>
      </div>

      {/* ── SCHEDULE LIST ── */}
      <div className="px-6 space-y-10 max-w-[1280px] w-full mx-auto lg:px-8">
        {loading && (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="animate-spin text-white mb-4" size={44} />
            <p className="text-white/70 font-medium">Memuat jadwal bus...</p>
          </div>
        )}

        {error && !loading && (
          <div className="bg-red-500/20 border border-red-500/40 rounded-2xl p-6 flex items-center gap-4">
            <AlertCircle className="text-red-400 shrink-0" size={32} />
            <div>
              <h3 className="font-bold text-red-100">Gagal Memuat Jadwal</h3>
              <p className="text-red-200/80 text-sm mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {!loading && !error && Object.keys(groupedPakets).length === 0 && (
          <div className="text-center py-24">
            <Calendar size={48} className="mx-auto text-white/30 mb-4" />
            <p className="text-white/50 text-lg italic">
              {searchQuery ? "Jadwal tidak ditemukan." : "Belum ada jadwal tersedia."}
            </p>
          </div>
        )}

        {!loading && !error && Object.entries(groupedPakets).map(([month, entries]) => (
          <div key={month} className="space-y-4">
            <div className="flex items-center gap-3 mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-white">{month}</h2>
              <span className="bg-white/15 text-white/80 text-xs font-bold px-3 py-1 rounded-full">
                {entries.length} jadwal
              </span>
            </div>

            <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6">
              {entries.map(({ paket: item, globalIdx }) => {
                const daysLeft = getDaysLeft(item.departure_date);
                const p = PALETTES[globalIdx % PALETTES.length];

                return (
                  <div key={item.id} onClick={() => handleCardClick(item)} className="group cursor-pointer select-none">
                    <div className={`bg-white rounded-[22px] overflow-hidden transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.98] shadow-xl ${p.shadow}`}>
                      <div className={`bg-gradient-to-r ${p.from} ${p.to} px-5 pt-4 pb-5 relative overflow-hidden`}>
                        <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-white/10 pointer-events-none" />
                        <div className="absolute -bottom-6 -right-16 w-36 h-36 rounded-full bg-white/8 pointer-events-none" />
                        <div className="relative z-10 flex items-start justify-between mb-4">
                          <div>
                            <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest mb-0.5">Paket Perjalanan</p>
                            <h3 className="text-white text-[16px] font-black leading-tight max-w-[200px]">{item.name}</h3>
                          </div>
                          <span className={`text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider shrink-0 ml-2 ${item.is_active ? "bg-white/25 text-white" : "bg-red-600/80 text-white"}`}>
                            {item.is_active ? "✓ Tersedia" : "✗ Penuh"}
                          </span>
                        </div>
                        <div className="relative z-10 flex items-center gap-2">
                          <div className="text-center">
                            <p className="text-white/55 text-[9px] uppercase tracking-widest">Dari</p>
                            <p className="text-white text-[22px] font-black leading-none">IDN</p>
                          </div>
                          <div className="flex-1 flex items-center gap-1.5 px-2">
                            <div className="h-[1.5px] flex-1 bg-white/30 rounded-full" />
                            <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                              <Bus size={13} className="text-white" />
                            </div>
                            <div className="h-[1.5px] flex-1 bg-white/30 rounded-full" />
                          </div>
                          <div className="text-center">
                            <p className="text-white/55 text-[9px] uppercase tracking-widest">Tujuan</p>
                            <p className="text-white text-[22px] font-black leading-none">KSA</p>
                          </div>
                        </div>
                      </div>
                      <div className="relative flex items-center bg-white">
                        <div className={`absolute -left-2.5 w-5 h-5 rounded-full ${p.dot}`} />
                        <div className="flex-1 border-t-2 border-dashed border-gray-200 mx-4" />
                        <div className={`absolute -right-2.5 w-5 h-5 rounded-full ${p.dot}`} />
                      </div>
                      <div className="px-5 pt-4 pb-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mb-0.5">Keberangkatan</p>
                            <p className="text-[13px] font-black text-gray-800 leading-snug">{formatDate(item.departure_date, "full")}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mb-0.5">Mulai dari</p>
                            <p className={`text-[19px] font-black leading-none ${p.text}`}>{formatRupiah(item.price)}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                              <Users size={11} className="text-gray-400" />
                              <span className="text-[11px] text-gray-500 font-medium">{item.quota} kursi</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <MapPin size={11} className="text-gray-400" />
                              <span className="text-[11px] text-gray-500 font-medium">{item.group}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {daysLeft <= 30 && daysLeft > 0 && (
                              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${p.light} ${p.text}`}>
                                {daysLeft}h lagi
                              </span>
                            )}
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center bg-gradient-to-br ${p.from} ${p.to} group-hover:scale-110 transition-transform`}>
                              <ChevronRight size={14} className="text-white" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <Sheet open={isPopupOpen} onOpenChange={setIsPopupOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-8 pt-2 pb-10 sm:max-w-md mx-auto border-none bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar" showCloseButton={false}>
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8 mt-2" />
          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-[22px] font-bold text-[#111]">Detail Keberangkatan</h2>
                <p className="text-sm text-gray-400 mt-0.5">{selectedSchedule?.name}</p>
              </div>
              <span className="bg-[#8B1E3F]/10 text-[#8B1E3F] px-3 py-1 rounded-full text-xs font-bold">{selectedSchedule?.group}</span>
            </div>
            <div className="bg-[#EAB308] rounded-[24px] p-5 text-[#111] space-y-3 shadow-lg shadow-yellow-600/10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <CalendarCheck size={20} className="text-[#111]" />
                </div>
                <span className="text-[15px] font-bold">{selectedSchedule && formatDate(selectedSchedule.departure_date, "full")}</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Bus size={20} className="text-[#111]" />
                </div>
                <span className="text-[15px] font-bold">Luxury Coach — Maks {selectedSchedule?.quota} Peserta</span>
              </div>
            </div>
            <div className="bg-gray-50 rounded-[24px] p-5 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Harga Total</span>
                <span className="text-xl font-black text-[#111]">{formatRupiah(selectedSchedule?.price || 0)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500 font-medium">Minimal DP</span>
                <span className="font-bold text-emerald-600">{formatRupiah(selectedSchedule?.dp || 0)}</span>
              </div>
              <p className="text-[11px] text-gray-400 italic">* Pelunasan dapat dilakukan sebelum keberangkatan.</p>
            </div>
            <div className="px-1">
              <h3 className="text-[17px] font-bold text-[#111] mb-2">Deskripsi</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{selectedSchedule?.description || "Nikmati perjalanan nyaman dengan fasilitas terbaik kami."}</p>
            </div>
            <button onClick={() => setIsTermsOpen(true)} className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-[#8B1E3F]/10">
              Booking Sekarang
            </button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={isTermsOpen} onOpenChange={setIsTermsOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-6 pt-8 pb-8 sm:max-w-md mx-auto border-none bg-white h-[90dvh] flex flex-col outline-none no-scrollbar shadow-2xl" showCloseButton={false}>
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-[22px] font-bold text-[#111] leading-tight max-w-[200px]">Syarat & Ketentuan Layanan</h2>
            <button onClick={() => setIsTermsOpen(false)} className="bg-gray-100 text-[#555] font-bold text-[14px] px-5 py-2.5 rounded-full hover:bg-gray-200 transition-colors">Tutup</button>
          </div>
          <div className="flex-1 bg-[#F5F1EB] rounded-[24px] p-6 overflow-y-auto mb-6 custom-scrollbar">
            <div className="prose prose-sm prose-stone">
              <div dangerouslySetInnerHTML={{ __html: selectedSchedule?.terms_and_conditions || "Syarat dan ketentuan berlaku." }} />
            </div>
          </div>
          <div className="mt-auto space-y-6 shrink-0 relative bg-white pb-2 pt-2">
            <div className="absolute -top-16 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none" />
            <button
              disabled={!isAgreed}
              onClick={handleContinue}
              className={`relative z-10 w-full font-bold py-5 rounded-[24px] text-[16px] transition-all shadow-xl -mt-8 ${isAgreed ? "bg-[#EAB308] text-[#111] hover:bg-yellow-400 shadow-yellow-600/10 active:scale-[0.98]" : "bg-[#E9E4DB] text-[#A8A096] shadow-transparent"}`}
            >
              Setuju & Lanjut
            </button>
            <label className="flex items-start gap-4 cursor-pointer px-2 z-10 relative">
              <div className="relative flex items-center justify-center mt-0.5 shrink-0">
                <input type="checkbox" checked={isAgreed} onChange={(e) => setIsAgreed(e.target.checked)} className="peer appearance-none w-6 h-6 bg-[#E0Dcd3] border-none rounded-[6px] checked:bg-[#EAB308] transition-colors cursor-pointer" />
                <div className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity">
                  <svg width="12" height="10" viewBox="0 0 14 10" fill="none"><path d="M1 5L4.5 8.5L13 1" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
              </div>
              <span className="text-[14px] font-bold text-[#111] leading-snug pt-0.5">Saya telah membaca, memahami, dan setuju dengan semua syarat & ketentuan</span>
            </label>
          </div>
        </SheetContent>
      </Sheet>

    </div>
  );
};

export default JadwalBus;
