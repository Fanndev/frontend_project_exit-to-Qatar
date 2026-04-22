import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { 
  Menu, 
  Home as HomeIcon, 
  Calendar, 
  Compass, 
  MessageCircle,
  Bot,
  Send
} from "lucide-react";

const Kontak: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#8B1E3F] text-white font-sans flex flex-col pb-24 lg:pb-0">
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
            <Link to="/destinasi" className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}>Destinasi</Link>
            <Link to="/#tentang" className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}>Tentang</Link>
            <Link to="/kontak" className={`text-[15px] font-bold transition-all hover:!no-underline ${isScrolled ? "text-[#8B1E3F]" : "text-white drop-shadow-md"}`}>Kontak</Link>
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

      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-2 lg:gap-16 lg:items-center max-w-[1280px] w-full mx-auto lg:px-8 lg:pt-32 lg:pb-24">
        {/* --- TITLE & SUBTITLE --- */}
        <div className="px-6 mb-6 lg:mb-0 lg:px-0 lg:-mt-12 order-1">
          <h2 className="text-3xl lg:text-5xl font-bold tracking-tight mb-3 lg:mb-6">Chat & Bantuan</h2>
          <p className="text-white/80 text-[15px] lg:text-[18px] leading-relaxed">
            Butuh bantuan? Chat dengan kami kapan saja.<br/>
            Tim kami siap melayani Anda <span className="font-bold text-white">24/7.</span>
          </p>
        </div>

        {/* --- AI ASSISTANT CHAT WIDGET --- */}
        <div className="px-6 mb-10 lg:mb-0 lg:px-0 order-2 lg:row-span-3">
          <div className="bg-white rounded-[24px] overflow-hidden shadow-2xl shadow-maroon-900/20 flex flex-col">
            {/* Widget Header */}
            <div className="bg-[#A5274D] px-4 lg:px-6 py-4 lg:py-5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Bot size={22} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-[16px] lg:text-[18px] leading-tight flex items-center gap-2">
                  Misykat AI Assistant
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E]"></div>
                  <span className="text-[12px] lg:text-[13px] text-white/80 font-medium tracking-wide">Online</span>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div className="bg-[#FCFAF8] p-5 lg:p-8 space-y-4 pt-6 lg:min-h-[350px]">
              {/* Bot Msg 1 */}
              <div className="flex justify-start">
                <div className="bg-white text-[#333] shadow-sm border border-gray-100 rounded-2xl rounded-tl-sm px-4 lg:px-5 py-3 lg:py-4 max-w-[85%] text-[14px] lg:text-[15px] leading-relaxed font-medium">
                  Halo! Ada yang bisa saya bantu hari ini? Anda bisa tanya tentang jadwal bus, visa, paket, atau lainnya.
                </div>
              </div>

              {/* User Msg 1 */}
              <div className="flex justify-end">
                <div className="bg-[#8B1E3F] text-white shadow-sm rounded-2xl rounded-tr-sm px-4 lg:px-5 py-3 lg:py-4 max-w-[85%] text-[14px] lg:text-[15px] leading-relaxed font-medium">
                  Berapa harga paket ke Qatar bulan Agustus?
                </div>
              </div>

              {/* Bot Msg 2 */}
              <div className="flex justify-start">
                <div className="bg-white text-[#333] shadow-sm border border-gray-100 rounded-2xl rounded-tl-sm px-4 lg:px-5 py-3 lg:py-4 max-w-[85%] text-[14px] lg:text-[15px] leading-relaxed font-medium">
                  Paket Comfort untuk Agustus mulai dari Rp 9.500.000. Mau saya tampilkan jadwalnya?
                </div>
              </div>
            </div>

            {/* Input Area */}
            <div className="bg-white p-4 lg:p-6 border-t border-gray-100 flex items-center gap-3">
              <div className="flex-1 bg-[#F5F1EB] rounded-full px-4 lg:px-6 py-3.5 lg:py-4">
                <p className="text-[#A39C93] text-[14px] lg:text-[15px] font-medium m-0 flex items-center">
                  Ketik pesan Anda...
                </p>
              </div>
              <button className="w-12 h-12 lg:w-14 lg:h-14 rounded-full bg-[#EAB308] flex items-center justify-center shrink-0 hover:bg-yellow-400 active:scale-95 transition-all shadow-md shadow-yellow-600/20">
                <Send size={18} className="text-[#111] ml-[-2px] lg:w-5 lg:h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* --- HUMAN TEAM SECTION --- */}
        <div className="px-6 mb-4 lg:mb-0 lg:mt-12 lg:px-0 order-3">
          <h3 className="text-[20px] lg:text-[24px] font-bold mb-2">Hubungi Tim kami</h3>
          <p className="text-white/80 text-[14px] lg:text-[16px] leading-relaxed">
            Kalau AI belum bisa jawab, chat langsung dengan tim kami via WhatsApp.
          </p>
        </div>

        {/* --- CUSTOMER SERVICE CARD --- */}
        <div className="mt-auto px-6 h-full flex flex-col justify-end lg:px-0 lg:justify-start lg:block order-4">
          <div className="bg-white rounded-t-[32px] lg:rounded-[32px] pt-5 lg:pt-6 pb-6 lg:pb-6 px-5 lg:px-6 flex items-center gap-5 cursor-pointer transform hover:-translate-y-1 transition-all active:scale-[0.98] lg:shadow-xl">
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop" 
                alt="CS Sinta" 
                className="w-16 h-16 lg:w-20 lg:h-20 rounded-full object-cover ring-4 ring-gray-50"
              />
              <div className="absolute bottom-1 right-1 w-3.5 h-3.5 lg:w-4 lg:h-4 bg-[#22C55E] rounded-full border-2 border-white"></div>
            </div>
            
            <div className="flex-1">
              <h4 className="text-[#111] font-bold text-[18px] lg:text-[22px] mb-1">Sinta</h4>
              <span className="inline-block bg-[#FCE7F3] text-[#BE185D] font-bold text-[11px] lg:text-[12px] px-3 py-1 rounded-full uppercase tracking-wider">
                CS Utama
              </span>
            </div>

            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0">
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#25D366] lg:w-6 lg:h-6"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
            </div>
          </div>
        </div>

      </div>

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
        <Link to="/destinasi" className="flex flex-col items-center justify-center w-[72px] gap-1 text-[#9CA3AF]">
          <Compass size={24} strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none">Destinasi</span>
        </Link>
        <Link to="/kontak" className="flex flex-col items-center justify-center w-[72px] gap-1 text-[#8B1E3F]">
          <MessageCircle size={24} className="text-[#8B1E3F]" strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none text-[#8B1E3F]">Kontak</span>
        </Link>

        {/* Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] bg-[#111]/10 rounded-full"></div>
      </nav>
    </div>
  );
};

export default Kontak;
