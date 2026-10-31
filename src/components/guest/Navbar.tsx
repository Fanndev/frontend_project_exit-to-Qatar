import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Home as HomeIcon,
  Calendar,
  Compass,
  MessageCircle,
  Timer
} from "lucide-react";
import { prefetchRoute } from "../../app/pages";

interface NavbarProps {
  activeKey?: "beranda" | "jadwal-bus" | "info terkini" | "calculator" | "kontak";
  forceSolid?: boolean;
}

const Navbar: React.FC<NavbarProps> = ({ activeKey = "beranda", forceSolid = false }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const effectiveScrolled = forceSolid || isScrolled;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* --- HEADER NAVIGATION (SHARED) --- */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${
          effectiveScrolled 
            ? "bg-white/90 backdrop-blur-md shadow-md py-3 lg:py-4" 
            : "bg-transparent py-4 lg:py-6"
        }`}
      >
        <div className="max-w-[1280px] w-full mx-auto px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Logo */}
          <div className="shrink-0 flex items-center overflow-visible">
            <Link
              to="/"
              onMouseEnter={() => prefetchRoute("/")}
              onTouchStart={() => prefetchRoute("/")}
              className="shrink-0 flex items-center overflow-visible"
            >
              <img
                src={
                  effectiveScrolled
                    ? "/images/Logo_Website-ExitByMisykat-Dark.png"
                    : "/images/Logo_Website-ExitByMisykat-Light.png"
                }
                alt="ExitByMisykat Logo"
                className="h-8 lg:h-10 w-auto max-w-none object-contain transition-all duration-300 shrink-0"
              />
            </Link>
          </div>

          {/* Desktop Menu (Hidden on Mobile) */}
          <div className="hidden lg:flex items-center justify-center gap-6 xl:gap-9 flex-1">
            <Link
              to="/"
              onMouseEnter={() => prefetchRoute("/")}
              onTouchStart={() => prefetchRoute("/")}
              className={`group relative text-[15px] whitespace-nowrap py-1 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] hover:!no-underline ${effectiveScrolled
                ? (activeKey === "beranda" ? "text-brand-primary font-bold" : "text-gray-700 hover:text-brand-primary font-medium")
                : (activeKey === "beranda" ? "text-brand-gold font-bold" : "text-white/80 hover:text-brand-gold font-medium")
                }`}
            >
              <span>Beranda</span>
              <span className={`absolute bottom-0 left-0 h-[2px] transition-all duration-300 rounded-full ${
                activeKey === "beranda" ? "w-full bg-brand-gold" : "w-0 group-hover:w-full bg-brand-gold"
              }`} />
            </Link>
            <Link
              to="/jadwal-bus"
              onMouseEnter={() => prefetchRoute("/jadwal-bus")}
              onTouchStart={() => prefetchRoute("/jadwal-bus")}
              className={`group relative text-[15px] whitespace-nowrap py-1 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] hover:!no-underline ${effectiveScrolled
                ? (activeKey === "jadwal-bus" ? "text-brand-primary font-bold" : "text-gray-700 hover:text-brand-primary font-medium")
                : (activeKey === "jadwal-bus" ? "text-brand-gold font-bold" : "text-white/80 hover:text-brand-gold font-medium")
                }`}
            >
              <span>Layanan</span>
              <span className={`absolute bottom-0 left-0 h-[2px] transition-all duration-300 rounded-full ${
                activeKey === "jadwal-bus" ? "w-full bg-brand-gold" : "w-0 group-hover:w-full bg-brand-gold"
              }`} />
            </Link>
            <Link
              to="/calculator"
              onMouseEnter={() => prefetchRoute("/calculator")}
              onTouchStart={() => prefetchRoute("/calculator")}
              className={`group relative text-[15px] whitespace-nowrap py-1 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] hover:!no-underline ${effectiveScrolled
                ? (activeKey === "calculator" ? "text-brand-primary font-bold" : "text-gray-700 hover:text-brand-primary font-medium")
                : (activeKey === "calculator" ? "text-brand-gold font-bold" : "text-white/80 hover:text-brand-gold font-medium")
                }`}
            >
              <span>Hitung Masa Stay</span>
              <span className={`absolute bottom-0 left-0 h-[2px] transition-all duration-300 rounded-full ${
                activeKey === "calculator" ? "w-full bg-brand-gold" : "w-0 group-hover:w-full bg-brand-gold"
              }`} />
            </Link>
            <Link
              to="/infoterkini"
              onMouseEnter={() => prefetchRoute("/infoterkini")}
              onTouchStart={() => prefetchRoute("/infoterkini")}
              className={`group relative text-[15px] whitespace-nowrap py-1 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] hover:!no-underline ${effectiveScrolled
                ? (activeKey === "info terkini" ? "text-brand-primary font-bold" : "text-gray-700 hover:text-brand-primary font-medium")
                : (activeKey === "info terkini" ? "text-brand-gold font-bold" : "text-white/80 hover:text-brand-gold font-medium")
                }`}
            >
              <span>Info Terkini</span>
              <span className={`absolute bottom-0 left-0 h-[2px] transition-all duration-300 rounded-full ${
                activeKey === "info terkini" ? "w-full bg-brand-gold" : "w-0 group-hover:w-full bg-brand-gold"
              }`} />
            </Link>
            <Link
              to="/kontak"
              onMouseEnter={() => prefetchRoute("/kontak")}
              onTouchStart={() => prefetchRoute("/kontak")}
              className={`group relative text-[15px] whitespace-nowrap py-1 transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] hover:!no-underline ${effectiveScrolled
                ? (activeKey === "kontak" ? "text-brand-primary font-bold" : "text-gray-700 hover:text-brand-primary font-medium")
                : (activeKey === "kontak" ? "text-brand-gold font-bold" : "text-white/80 hover:text-brand-gold font-medium")
                }`}
            >
              <span>Kontak</span>
              <span className={`absolute bottom-0 left-0 h-[2px] transition-all duration-300 rounded-full ${
                activeKey === "kontak" ? "w-full bg-brand-gold" : "w-0 group-hover:w-full bg-brand-gold"
              }`} />
            </Link>
          </div>

          {/* Konsultasi Button */}
          <div className="shrink-0 flex items-center justify-end">
            <Link
              to="/kontak"
              onMouseEnter={() => prefetchRoute("/kontak")}
              onTouchStart={() => prefetchRoute("/kontak")}
              className="px-5 py-2 lg:px-7 lg:py-2.5 rounded-full font-bold transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] shadow-md lg:shadow-lg text-xs lg:text-[15px] text-white btn-gradient-primary border border-white/10 whitespace-nowrap"
            >
              Konsultasi
            </Link>
          </div>
        </div>
      </nav>

      {/* --- MOBILE BOTTOM NAVIGATION --- */}
      <nav className="fixed lg:hidden bottom-0 w-full bg-brand-primary text-white z-50 border-t border-white/10 flex justify-around items-center pt-2.5 pb-7 px-1 max-w-md mx-auto left-0 right-0 rounded-t-[24px] shadow-[0_-8px_25px_rgba(0,0,0,0.25)]">
        {/* Beranda */}
        <Link
          to="/"
          onMouseEnter={() => prefetchRoute("/")}
          onTouchStart={() => prefetchRoute("/")}
          className="flex flex-col items-center justify-center w-[64px] gap-1"
        >
          <HomeIcon size={22} className={activeKey === "beranda" ? "text-amber-300 drop-shadow-sm" : "text-white/80"} strokeWidth={activeKey === "beranda" ? 2.2 : 1.8} />
          <span className={`text-[11px] leading-tight ${activeKey === "beranda" ? "text-amber-300 font-black drop-shadow-sm" : "text-white/90 font-bold"}`}>Beranda</span>
        </Link>
        {/* Jadwal Bus / Layanan */}
        <Link
          to="/jadwal-bus"
          onMouseEnter={() => prefetchRoute("/jadwal-bus")}
          onTouchStart={() => prefetchRoute("/jadwal-bus")}
          className="flex flex-col items-center justify-center w-[64px] gap-1"
        >
          <Calendar size={22} className={activeKey === "jadwal-bus" ? "text-amber-300 drop-shadow-sm" : "text-white/80"} strokeWidth={activeKey === "jadwal-bus" ? 2.2 : 1.8} />
          <span className={`text-[11px] leading-tight ${activeKey === "jadwal-bus" ? "text-amber-300 font-black drop-shadow-sm" : "text-white/90 font-bold"}`}>Layanan</span>
        </Link>
        {/* Info Terkini */}
        <Link
          to="/infoterkini"
          onMouseEnter={() => prefetchRoute("/infoterkini")}
          onTouchStart={() => prefetchRoute("/infoterkini")}
          className="flex flex-col items-center justify-center w-[64px] gap-1"
        >
          <Compass size={22} className={activeKey === "info terkini" ? "text-amber-300 drop-shadow-sm" : "text-white/80"} strokeWidth={activeKey === "info terkini" ? 2.2 : 1.8} />
          <span className={`text-[11px] leading-tight ${activeKey === "info terkini" ? "text-amber-300 font-black drop-shadow-sm" : "text-white/90 font-bold"}`}>Info Terkini</span>
        </Link>
        {/* Lacak Visa */}
        <Link
          to="/calculator"
          onMouseEnter={() => prefetchRoute("/calculator")}
          onTouchStart={() => prefetchRoute("/calculator")}
          className="flex flex-col items-center justify-center w-[64px] gap-1"
        >
          <Timer size={22} className={activeKey === "calculator" ? "text-amber-300 drop-shadow-sm" : "text-white/80"} strokeWidth={activeKey === "calculator" ? 2.2 : 1.8} />
          <span className={`text-[11px] leading-tight ${activeKey === "calculator" ? "text-amber-300 font-black drop-shadow-sm" : "text-white/90 font-bold"}`}>Lacak Visa</span>
        </Link>
        {/* Kontak */}
        <Link
          to="/kontak"
          onMouseEnter={() => prefetchRoute("/kontak")}
          onTouchStart={() => prefetchRoute("/kontak")}
          className="flex flex-col items-center justify-center w-[64px] gap-1"
        >
          <MessageCircle size={22} className={activeKey === "kontak" ? "text-amber-300 drop-shadow-sm" : "text-white/80"} strokeWidth={activeKey === "kontak" ? 2.2 : 1.8} />
          <span className={`text-[11px] leading-tight ${activeKey === "kontak" ? "text-amber-300 font-black drop-shadow-sm" : "text-white/90 font-bold"}`}>Kontak</span>
        </Link>
        {/* Home Indicator */}
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-[134px] h-[4px] bg-white/30 rounded-full"></div>
      </nav>
    </>
  );
};

export default Navbar;
