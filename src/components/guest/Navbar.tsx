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
  activeKey: "beranda" | "jadwal-bus" | "info terkini" | "calculator" | "kontak";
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
      {/* --- HEADER NAVIGATION (SHARED) --- */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${
          isScrolled 
            ? "bg-white/90 backdrop-blur-md shadow-md py-3 lg:py-4" 
            : "bg-transparent py-4 lg:py-6"
        }`}
      >
        <div className="max-w-[1280px] w-full mx-auto px-5 lg:px-8 flex justify-between items-center">
          {/* Logo */}
          <div className="lg:w-[30%] flex items-center shrink-0 overflow-visible">
            <Link to="/" className="shrink-0 flex items-center overflow-visible">
              <img
                src="/images/logo_exit_by_misykat.png"
                alt="ExitByMisykat Logo"
                className={`h-8 lg:h-10 w-auto max-w-none object-contain transition-all duration-300 shrink-0 ${isScrolled ? "" : "brightness-0 invert"}`}
              />
            </Link>
          </div>

          {/* Desktop Menu (Hidden on Mobile) */}
          <div className="hidden lg:flex flex-1 justify-center items-center space-x-10">
            <Link
              to="/"
              className={`text-[15px] transition-all hover:!no-underline ${isScrolled
                ? (activeKey === "beranda" ? "text-[#8A1538] font-bold" : "text-gray-700 hover:text-[#8A1538] font-medium")
                : (activeKey === "beranda" ? "text-white font-bold" : "text-white/80 hover:text-white font-medium")
                }`}
            >
              Beranda
            </Link>
            <Link
              to="/jadwal-bus"
              className={`text-[15px] transition-all hover:!no-underline ${isScrolled
                ? (activeKey === "jadwal-bus" ? "text-[#8A1538] font-bold" : "text-gray-700 hover:text-[#8A1538] font-medium")
                : (activeKey === "jadwal-bus" ? "text-white font-bold" : "text-white/80 hover:text-white font-medium")
                }`}
            >
              Layanan
            </Link>
            <Link
              to="/infoterkini"
              className={`text-[15px] transition-all hover:!no-underline ${isScrolled
                ? (activeKey === "info terkini" ? "text-[#8A1538] font-bold" : "text-gray-700 hover:text-[#8A1538] font-medium")
                : (activeKey === "info terkini" ? "text-white font-bold" : "text-white/80 hover:text-white font-medium")
                }`}
            >
              Info terkini
            </Link>
            <Link
              to="/calculator"
              className={`text-[15px] transition-all hover:!no-underline ${isScrolled
                ? (activeKey === "calculator" ? "text-[#8A1538] font-bold" : "text-gray-700 hover:text-[#8A1538] font-medium")
                : (activeKey === "calculator" ? "text-white font-bold" : "text-white/80 hover:text-white font-medium")
                }`}
            >
              Lacak Pendaftaran
            </Link>
            <Link
              to="/kontak"
              className={`text-[15px] transition-all hover:!no-underline ${isScrolled
                ? (activeKey === "kontak" ? "text-[#8A1538] font-bold" : "text-gray-700 hover:text-[#8A1538] font-medium")
                : (activeKey === "kontak" ? "text-white font-bold" : "text-white/80 hover:text-white font-medium")
                }`}
            >
              Kontak
            </Link>
          </div>

          {/* Booking Button (Responsive text and size) */}
          <div className="lg:w-[30%] flex justify-end">
            <Link
              to="/jadwal-bus"
              className={`px-4 py-1.5 lg:px-7 lg:py-3 rounded-full font-bold transition-all duration-300 hover:scale-[1.03] shadow-md lg:shadow-lg text-xs lg:text-[15px] ${isScrolled
                ? "bg-[#8A1538] text-white hover:bg-[#72102c]"
                : "bg-white text-[#8A1538] hover:bg-white/90"
                }`}
            >
              <span className="lg:hidden">Booking</span>
              <span className="hidden lg:inline">Booking Sekarang</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* --- MOBILE BOTTOM NAVIGATION --- */}
      <nav className="fixed lg:hidden bottom-0 w-full bg-[#8A1538] text-white/60 z-50 border-t border-[#8A1538]/20 flex justify-around items-center pt-3 pb-8 px-2 max-w-md mx-auto left-0 right-0 rounded-t-[24px] shadow-[0_-8px_20px_rgba(0,0,0,0.15)]">
        {/* Beranda */}
        <Link to="/" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <HomeIcon size={22} className={activeKey === "beranda" ? "text-white" : "text-white/60"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "beranda" ? "text-white font-bold" : "font-medium"}`}>Beranda</span>
        </Link>
        {/* Jadwal Bus */}
        <Link to="/jadwal-bus" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <Calendar size={22} className={activeKey === "jadwal-bus" ? "text-white" : "text-white/60"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "jadwal-bus" ? "text-white font-bold" : "font-medium"}`}>Layanan</span>
        </Link>
        {/* Destinasi */}
        <Link to="/infoterkini" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <Compass size={22} className={activeKey === "info terkini" ? "text-white" : "text-white/60"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "info terkini" ? "text-white font-bold" : "font-medium"}`}>Info Terkini</span>
        </Link>
        {/* Kalkulator */}
        <Link to="/calculator" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <Timer size={22} className={activeKey === "calculator" ? "text-white" : "text-white/60"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "calculator" ? "text-white font-bold" : "font-medium"}`}>Lacak Visa</span>
        </Link>
        {/* Kontak */}
        <Link to="/kontak" className="flex flex-col items-center justify-center w-[64px] gap-1">
          <MessageCircle size={22} className={activeKey === "kontak" ? "text-white" : "text-white/60"} strokeWidth={1.5} />
          <span className={`text-[10px] leading-none ${activeKey === "kontak" ? "text-white font-bold" : "font-medium"}`}>Kontak</span>
        </Link>
        {/* Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] bg-white/20 rounded-full"></div>
      </nav>
    </>
  );
};

export default Navbar;
