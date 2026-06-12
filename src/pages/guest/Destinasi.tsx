import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  MapPin,
  Compass,
  Loader2,
  AlertCircle,
  ExternalLink,
  X,
  ArrowBigRight
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import useDestinationStore from "../../stores/destinationStore";
import type { Destination } from "../../types/destination";
import Navigation from "../../components/guest/Navigation";

const Destinasi: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

  const { destinations, isLoading, isError, getAllData } = useDestinationStore();

  useEffect(() => {
    getAllData();
  }, []);

  const handleCardClick = (destination: Destination) => {
    setSelectedDestination(destination);
    setIsDetailOpen(true);
  };

  const handleImgError = (id: number) => {
    setImgErrors((prev) => ({ ...prev, [id]: true }));
  };

  const filtered = useMemo(() => {
    return destinations.filter((d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [destinations, searchQuery]);

  return (
    <div className="min-h-[100dvh] bg-[#FDFDFD] font-sans pb-32 lg:pb-10">
      <Navigation />

      {/* ── HEADER HERO ── */}
      <div className="bg-[#8B1E3F] px-6 pt-24 pb-12 lg:pt-40 lg:pb-24 rounded-b-[40px] lg:rounded-b-[0px] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 blur-3xl" />
        <div className="max-w-[1280px] mx-auto w-full lg:px-8 relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center text-white">
              <Compass size={18} />
            </div>
            <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.2em]">Eksplorasi</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-2">Destinasi</h1>
          <p className="text-white/60 text-sm max-w-md">Jelajahi tempat-tempat bersejarah dan menarik dalam perjalanan Anda.</p>
        </div>
      </div>

      {/* ── SEARCH BAR ── */}
      <div className="px-6 -mt-8 mb-12 max-w-[1280px] w-full mx-auto lg:px-8 lg:mt-12 relative z-20">
        <div className="relative group w-full lg:max-w-xl">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search size={20} className="text-gray-400 group-focus-within:text-[#8B1E3F] transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Cari destinasi menarik..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border-none shadow-xl shadow-gray-200/50 rounded-2xl py-5 pl-14 pr-6 text-gray-900 placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-[#8B1E3F]/10 transition-all text-base font-bold"
          />
        </div>
      </div>

      {/* ── CONTENT AREA ── */}
      <div className="px-6 max-w-[1280px] w-full mx-auto lg:px-8">
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="animate-spin text-[#8B1E3F] mb-4" size={44} />
            <p className="text-gray-400 font-medium">Memuat destinasi...</p>
          </div>
        )}

        {isError && !isLoading && (
          <div className="bg-rose-50 border border-rose-100 rounded-[32px] p-8 flex flex-col items-center text-center gap-4 max-w-md mx-auto">
            <AlertCircle className="text-rose-500" size={48} />
            <div>
              <h3 className="font-black text-gray-900 text-lg">Gagal Memuat Data</h3>
              <p className="text-gray-500 text-sm mt-1">Terjadi kesalahan saat mengambil data destinasi. Silakan coba lagi nanti.</p>
            </div>
          </div>
        )}

        {!isLoading && !isError && filtered.length === 0 && (
          <div className="text-center py-24">
            <Compass size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-400 text-lg font-bold italic">
              {searchQuery ? "Destinasi tidak ditemukan." : "Belum ada destinasi tersedia."}
            </p>
          </div>
        )}

        {/* ── DESTINATION GRID ── */}
        {!isLoading && !isError && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((dest) => (
              <div
                key={dest.id}
                onClick={() => handleCardClick(dest)}
                className="group cursor-pointer bg-white rounded-[32px] overflow-hidden border border-gray-50 shadow-xl shadow-gray-200/40 transition-all duration-500 hover:-translate-y-2 active:scale-[0.98]"
              >
                {/* Image */}
                <div className="relative w-full h-64 overflow-hidden bg-gray-100">
                  {!imgErrors[dest.id] ? (
                    <img
                      src={dest.image}
                      alt={dest.name}
                      onError={() => handleImgError(dest.id)}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-300">
                      <Compass size={40} />
                      <span className="text-[10px] font-black uppercase tracking-widest mt-2">No Image</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  {dest.is_active && (
                    <div className="absolute top-4 right-4 bg-emerald-500 text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-lg">
                      Populer
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-7">
                  <h3 className="text-xl font-black text-gray-900 mb-2 leading-tight group-hover:text-[#8B1E3F] transition-colors">
                    {dest.name}
                  </h3>
                  <p className="text-gray-400 text-[13px] font-medium leading-relaxed line-clamp-2">
                    {dest.text}
                  </p>

                  <div className="mt-6 flex items-center justify-between border-t border-gray-50 pt-5">
                    <div className="flex items-center gap-2 text-emerald-600 font-bold text-[11px] uppercase tracking-widest">
                      <MapPin size={12} />
                      <span>Qatar</span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-[#8B1E3F] group-hover:text-white transition-all">
                      <ArrowBigRight size={14} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── DETAIL BOTTOM SHEET ── */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-[40px] px-0 pt-2 pb-10 sm:max-w-lg mx-auto border-none bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-2xl"
          showCloseButton={false}
        >
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 mt-2" />

          {selectedDestination && (
            <>
              {/* Hero Image */}
              <div className="w-full h-72 bg-gray-100 overflow-hidden relative">
                {!imgErrors[selectedDestination.id] ? (
                  <img
                    src={selectedDestination.image}
                    alt={selectedDestination.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <Compass size={48} />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                <button
                  onClick={() => setIsDetailOpen(false)}
                  className="absolute top-6 right-6 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition-colors shadow-lg"
                >
                  <X size={20} />
                </button>

                <div className="absolute bottom-8 left-8 right-8">
                  <h2 className="text-3xl font-black text-white leading-tight drop-shadow-md">
                    {selectedDestination.name}
                  </h2>
                </div>
              </div>

              {/* Content */}
              <div className="px-8 pt-8 space-y-8">
                {/* Description */}
                <div className="space-y-3">
                  <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em]">
                    Tentang Destinasi
                  </h3>
                  <p className="text-gray-600 text-sm lg:text-base leading-[1.8] font-medium">
                    {selectedDestination.text}
                  </p>
                </div>

                {/* Google Maps */}
                {selectedDestination.gmaps_url && (
                  <a
                    href={selectedDestination.gmaps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-4 bg-blue-50 border border-blue-100 rounded-[28px] p-5 group hover:bg-blue-100 transition-all no-underline"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20">
                      <MapPin size={22} className="text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-blue-900 font-black text-sm">Lihat Lokasi Presisi</p>
                      <p className="text-blue-600/70 text-[11px] font-bold truncate tracking-wide">Buka di Google Maps</p>
                    </div>
                    <ExternalLink size={18} className="text-blue-400 shrink-0" />
                  </a>
                )}

                <button
                  onClick={() => setIsDetailOpen(false)}
                  className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-black py-5 rounded-[24px] text-sm uppercase tracking-widest shadow-xl shadow-rose-900/10"
                >
                  Selesai Membaca
                </button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

    </div>
  );
};

export default Destinasi;
