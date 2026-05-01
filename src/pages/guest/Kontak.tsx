import React from "react";
import { 
  MessageCircle,
  Bot,
  Send,
  Phone,
  Mail,
  Clock,
  ChevronRight
} from "lucide-react";
import Navigation from "../../components/guest/Navigation";

const Kontak: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FDFDFD] font-sans pb-32 lg:pb-10">
      <Navigation />

      {/* ── HEADER HERO ── */}
      <div className="bg-[#8B1E3F] px-6 pt-24 pb-12 lg:pt-40 lg:pb-32 rounded-b-[40px] lg:rounded-b-[0px] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full -mr-20 -mt-20 blur-3xl" />
        <div className="max-w-[1280px] mx-auto w-full lg:px-8 relative z-10 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-3 mb-2">
             <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center text-white">
                <MessageCircle size={18} />
             </div>
             <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.2em]">Pusat Bantuan</span>
          </div>
          <h1 className="text-4xl lg:text-6xl font-extrabold tracking-tight text-white mb-4">Hubungi Kami</h1>
          <p className="text-white/60 text-sm max-w-md mx-auto lg:mx-0 leading-relaxed font-medium">
            Kami siap membantu menjawab pertanyaan Anda seputar paket bus dan perjalanan ke Qatar.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 -mt-8 lg:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-20">
        
        {/* --- AI ASSISTANT CHAT WIDGET --- */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-[40px] overflow-hidden shadow-2xl shadow-gray-200/50 border border-gray-50 flex flex-col h-full">
            {/* Widget Header */}
            <div className="bg-gradient-to-r from-[#A5274D] to-[#8B1E3F] px-8 py-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 backdrop-blur-sm">
                  <Bot size={24} className="text-white" />
                </div>
                <div>
                  <h3 className="font-black text-white text-lg leading-tight">
                    Misykat AI
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                    <span className="text-[11px] text-white/70 font-black uppercase tracking-widest">Online</span>
                  </div>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-2 bg-black/10 rounded-full px-4 py-1.5 text-white/80 text-[10px] font-black uppercase tracking-tighter">
                <Clock size={12} /> Respon Cepat
              </div>
            </div>

            {/* Messages Area */}
            <div className="bg-[#FCFAF8] p-8 space-y-6 min-h-[400px]">
              {/* Bot Msg 1 */}
              <div className="flex justify-start">
                <div className="bg-white text-gray-800 shadow-sm border border-gray-100 rounded-[24px] rounded-tl-sm px-6 py-4 max-w-[85%] text-sm leading-relaxed font-medium">
                  Selamat datang! 👋 <br/>
                  Saya Misykat AI. Ada yang bisa saya bantu terkait jadwal bus, proses visa, atau detail paket ke Qatar?
                </div>
              </div>

              {/* User Msg 1 */}
              <div className="flex justify-end">
                <div className="bg-[#8B1E3F] text-white shadow-lg shadow-rose-900/10 rounded-[24px] rounded-tr-sm px-6 py-4 max-w-[85%] text-sm leading-relaxed font-medium">
                  Kapan keberangkatan bus paling dekat?
                </div>
              </div>

              {/* Bot Msg 2 */}
              <div className="flex justify-start">
                <div className="bg-white text-gray-800 shadow-sm border border-gray-100 rounded-[24px] rounded-tl-sm px-6 py-4 max-w-[85%] text-sm leading-relaxed font-medium">
                  Keberangkatan terdekat adalah <strong>15 Agustus 2026</strong>. <br/>
                  Mau saya kirimkan detail harganya?
                </div>
              </div>
            </div>

            {/* Input Area */}
            <div className="bg-white p-6 border-t border-gray-50 flex items-center gap-4">
              <div className="flex-1 bg-gray-50 rounded-[24px] px-6 py-4 border border-transparent focus-within:bg-white focus-within:border-gray-100 transition-all">
                <input 
                  type="text"
                  placeholder="Ketik pertanyaan Anda di sini..."
                  className="w-full bg-transparent outline-none text-sm font-bold text-gray-900 placeholder:text-gray-300"
                />
              </div>
              <button className="w-14 h-14 rounded-full bg-[#EAB308] flex items-center justify-center shrink-0 hover:bg-yellow-400 active:scale-95 transition-all shadow-xl shadow-yellow-600/20">
                <Send size={20} className="text-[#111] -mr-1" />
              </button>
            </div>
          </div>
        </div>

        {/* --- SUPPORT INFO & TEAM --- */}
        <div className="lg:col-span-5 space-y-6">
           {/* Quick Contact Card */}
           <div className="bg-white rounded-[40px] p-8 shadow-xl shadow-gray-200/40 border border-gray-50 space-y-8">
              <h3 className="text-xl font-black text-gray-900">Kontak Resmi</h3>
              
              <div className="space-y-6">
                 <div className="flex items-center gap-5 group">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                       <Phone size={24} />
                    </div>
                    <div>
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">WhatsApp Admin</p>
                       <p className="text-lg font-black text-gray-900">+62 812-3456-7890</p>
                    </div>
                 </div>

                 <div className="flex items-center gap-5 group">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300">
                       <Mail size={24} />
                    </div>
                    <div>
                       <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Email Support</p>
                       <p className="text-lg font-black text-gray-900">hello@misykat.id</p>
                    </div>
                 </div>
              </div>

              <div className="pt-8 border-t border-gray-50">
                 <p className="text-[11px] text-gray-400 font-bold leading-relaxed">
                    Operasional Tim CS: <br/>
                    <span className="text-gray-900">Senin - Minggu (08:00 - 22:00)</span>
                 </p>
              </div>
           </div>

           {/* Human CS Teaser Card */}
           <div className="bg-gradient-to-br from-[#8B1E3F] to-[#6d1731] rounded-[40px] p-8 text-white relative overflow-hidden shadow-2xl shadow-rose-900/20 group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-white/10 transition-all" />
              <div className="relative z-10 space-y-6">
                 <div className="flex items-center gap-4">
                    <img 
                      src="https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop" 
                      className="w-16 h-16 rounded-2xl object-cover ring-2 ring-white/20"
                      alt="CS Team"
                    />
                    <div>
                       <p className="text-[10px] font-black text-white/50 uppercase tracking-widest mb-1">Butuh Respon Manusia?</p>
                       <h4 className="text-xl font-black">Chat via WhatsApp</h4>
                    </div>
                 </div>
                 <button className="w-full bg-white text-[#8B1E3F] font-black py-4 rounded-[20px] text-sm uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-gray-50 transition-all shadow-lg shadow-black/10">
                    Mulai Chat Sekarang <ChevronRight size={18} />
                 </button>
              </div>
           </div>
        </div>

      </div>

    </div>
  );
};

export default Kontak;
