import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Menu,
  Search,
  MapPin,
  Home as HomeIcon,
  Calendar,
  Compass,
  MessageCircle,
  Pencil,
  ChevronDown,
  Star
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";

interface Destination {
  id: number;
  name: string;
  rating: number;
  distance: string;
  image: string;
  description: string;
  mapUrl: string;
}

const mockDestinations: Destination[] = [
  {
    id: 1,
    name: "Kaltaram Cultural Village",
    rating: 5.0,
    distance: "1.2 miles",
    image: "https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=800&auto=format&fit=crop",
    description: "Nikmati pengalaman budaya yang kaya di Kaltaram Cultural Village. Tempat ini menawarkan arsitektur menakjubkan, pameran seni, dan pertunjukan tradisional yang memukau. Kunjungi amfiteater bergaya klasik, galeri seni, serta restoran kelas dunia yang menghidangkan masakan lokal dan internasional.",
    mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d14426.697072465223!2d51.5282548!3d25.3582421!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3e45c43d3b73379b%3A0xe5a3c9b78e34db17!2sKatara%20Cultural%20Village!5e0!3m2!1sen!2sid!4v1700000000000!5m2!1sen!2sid"
  },
  {
    id: 2,
    name: "Doha Corniche",
    rating: 4.8,
    distance: "2.5 miles",
    image: "https://images.unsplash.com/photo-1554522811-0968a313b1cd?q=80&w=800&auto=format&fit=crop",
    description: "Kawasan pejalan kaki tepi laut yang ikonik di Doha, menawarkan pemandangan teluk yang spektakuler dan cakrawala kota yang modern. Sangat cocok untuk berjalan santai di sore hari bersantai bersama keluarga, dengan berbagai monumen serta kapal Dhow tradisional yang meramaikan tepi teluk.",
    mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d28859.98048259068!2d51.512683!3d25.304033!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3e45c53443a57e3f%3A0x6bbaaa3b0221379c!2sDoha%20Corniche!5e0!3m2!1sen!2sid!4v1700000000000!5m2!1sen!2sid"
  }
];

const Destinasi: React.FC = () => {
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSelect = (dest: Destination) => {
    setSelectedDest(dest);
    setIsDetailOpen(true);
  };

  return (
    <div className="min-h-[100dvh] bg-[#8B1E3F] text-white font-sans flex flex-col">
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
            <Link to="/jadwal-bus" className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}>Jadwal Bus</Link>
            <Link to="/destinasi" className={`text-[15px] font-bold transition-all hover:!no-underline ${isScrolled ? "text-[#8B1E3F]" : "text-white drop-shadow-md"}`}>Destinasi</Link>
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

      {/* --- MOBILE HEADER --- */}
      <header className="flex lg:hidden items-center justify-between px-6 py-6 pt-12 shrink-0">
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

      {/* --- TOP SECTION --- */}
      <div className="px-6 mb-8 shrink-0 max-w-[1280px] mx-auto w-full lg:px-8 lg:pt-32">
        <h2 className="text-3xl font-normal leading-tight mb-6 text-white text-center lg:text-left">
          Destinasi Wisata <span className="font-extrabold text-white">Qatar</span>
        </h2>

        {/* Search Input Card */}
        <div className="bg-white rounded-[20px] p-4 flex items-center gap-4 mb-4 shadow-sm w-full lg:max-w-xl">
          <Search size={24} className="text-[#111] ml-2" />
          <div className="flex-1">
            <h3 className="text-[#111] font-bold text-[18px] leading-tight">Qatar</h3>
            <p className="text-gray-500 text-[13px]">Sep 12 - 15 • 1 room • 2 guests</p>
          </div>
          <Pencil size={20} className="text-[#111] mr-2 hover:bg-gray-100 cursor-pointer p-1 rounded-md transition-colors" />
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between lg:max-w-xl">
          <div className="flex gap-2">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-[13px] font-medium hover:bg-white/10 transition-colors">
              Filter <ChevronDown size={14} />
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-[13px] font-medium hover:bg-white/10 transition-colors">
              Sort <ChevronDown size={14} />
            </button>
          </div>
          <span className="text-[12px] text-white/80">99 results</span>
        </div>
      </div>

      {/* --- LIST SECTION (Rounded Background) --- */}
      <div className="flex-1 bg-[#A5274D] lg:bg-transparent rounded-t-[32px] pt-8 px-6 pb-36 lg:pb-24">
        <div className="max-w-[1280px] mx-auto w-full lg:px-2">
          <div className="space-y-10 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-10">
            {mockDestinations.map((dest) => (
            <div key={dest.id} className="relative group cursor-pointer" onClick={() => handleSelect(dest)}>
              {/* Image Container */}
              <div className="w-full aspect-[16/9] md:aspect-[21/9] rounded-[24px] overflow-hidden mb-4 relative shadow-lg">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {/* Image Pagination Dots Overlay */}
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-white/40"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-white/40"></div>
                  <div className="w-1.5 h-1.5 rounded-full bg-white/40"></div>
                </div>
              </div>

              {/* Meta info */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-[18px] font-semibold text-white mb-1.5 tracking-tight">{dest.name}</h3>
                  <div className="flex items-center gap-4 text-white/90 text-[14px]">
                    <div className="flex items-center gap-1">
                      <Star size={14} className="fill-white" />
                      <span className="font-medium">{dest.rating.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin size={14} />
                      <span className="font-medium">{dest.distance}</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelect(dest);
                  }}
                  className="bg-white text-[#8B1E3F] hover:bg-gray-100 font-bold px-6 py-2.5 rounded-[12px] shadow-sm transform active:scale-95 transition-all"
                >
                  Pilih
                </button>
              </div>
            </div>
          ))}
          </div>
        </div>
      </div>

      {/* --- DETAIL POPUP (BOTTOM SHEET) --- */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent side="bottom" className="rounded-t-[40px] px-6 pt-2 pb-8 sm:max-w-md mx-auto border-none bg-white h-auto max-h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-2xl" showCloseButton={false}>
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 mt-2" />

          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <h2 className="text-[22px] font-bold text-[#111] leading-tight max-w-[80%]">{selectedDest?.name}</h2>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="bg-gray-100 text-[#555] font-bold text-[13px] px-4 py-2 rounded-full hover:bg-gray-200 transition-colors"
              >
                Tutup
              </button>
            </div>

            {/* Google Map Representation */}
            <div className="w-full aspect-video rounded-[24px] overflow-hidden bg-gray-100 shadow-inner">
              {selectedDest && (
                <iframe
                  src={selectedDest.mapUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title={`Map of ${selectedDest.name}`}
                ></iframe>
              )}
            </div>

            {/* Explanation Section */}
            <div className="space-y-3">
              <h3 className="text-[#8B1E3F] font-bold text-[18px]">Tentang Tempat Ini</h3>
              <p className="text-[#333] text-[15px] leading-relaxed">
                {selectedDest?.description}
              </p>
            </div>

            {/* Footer Button (Just for show, optional) */}
            <button className="w-full bg-[#EAB308] hover:bg-yellow-400 active:scale-[0.98] transition-all text-[#111] font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-yellow-600/10 mt-6">
              Kembali
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* --- MOBILE BOTTOM NAVIGATION --- */}
      <nav className="fixed lg:hidden bottom-0 w-full bg-white text-[#9CA3AF] z-50 border-t border-gray-100 flex justify-around items-center pt-3 pb-8 px-2 max-w-md mx-auto left-0 right-0 rounded-t-[24px] shadow-[0_-8px_20px_rgba(0,0,0,0.05)]">
        <Link to="/" className="flex flex-col items-center justify-center w-[72px] gap-1">
          <HomeIcon size={24} className="text-[#9CA3AF]" strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none text-[#9CA3AF]">Beranda</span>
        </Link>
        <Link to="/jadwal-bus" className="flex flex-col items-center justify-center w-[72px] gap-1">
          <Calendar size={24} className="text-[#9CA3AF]" strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none text-[#9CA3AF]">Jadwal Bus</span>
        </Link>
        <Link to="/destinasi" className="flex flex-col items-center justify-center w-[72px] gap-1 text-[#8B1E3F]">
          <Compass size={24} strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none">Destinasi</span>
        </Link>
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

export default Destinasi;
