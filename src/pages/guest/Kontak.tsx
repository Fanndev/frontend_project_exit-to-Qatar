import React from "react";
import { 
  Menu, 
  Bot,
  Send,
  PhoneCall,
  Mail
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";

const Kontak: React.FC = () => {
  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] font-sans flex flex-col pb-32 lg:pb-0 selection:bg-[#8A1538] selection:text-white">
      <Navbar activeKey="kontak" />

      {/* --- HEADER SECTION --- */}
      <section className="relative w-full pt-12 pb-24 lg:pt-40 lg:pb-36 bg-[#8A1538] rounded-b-[40px] lg:rounded-b-[80px] overflow-hidden shadow-xl shadow-[#8A1538]/10 shrink-0">
        <div className="absolute inset-0 z-0 opacity-10 bg-[url('https://images.unsplash.com/photo-1626233486392-4f33fd2993cf?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538] to-transparent z-0"></div>
        
        {/* Mobile Header Top */}
        <header className="relative z-10 flex lg:hidden items-center justify-between px-6 mb-8">
          <button className="p-2 -ml-2 text-white">
            <Menu size={28} />
          </button>
          <img src="/images/logo_exit_by_misykat.png" alt="ExitByMisykat Logo" className="h-8 w-auto object-contain brightness-0 invert" />
          <div className="w-10 h-10 rounded-full border-2 border-white/20 overflow-hidden bg-gray-500">
            <img
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=100&auto=format&fit=crop"
              alt="User"
              className="w-full h-full object-cover"
            />
          </div>
        </header>

        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 drop-shadow-md">Layanan Pelanggan</h2>
          <h1 className="text-[32px] lg:text-[56px] font-black text-white leading-[1.1] mb-6">Pusat Bantuan &<br className="hidden lg:block"/> Chat Support</h1>
          <p className="text-white/80 text-[15px] lg:text-[18px] leading-relaxed max-w-xl mx-auto">
            Butuh bantuan terkait visa, bagasi, atau jadwal keberangkatan? Tim kami memonitor pertanyaan Anda <span className="font-bold text-white">24/7.</span>
          </p>
        </div>
      </section>

      {/* --- CONTENT SECTION --- */}
      <div className="flex-1 max-w-[1280px] w-full mx-auto px-6 lg:px-8 -mt-16 lg:-mt-24 relative z-20 pb-20">
        <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-10">
          
          {/* --- LEFT COL: AI ASSISTANT CHAT WIDGET --- */}
          <div className="lg:col-span-7 mb-10 lg:mb-0">
            <div className="bg-white rounded-[32px] overflow-hidden shadow-[0_20px_50px_-15px_rgba(0,0,0,0.1)] border border-gray-100 flex flex-col h-full lg:h-[650px]">
              {/* Widget Header */}
              <div className="bg-[#111] px-6 lg:px-8 py-5 lg:py-6 flex items-center justify-between border-b border-gray-800">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-[16px] bg-[#8A1538] flex items-center justify-center shrink-0 shadow-lg">
                    <Bot size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[18px] lg:text-[20px] leading-tight text-white mb-0.5">
                      Misykat AI Bot
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                      <span className="text-[12px] lg:text-[13px] text-gray-400 font-medium tracking-wide">Mengetik...</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 bg-[#FDFBF7] p-6 lg:p-8 space-y-6 overflow-y-auto">
                {/* Bot Msg 1 */}
                <div className="flex justify-start">
                  <div className="bg-white text-[#333] shadow-sm border border-gray-100 rounded-[20px] rounded-tl-sm px-5 py-4 max-w-[85%] text-[15px] leading-relaxed font-medium">
                    Ahlan wa Sahlan! Ada yang bisa saya bantu hari ini? Anda bisa tanya tentang jadwal bus, visa, paket liburan di Qatar, atau lainnya.
                  </div>
                </div>

                {/* User Msg 1 */}
                <div className="flex justify-end">
                  <div className="bg-[#8A1538] text-white shadow-md rounded-[20px] rounded-tr-sm px-5 py-4 max-w-[85%] text-[15px] leading-relaxed font-medium">
                    Harga tiket Qatar bulan Agustus?
                  </div>
                </div>

                {/* Bot Msg 2 */}
                <div className="flex justify-start items-end gap-3 max-w-[85%]">
                  <div className="w-8 h-8 rounded-full bg-[#111] flex items-center justify-center shrink-0 shadow-sm mb-1">
                    <Bot size={16} className="text-[#D4AF37]" />
                  </div>
                  <div className="bg-white text-[#333] shadow-sm border border-gray-100 rounded-[20px] rounded-tl-sm px-5 py-4 w-full text-[15px] leading-relaxed font-medium">
                    Untuk pemberangkatan bulan Agustus 2026, kami merekomendasikan layanan premium mulai dari Rp 8.500.000 sudah termasuk bebas klaim Visa selama 30 Hari. <br/><br/>Mau saya tampilkan slot harinya?
                  </div>
                </div>
              </div>

              {/* Input Area */}
              <div className="bg-white p-4 lg:p-6 border-t border-gray-100 flex items-center gap-3">
                <div className="flex-1 bg-[#FAFAFA] border border-gray-100 rounded-full px-6 py-4">
                  <p className="text-gray-400 text-[15px] font-medium m-0 flex items-center">
                    Tulis pertanyaan Anda di sini...
                  </p>
                </div>
                <button className="w-14 h-14 rounded-full bg-[#D4AF37] flex items-center justify-center shrink-0 hover:bg-[#c49f30] active:scale-95 transition-all shadow-lg shadow-yellow-600/20">
                  <Send size={20} className="text-white ml-[-2px]" />
                </button>
              </div>
            </div>
          </div>

          {/* --- RIGHT COL: HUMAN CONTACTS --- */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Direct CS Box */}
            <div className="bg-white border border-gray-100 rounded-[32px] p-8 shadow-[0_15px_40px_-20px_rgba(0,0,0,0.05)] cursor-pointer group hover:-translate-y-1 transition-transform duration-300">
               <h3 className="text-[#D4AF37] font-bold tracking-widest text-[12px] uppercase mb-4">Live Support</h3>
               <h2 className="text-[28px] font-black text-[#111] leading-tight mb-2">Punya Kasus<br/>Spesifik?</h2>
               <p className="text-gray-500 font-medium text-[15px] mb-8 leading-relaxed max-w-xs">Hubungi agen manusia kami via WhatsApp untuk masalah dokumen dan jadwal darurat.</p>
               
               <div className="flex items-center gap-5">
                 <div className="relative shrink-0">
                   <img 
                     src="https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop" 
                     alt="CS Admin" 
                     className="w-16 h-16 rounded-full object-cover ring-2 ring-gray-100"
                   />
                   <div className="absolute bottom-0 right-0 w-4 h-4 bg-[#22C55E] rounded-full border-2 border-white"></div>
                 </div>
                 
                 <div className="flex-1">
                   <h4 className="text-[#111] font-bold text-[20px] mb-1">Kak Sinta</h4>
                   <span className="text-[#8A1538] bg-[#8A1538]/10 font-bold text-[11px] px-3 py-1 rounded-full uppercase tracking-wider">
                     Lead Admin
                   </span>
                 </div>
                 
                 <div className="w-12 h-12 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0 group-hover:bg-[#25D366] transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#25D366] group-hover:text-white transition-colors w-6 h-6"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                 </div>
               </div>
            </div>

            {/* Other Contacts Grid Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6 h-full">
              {/* Phone Line 2 */}
              <div className="bg-[#8A1538] text-white rounded-[32px] p-8 flex flex-col justify-center relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300 shadow-xl shadow-[#8A1538]/20 cursor-pointer">
                 <div className="absolute -top-12 -right-12 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                 <PhoneCall size={32} className="text-[#D4AF37] mb-6 relative z-10" />
                 <h3 className="text-[20px] font-bold mb-1 relative z-10">+966 50 123 4567</h3>
                 <p className="text-white/60 font-medium text-[14px] relative z-10 uppercase tracking-wider">Hotline Darurat HQ</p>
              </div>

              {/* Email Line */}
              <div className="bg-white border border-gray-100 rounded-[32px] p-8 flex flex-col justify-center group hover:border-gray-200 transition-colors shadow-sm cursor-pointer">
                 <div className="w-12 h-12 rounded-[16px] bg-[#FAFAFA] flex items-center justify-center mb-6">
                   <Mail size={24} className="text-[#111]" />
                 </div>
                 <h3 className="text-[18px] font-bold text-[#111] mb-1">help@exitbymisykat.com</h3>
                 <p className="text-gray-400 font-bold text-[12px] uppercase tracking-wider">Kemitraan & Keluhan</p>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* --- MOBILE BOTTOM NAVIGATION --- REMOVED (Navbar handles this) */}
    </div>
  );
};

export default Kontak;
