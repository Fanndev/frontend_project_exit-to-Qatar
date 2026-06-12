import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, MapPin, ChevronRight,
  Calendar, Loader2, AlertCircle, Bus, CalendarCheck, Menu
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import { usePaket } from "../../hooks/usePaket";
import { useBookingStore } from "../../stores/bookingStore";
import type { Paket } from "../../types/paket";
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




const PROFILE_IMAGE = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100&h=100";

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

  const { groupedPakets } = useMemo(() => {
    const upcoming = pakets
      .filter((p) => isUpcoming(p.departure_date))
      .filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.group.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .sort((a, b) => new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime());

    const grouped: Record<string, { paket: Paket; globalIdx: number }[]> = {};
    upcoming.forEach((paket, globalIdx) => {
      const key = formatDate(paket.departure_date, "monthYear");
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push({ paket, globalIdx });
    });

    return { upcomingPakets: upcoming, groupedPakets: grouped };
  }, [pakets, searchQuery]);

  return (
    <div className="min-h-[100dvh] bg-[#8B1E3F] text-white font-sans pb-32 lg:pb-10">
      <Navigation />

      {/* ── MOBILE HEADER ── */}
      <header className="flex lg:hidden items-center justify-between px-6 py-8 pt-14">
        <button className="p-2 -ml-2 text-white/90"><Menu size={32} /></button>
        <h1 className="text-2xl font-bold tracking-tight text-white">ExitByMisykat</h1>
        <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-white/10 shadow-lg">
          <img src={PROFILE_IMAGE} alt="Profile" className="w-full h-full object-cover" />
        </div>
      </header>


      {/* ── SEARCH BAR ── */}
      <div className="px-6 mb-8 max-w-[1280px] w-full mx-auto lg:px-8 lg:pt-32">
        <div className="relative group w-full lg:max-w-3xl mx-auto">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search size={24} className="text-white/60 group-focus-within:text-white transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#A32E52]/40 backdrop-blur-sm border border-white/10 rounded-[18px] py-4.5 pl-14 pr-4 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/10 transition-all text-lg"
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
            <div className="flex items-center gap-3 mb-4 mt-2">
              <h2 className="text-3xl font-bold tracking-tight text-white">{month}</h2>
            </div>

            <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-8">
              {entries.map(({ paket: item }) => {
                const currentSlots = item.current_count || 0;
                const totalSlots = item.quota || 50;
                const percentage = (currentSlots / totalSlots) * 100;

                let statusColor = "bg-[#10B981]"; // Green
                if (percentage >= 90) statusColor = "bg-[#EF4444]"; // Red
                else if (percentage >= 60) statusColor = "bg-[#F59E0B]"; // Orange

                return (
                  <div key={item.id} onClick={() => handleCardClick(item)} className="group cursor-pointer select-none">
                    <div className="bg-gradient-to-br from-black/30 via-black/20 to-black/10 backdrop-blur-md rounded-[28px] overflow-hidden transition-all duration-300 hover:from-black/40 hover:to-black/20 active:scale-[0.98] shadow-2xl border border-white/5">
                      <div className="px-6 pt-6 pb-4">
                        {/* Location and Link */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2 text-white/60">
                            <MapPin size={18} />
                            <span className="text-sm font-medium">{item.group}, Makkah.</span>
                          </div>
                          <button className="flex items-center gap-1 text-[11px] font-bold text-white/60 hover:text-white transition-colors">
                            Lihat List Penumpang <ChevronRight size={14} />
                          </button>
                        </div>

                        {/* Date, Time and Slots */}
                        <div className="flex items-end justify-between">
                          <div className="space-y-1">
                            <h3 className="text-[20px] font-bold text-white leading-tight">
                              {formatDate(item.departure_date, "full")}
                            </h3>
                            <p className="text-[13px] text-white/50 font-medium">
                              Pukul 16.00 (Waktu Lokal Saudi)
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-[28px] font-bold text-white leading-none">
                              {currentSlots}/{totalSlots}
                            </div>
                            <div className="text-[10px] text-white/40 font-bold uppercase tracking-wider mt-1">
                              Slot Penumpang
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Status Bar */}
                      <div className={`${statusColor} py-2.5 px-6 mt-2`}>
                        <p className="text-[11px] font-bold text-white/90 text-right">
                          Akan Berangkat Pada {formatDate(item.departure_date, "full").replace(/^[^\s,]+,\s*/, "")}
                        </p>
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
                <h2 className="text-[20px] font-bold text-[#111]">Detail Keberangkatan</h2>
              </div>
            </div>

            {/* Yellow Info Box */}
            <div className="bg-[#EAB308] rounded-[24px] p-6 text-[#111] space-y-4 shadow-lg shadow-yellow-600/10">
              <div className="flex items-center gap-4">
                <CalendarCheck size={24} className="text-[#111]" />
                <span className="text-[16px] font-bold">
                  {selectedSchedule && formatDate(selectedSchedule.departure_date, "full")} • 16:00
                </span>
              </div>
              <div className="flex items-center gap-4">
                <Bus size={24} className="text-[#111]" />
                <span className="text-[16px] font-bold">Luxury Coach - Seat 2-2</span>
              </div>
            </div>

            {/* Daftar Penumpang Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[18px] font-bold text-[#111]">Daftar Penumpang</h3>
                <span className="text-sm font-medium text-gray-400">
                  Terisi {selectedSchedule?.current_count}/{selectedSchedule?.quota}
                </span>
              </div>

              {/* Scrollable List Container */}
              <div className="max-h-[35vh] overflow-y-auto pr-1 custom-scrollbar-thin">
                <div className="space-y-6">
                  {(() => {
                    const buses = selectedSchedule?.buses || [];
                    if (buses.length === 0 || buses.every(b => b.jamaah.length === 0)) {
                      return <p className="text-sm text-gray-400 italic text-center py-10">Belum ada penumpang terdaftar.</p>;
                    }

                    return buses.map((bus) => (
                      <div key={bus.id} className="space-y-1">
                        <div className="flex items-center gap-2 mb-2 px-1 py-2 sticky top-0 bg-white z-10">
                          <div className="w-8 h-8 rounded-lg bg-[#8B1E3F]/10 text-[#8B1E3F] flex items-center justify-center">
                            <Bus size={16} />
                          </div>
                          <h4 className="text-[16px] font-black text-[#8B1E3F]">Bus {bus.bus_number}</h4>
                          <span className="text-[12px] font-bold text-gray-400 ml-auto">{bus.current_count}/{bus.capacity}</span>
                        </div>

                        <div className="space-y-0 px-1">
                          {bus.jamaah.length === 0 ? (
                            <p className="text-xs text-gray-400 italic py-2 pl-10">Belum ada penumpang di bus ini.</p>
                          ) : (
                            bus.jamaah.map((person, idx) => {
                              const gender = person.gender ? (person.gender.toLowerCase().startsWith('f') || person.gender === 'P' ? 'P' : 'L') : '—';
                              const status = person.payment_status === 'fully_paid' ? 'Full Payment' : person.payment_status === 'dp_paid' ? 'DP' : '—';

                              return (
                                <div key={idx} className="flex items-start gap-4 py-4 border-b border-gray-50 last:border-0">
                                  <div className="text-[12px] font-bold text-gray-300 w-5 pt-0.5">{String(idx + 1).padStart(2, '0')}</div>
                                  <div className="flex-1 space-y-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className="font-bold text-[#111] text-[15px] leading-tight">{person.full_name}</p>
                                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase ${gender === 'P' ? 'bg-pink-50 text-pink-500' : 'bg-blue-50 text-blue-500'}`}>
                                        {gender}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[12px] font-medium text-gray-400">
                                      <span>{person.domicile || '—'}</span>
                                      <span className="text-gray-200">•</span>
                                      <span className={`font-bold ${status === 'Full Payment' ? 'text-emerald-500' : 'text-[#8B1E3F]'}`}>
                                        {status}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <div className="bg-gray-50 text-gray-400 text-[11px] font-bold px-2.5 py-1.5 rounded-xl border border-gray-100">
                                      Kursi {person.seat_number ? String(person.seat_number).padStart(2, '0') : '--'}
                                    </div>
                                  </div>
                                </div>
                              );
                            })

                          )}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>

            </div>

            <button onClick={() => setIsTermsOpen(true)} className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-[#8B1E3F]/10">
              Pilih Jadwal Ini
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
