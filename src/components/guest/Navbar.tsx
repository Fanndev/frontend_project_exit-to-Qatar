import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Home as HomeIcon, 
  Calendar, 
  Compass, 
  MessageCircle, 
  Timer
} from "lucide-react";

interface NavbarProps {
  activeKey: "beranda" | "jadwal-bus" | "destinasi" | "calculator" | "kontak";
}

const Navbar: React.FC<NavbarProps> = ({ activeKey }) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* --- DESKTOP NAVIGATION --- */}
      <nav
        className={`hidden lg:flex fixed top-0 w-full z-50 transition-all duration-300 ease-in-out ${
          isScrolled ? "bg-white/95 backdrop-blur-md shadow-sm py-4" : "bg-transparent py-8"
        }`}
      >
        <div className="max-w-[1280px] w-full mx-auto px-8 flex justify-between items-center">
          <div className="w-[30%] flex items-center">
            <Link to="/">
              <img 
                src="/images/logo_exit_by_misykat.png" 
                alt="ExitByMisykat Logo" 
                className={`h-10 lg:h-12 w-auto object-contain transition-all duration-300 ${isScrolled ? "" : "brightness-0 invert"}`}
              />
            </Link>
          </div>

          <div className="flex-1 flex justify-center items-center space-x-10">
            <Link 
              to="/" 
              className={`text-[15px] transition-all hover:!no-underline ${
                activeKey === "beranda" 
                  ? (isScrolled ? "text-[#8A1538] font-bold" : "text-white font-bold drop-shadow-md")
                  : (isScrolled ? "text-gray-600 hover:text-[#8A1538] font-medium" : "text-white/90 hover:text-white hover:drop-shadow-md font-medium")
              }`}
            >
              Beranda
            </Link>
            <Link 
              to="/jadwal-bus" 
              className={`text-[15px] transition-all hover:!no-underline ${
                activeKey === "jadwal-bus"
                  ? (isScrolled ? "text-[#8A1538] font-bold" : "text-white font-bold drop-shadow-md")
                  : (isScrolled ? "text-gray-600 hover:text-[#8A1538] font-medium" : "text-white/90 hover:text-white hover:drop-shadow-md font-medium")
              }`}
            >
              Jadwal Bus
            </Link>
            <Link 
              to="/destinasi" 
              className={`text-[15px] transition-all hover:!no-underline ${
                activeKey === "destinasi"
                  ? (isScrolled ? "text-[#8A1538] font-bold" : "text-white font-bold drop-shadow-md")
                  : (isScrolled ? "text-gray-600 hover:text-[#8A1538] font-medium" : "text-white/90 hover:text-white hover:drop-shadow-md font-medium")
              }`}
            >
              Destinasi
            </Link>
            <Link 
              to="/calculator" 
              className={`text-[15px] transition-all hover:!no-underline ${
                activeKey === "calculator"
                  ? (isScrolled ? "text-[#8A1538] font-bold" : "text-white font-bold drop-shadow-md")
                  : (isScrolled ? "text-gray-600 hover:text-[#8A1538] font-medium" : "text-white/90 hover:text-white hover:drop-shadow-md font-medium")
              }`}
            >
              Kalkulator
            </Link>
            <Link 
              to="/kontak" 
              className={`text-[15px] transition-all hover:!no-underline ${
                activeKey === "kontak"
                  ? (isScrolled ? "text-[#8A1538] font-bold" : "text-white font-bold drop-shadow-md")
                  : (isScrolled ? "text-gray-600 hover:text-[#8A1538] font-medium" : "text-white/90 hover:text-white hover:drop-shadow-md font-medium")
              }`}
            >
              Kontak
            </Link>
          </div>
          
          <div className="w-[30%] flex justify-end">
            <Link 
              to="/jadwal-bus"
              className={`px-7 py-3 rounded-full font-bold transition-all duration-300 hover:scale-[1.03] shadow-lg ${
                isScrolled
                  ? "bg-[#D4AF37] text-white hover:bg-[#c49f30]"
                  : "bg-white text-[#8A1538] hover:bg-white/90"
              }`}
            >
              Booking Sekarang
            </Link>
          </div>
        </div>
      </nav>

      {/* --- MOBILE BOTTOM NAVIGATION --- */}
      <nav className="fixed lg:hidden bottom-0 w-full bg-white text-[#9CA3AF] z-50 border-t border-gray-100 flex justify-around items-center pt-3 pb-8 px-2 max-w-md mx-auto left-0 right-0 rounded-t-[24px] shadow-[0_-8px_20px_rgba(0,0,0,0.05)]">
        {/* Beranda */}
        <Link to="/" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <HomeIcon size={22} className={activeKey === "beranda" ? "text-[#8A1538]" : "text-[#9CA3AF]"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "beranda" ? "text-[#8A1538] font-bold" : "font-medium"}`}>Beranda</span>
        </Link>
        {/* Jadwal Bus */}
        <Link to="/jadwal-bus" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <Calendar size={22} className={activeKey === "jadwal-bus" ? "text-[#8A1538]" : "text-[#9CA3AF]"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "jadwal-bus" ? "text-[#8A1538] font-bold" : "font-medium"}`}>Jadwal Bus</span>
        </Link>
        {/* Destinasi */}
        <Link to="/destinasi" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <Compass size={22} className={activeKey === "destinasi" ? "text-[#8A1538]" : "text-[#9CA3AF]"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "destinasi" ? "text-[#8A1538] font-bold" : "font-medium"}`}>Destinasi</span>
        </Link>
        {/* Kalkulator */}
        <Link to="/calculator" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <Timer size={22} className={activeKey === "calculator" ? "text-[#8A1538]" : "text-[#9CA3AF]"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "calculator" ? "text-[#8A1538] font-bold" : "font-medium"}`}>Kalkulator</span>
        </Link>
        {/* Kontak */}
        <Link to="/kontak" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <MessageCircle size={22} className={activeKey === "kontak" ? "text-[#8A1538]" : "text-[#9CA3AF]"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "kontak" ? "text-[#8A1538] font-bold" : "font-medium"}`}>Kontak</span>
        </Link>
        {/* Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] bg-[#111]/10 rounded-full"></div>
      </nav>
    </>
  );
};

export default Navbar;
