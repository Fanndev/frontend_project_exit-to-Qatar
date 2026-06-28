import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  Home as HomeIcon, 
  Calendar, 
  Compass, 
  MessageCircle, 
  Calculator
} from "lucide-react";

const Navigation: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { to: "/", label: "Beranda", icon: HomeIcon },
    { to: "/jadwal-bus", label: "Jadwal Bus", icon: Calendar },
    { to: "/kalkulator", label: "Hitung Hari", icon: Calculator },
    { to: "/destinasi", label: "Destinasi", icon: Compass },
    { to: "/kontak", label: "Kontak", icon: MessageCircle },
  ];

  return (
    <>
      {/* ── MOBILE LOGO (TOP) ── */}
      <div className={`lg:hidden fixed top-0 w-full z-50 p-6 flex justify-start transition-all duration-300 ${isScrolled ? "bg-white/90 backdrop-blur-md shadow-sm py-4" : ""}`}>
        <Link to="/">
          <img src="/images/logo_exit_by_misykat.png" alt="Exit By Misykat" className={`h-12 w-auto object-contain transition-all duration-300 ${!isScrolled ? "brightness-0 invert opacity-90" : ""}`} />
        </Link>
      </div>

      {/* ── DESKTOP NAVIGATION (TOP) ── */}
      <nav
        className={`hidden lg:flex fixed top-0 w-full z-50 transition-all duration-300 ease-in-out ${
          isScrolled
            ? "bg-white/90 backdrop-blur-md shadow-sm py-4"
            : "bg-transparent py-6"
        }`}
      >
        <div className="max-w-[1280px] w-full mx-auto px-8 flex justify-between items-center">
          <div className="w-[30%]">
            <Link to="/" className="flex items-center">
              <img src="/images/logo_exit_by_misykat.png" alt="Exit By Misykat" className={`h-14 w-auto object-contain transition-all duration-300 ${!isScrolled ? "brightness-0 invert opacity-90 drop-shadow-md" : ""}`} />
            </Link>
          </div>

          <div className="flex-1 flex justify-center items-center space-x-10">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`text-[15px] whitespace-nowrap transition-all hover:!no-underline ${
                    isActive
                      ? isScrolled
                        ? "font-bold text-[#8B1E3F]"
                        : "font-bold text-white drop-shadow-md"
                      : isScrolled
                      ? "font-medium text-gray-600 hover:text-[#8B1E3F]"
                      : "font-medium text-white/90 hover:text-white hover:drop-shadow-md"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link 
              to="/tentang-kami"
              className={`text-[15px] whitespace-nowrap font-medium transition-all hover:!no-underline ${
                isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"
              }`}
            >
              Tentang
            </Link>
          </div>

          <div className="w-[30%] flex justify-end">
            <Link to="/jadwal-bus">
              <button
                className={`px-7 py-2.5 rounded-full font-bold transition-all duration-300 hover:scale-[1.03] shadow-md ${
                  isScrolled
                    ? "bg-[#8B1E3F] text-white hover:bg-[#7a1a36]"
                    : "bg-white text-[#8B1E3F] hover:bg-gray-100"
                }`}
              >
                Booking Sekarang
              </button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── MOBILE NAVIGATION (BOTTOM) ── */}
      <nav className="lg:hidden fixed bottom-0 w-full bg-white z-50 border-t border-gray-100 rounded-t-[24px] shadow-[0_-8px_20px_rgba(0,0,0,0.05)]">
        <div className="flex justify-around items-center pt-3 pb-8 px-2 max-w-md mx-auto relative">
          {navLinks.map((item) => {
            const isActive = location.pathname === item.to;
            const Icon = item.icon;
            
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center w-[72px] gap-1 transition-all duration-200 ${
                  isActive ? "text-[#8B1E3F]" : "text-[#9CA3AF]"
                }`}
              >
                <Icon size={24} strokeWidth={isActive ? 2 : 1.5} />
                <span className={`text-[10px] whitespace-nowrap font-medium leading-none ${
                  isActive ? "font-bold" : ""
                }`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
          
          {/* iOS style home indicator */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] bg-[#111]/10 rounded-full"></div>
        </div>
      </nav>
    </>
  );
};

export default Navigation;
