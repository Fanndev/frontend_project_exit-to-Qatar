import React, { useState, useEffect } from "react";
import {
  Menu,
  Search,
  MapPin,
  Compass,
  ChevronDown,
  Star,
  Loader2,
  AlertCircle
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import Navbar from "../../components/guest/Navbar";
import useDestinationStore from "../../stores/destinationStore";
import type { Destination } from "../../types/destination";

const Destinasi: React.FC = () => {
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const { destinations, getAllData, isLoading, isError } = useDestinationStore();

  useEffect(() => {
    getAllData();
  }, [getAllData]);

  const handleSelect = (dest: Destination) => {
    setSelectedDest(dest);
    setIsDetailOpen(true);
  };

  // Filter destinations based on search query
  const filteredDestinations = destinations.filter((dest) => {
    return dest.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
           dest.text.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] font-sans flex flex-col pb-32 lg:pb-24 selection:bg-[#8A1538] selection:text-white">
      <Navbar activeKey="destinasi" />

      {/* --- HEADER SECTION --- */}
      <section className="relative w-full pt-12 pb-16 lg:pt-40 lg:pb-32 bg-[#8A1538] rounded-b-[40px] lg:rounded-b-[60px] overflow-hidden shadow-xl shadow-[#8A1538]/10">
        <div className="absolute inset-0 z-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1626233486392-4f33fd2993cf?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538] to-transparent z-0"></div>
        
        {/* Mobile Header */}
        <header className="relative z-10 flex lg:hidden items-center justify-between px-6 mb-8">
          <button className="p-2 -ml-2 text-white">
            <Menu size={28} />
          </button>
          <img src="/images/logo_exit_by_misykat.png" alt="ExitByMisykat Logo" className="h-8 w-auto object-contain brightness-0 invert" />
          <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-gray-500 flex items-center justify-center text-white text-xs font-bold">
            EM
          </div>
        </header>

        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 flex flex-col lg:flex-row justify-between lg:items-end gap-8">
          <div className="text-center lg:text-left">
            <h2 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 drop-shadow-md">Eksplorasi Timur Tengah</h2>
            <h1 className="text-[32px] lg:text-[56px] font-black text-white leading-[1.1]">Destinasi Wisata <br className="hidden lg:block"/> <span className="text-[#D4AF37]">Qatar</span></h1>
          </div>
          
          {/* Search Action Box */}
          <div className="w-full lg:w-[450px]">
            <div className="bg-white/10 backdrop-blur-md rounded-[24px] border border-white/20 p-4 flex flex-col gap-4 shadow-[0_15px_30px_rgba(0,0,0,0.15)]">
              {/* Search Info */}
              <div className="bg-white rounded-[16px] p-4 flex items-center justify-between group">
                  <div className="flex items-center gap-4 w-full">
                    <div className="w-10 h-10 bg-[#FAFAFA] rounded-full flex justify-center items-center shrink-0">
                      <Search size={20} className="text-[#8A1538]" />
                    </div>
                    <input
                      type="text"
                      placeholder="Cari nama destinasi..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-transparent border-none outline-none text-sm text-[#111] placeholder-gray-400 font-medium"
                    />
                  </div>
              </div>

              {/* Filters */}
              <div className="flex items-center justify-between px-2">
                <div className="flex gap-2">
                  <button className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/30 bg-white/5 text-white text-[12px] font-bold hover:bg-white/20 transition-colors uppercase tracking-wider">
                    Filter <ChevronDown size={14} />
                  </button>
                </div>
                <span className="text-[12px] text-white/90 font-medium">{filteredDestinations.length} hasil</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- LIST SECTION --- */}
      <div className="max-w-[1280px] w-full mx-auto lg:px-8 px-6 -mt-6 lg:-mt-10 relative z-20">
        {isLoading ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="animate-spin text-[#8A1538] mb-4" size={40} />
            <p className="text-gray-500 font-medium">Memuat destinasi wisata...</p>
          </div>
        ) : isError ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm text-rose-600 min-h-[300px] flex flex-col items-center justify-center">
            <AlertCircle size={40} className="mb-4" />
            <p className="font-bold">Gagal memuat destinasi wisata.</p>
          </div>
        ) : filteredDestinations.length === 0 ? (
          <div className="bg-white rounded-[28px] p-12 text-center border border-gray-100 shadow-sm min-h-[300px] flex flex-col items-center justify-center">
            <Compass size={40} className="text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">Tidak ada destinasi wisata ditemukan.</p>
          </div>
        ) : (
          <div className="space-y-8 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-10">
            {filteredDestinations.map((dest) => (
              <div key={dest.id} className="relative group cursor-pointer" onClick={() => handleSelect(dest)}>
                {/* Immersive Image Card */}
                <div className="w-full aspect-[4/3] md:aspect-[21/9] lg:aspect-[16/10] rounded-[32px] overflow-hidden mb-4 relative shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] border border-gray-100 bg-white">
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors z-10"></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111]/90 via-[#111]/20 to-transparent z-10 pointer-events-none"></div>
                  <img
                    src={dest.image}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  
                  {/* Badges on Top */}
                  <div className="absolute top-6 left-6 z-20 flex gap-2">
                     <div className="bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-1.5">
                       <Star size={12} className="fill-[#D4AF37] text-[#D4AF37]" />
                       <span className="text-[#111] font-bold text-[12px]">5.0</span>
                     </div>
                  </div>
                  
                  {/* Content on Bottom */}
                  <div className="absolute bottom-6 left-6 right-6 z-20">
                    <div className="flex items-center gap-1.5 text-[#D4AF37] mb-2">
                      <MapPin size={14} />
                      <span className="text-[11px] font-extrabold uppercase tracking-widest">Doha, Qatar</span>
                    </div>
                    <div className="flex justify-between items-end">
                      <h3 className="text-[24px] lg:text-[28px] font-black text-white leading-tight drop-shadow-lg pr-4 line-clamp-1">{dest.name}</h3>
                      <button className="hidden sm:flex bg-[#D4AF37] text-white hover:bg-[#c49f30] font-bold px-6 py-2.5 rounded-full shadow-lg transform active:scale-95 transition-all text-[14px]">
                        Detail
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- DETAIL POPUP (BOTTOM SHEET) --- */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-6 lg:px-8 pt-2 pb-10 sm:max-w-xl mx-auto border-none bg-white h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-[0_-20px_50px_rgba(0,0,0,0.15)]" showCloseButton={false}>
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 mt-2" />

          <div className="space-y-8">
            <div className="flex justify-between items-start">
              <h2 className="text-[24px] font-black text-[#111] leading-tight max-w-[85%]">{selectedDest?.name}</h2>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="bg-[#FAFAFA] border border-gray-100 text-[#555] font-bold text-[13px] px-5 py-2.5 rounded-full hover:bg-gray-100 transition-colors shrink-0"
              >
                Tutup
              </button>
            </div>

            {/* Visual Header in Popup */}
            {selectedDest && (
              <div className="w-full h-[200px] rounded-[28px] overflow-hidden relative shadow-md">
                <img src={selectedDest.image} alt={selectedDest.name} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#111]/80 to-transparent">
                   <div className="flex gap-3">
                     <span className="bg-[#D4AF37] px-3 py-1 rounded-full text-white text-[12px] font-bold tracking-wide">Wisata Pilihan</span>
                     <span className="bg-white/20 backdrop-blur-md border border-white/20 px-3 py-1 rounded-full text-white text-[12px] font-bold tracking-wide flex items-center gap-1"><MapPin size={12}/> Doha, Qatar</span>
                   </div>
                </div>
              </div>
            )}

            {/* Explanation Section */}
            <div className="space-y-4">
              <h3 className="text-[#8A1538] font-black text-[16px] uppercase tracking-wider flex items-center gap-2">
                <Compass size={20} className="text-[#D4AF37]"/> TENTANG TEMPAT INI
              </h3>
              <p className="text-gray-600 text-[14px] font-medium leading-relaxed">
                {selectedDest?.text}
              </p>
            </div>

            {/* Google Map Representation */}
            {selectedDest?.gmaps_url && (
              <div className="space-y-4">
                <h3 className="text-[#8A1538] font-black text-[16px] uppercase tracking-wider flex items-center gap-2">
                  <MapPin size={20} className="text-[#D4AF37]"/> LOKASI PETA
                </h3>
                <div className="w-full aspect-video rounded-[24px] overflow-hidden bg-gray-100 shadow-[0_10px_20px_-10px_rgba(0,0,0,0.1)] border border-gray-100">
                  <iframe
                    src={selectedDest.gmaps_url}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={false}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={`Map of ${selectedDest.name}`}
                  ></iframe>
                </div>
              </div>
            )}
            
            <div className="pt-4">
              <button onClick={() => setIsDetailOpen(false)} className="w-full bg-[#8A1538] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-4 rounded-full text-[15px] shadow-xl shadow-[#8A1538]/15">
                Tutup Detail
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Destinasi;
