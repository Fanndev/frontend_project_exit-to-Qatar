import React from "react";
import { Link } from "react-router-dom";
import { 
  Calendar, 
  MapPin, 
  Star,
  ArrowRight
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";

const Home: React.FC = () => {
  return (
    <div className="bg-[#FAFAFA] font-sans overflow-x-hidden selection:bg-[#8A1538] selection:text-white pb-24 lg:pb-0">
      
      <Navbar activeKey="beranda" />

      {/* --- HERO SECTION --- */}
      <section className="relative w-full h-[85vh] lg:h-[90vh] flex items-center justify-center">
        {/* Background Image & Overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1572252009286-268acec5ca0a?q=80&w=2070&auto=format&fit=crop" 
            alt="Doha Skyline" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538]/60 via-[#8A1538]/40 to-[#111111]/80 mix-blend-multiply"></div>
          <div className="absolute inset-0 bg-black/20"></div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 w-full max-w-[1280px] mx-auto px-6 lg:px-8 mt-12 lg:mt-0 flex flex-col lg:flex-row items-center">
          <div className="w-full lg:w-[60%] text-center lg:text-left">
            <span className="inline-block py-1.5 px-4 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-[12px] lg:text-[14px] font-bold uppercase tracking-[0.2em] mb-6 shadow-xl">
              PREMIUM EXIT TO QATAR
            </span>
            <h1 className="text-[40px] lg:text-[72px] font-black text-white leading-[1.1] tracking-[-0.02em] mb-6 drop-shadow-2xl">
              Exit Hemat, <br className="hidden lg:block"/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] to-[#F2E8CF]">Pengalaman Hebat.</span>
            </h1>
            <p className="text-white/90 text-[16px] lg:text-[20px] font-light leading-relaxed max-w-xl mx-auto lg:mx-0 mb-10 drop-shadow-lg">
              Perjalanan eksklusif dengan bus premium, itinerary efisien, dan fasilitator berpengalaman untuk WNI yang menunggu visa.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <Link to="/jadwal-bus" className="w-full sm:w-auto bg-[#D4AF37] hover:bg-[#c49f30] text-center text-white px-8 py-4 rounded-full font-bold text-[16px] shadow-xl hover:shadow-yellow-900/20 active:scale-95 transition-all">
                Pilih Jadwal Keberangkatan
              </Link>
              <Link to="/destinasi" className="w-full sm:w-auto bg-white/10 hover:bg-white/20 backdrop-blur-md text-center border border-white/30 text-white px-8 py-4 rounded-full font-bold text-[16px] transition-all">
                Lihat Destinasi
              </Link>
            </div>
          </div>
          
          {/* Decorative Glass Element on Desktop */}
          <div className="hidden lg:block w-[40%] pl-12">
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[32px] p-8 shadow-2xl relative">
              <div className="absolute -top-6 -right-6 w-24 h-24 bg-[#D4AF37]/30 blur-2xl rounded-full"></div>
              <h3 className="text-white font-bold text-xl mb-6 drop-shadow">Booking Cepat</h3>
              
              <div className="space-y-4 relative z-10">
                <div className="bg-white/10 rounded-xl p-4 flex items-center gap-4">
                  <Calendar className="text-[#D4AF37]" size={24} />
                  <div className="text-left">
                    <p className="text-white/60 text-[12px] font-semibold uppercase">Pilih Bulan</p>
                    <p className="text-white font-bold">Agustus 2026</p>
                  </div>
                </div>
                <div className="bg-white/10 rounded-xl p-4 flex items-center gap-4">
                  <MapPin className="text-[#D4AF37]" size={24} />
                  <div className="text-left">
                    <p className="text-white/60 text-[12px] font-semibold uppercase">Tujuan</p>
                    <p className="text-white font-bold">Doha City Tour</p>
                  </div>
                </div>
                <Link to="/jadwal-bus" className="w-full block text-center bg-white text-[#8A1538] font-bold py-4 rounded-xl mt-2 hover:bg-gray-100 transition-colors">
                  Cari Tiket
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Curved bottom edge */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#FAFAFA] rounded-t-[40px] lg:rounded-t-[60px] translate-y-2"></div>
      </section>

      {/* --- QUICK STATS / TRUST BAR --- */}
      <section className="bg-[#FAFAFA] relative z-20 -mt-8 pb-12">
        <div className="max-w-[1000px] mx-auto px-6">
          <div className="bg-white rounded-[24px] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] border border-gray-100 p-8 flex flex-wrap justify-between items-center gap-8 lg:gap-0">
            <div className="text-center flex-1 min-w-[120px]">
              <h4 className="text-[32px] font-black text-[#8A1538]">5.0</h4>
              <p className="text-sm text-gray-500 font-medium">Bintang Rating</p>
            </div>
            <div className="w-px h-12 bg-gray-100 hidden sm:block"></div>
            <div className="text-center flex-1 min-w-[120px]">
              <h4 className="text-[32px] font-black text-[#8A1538]">15k+</h4>
              <p className="text-sm text-gray-500 font-medium">Penumpang Sukses</p>
            </div>
            <div className="w-px h-12 bg-gray-100 hidden sm:block"></div>
            <div className="text-center flex-1 min-w-[120px]">
              <h4 className="text-[32px] font-black text-[#8A1538]">24/7</h4>
              <p className="text-sm text-gray-500 font-medium">Dukungan Tim</p>
            </div>
          </div>
        </div>
      </section>

      {/* --- DESTINATION PREVIEW --- */}
      <section className="py-16 lg:py-24 bg-[#FAFAFA]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h4 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2">Eksplorasi</h4>
              <h2 className="text-[32px] lg:text-[44px] font-black text-[#111] leading-tight">Jelajah <span className="text-[#8A1538]">Qatar</span></h2>
            </div>
            <Link to="/destinasi" className="hidden sm:flex items-center gap-2 text-[#8A1538] font-bold hover:gap-4 transition-all">
              Lihat Semua <ArrowRight size={20} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: "Kaltaram Village", img: "https://images.unsplash.com/photo-1599839619722-39751411ea63?q=80&w=800&auto=format&fit=crop" },
              { name: "Doha Corniche", img: "https://images.unsplash.com/photo-1554522811-0968a313b1cd?q=80&w=800&auto=format&fit=crop" },
              { name: "Souq Waqif", img: "https://images.unsplash.com/photo-1626233486392-4f33fd2993cf?q=80&w=800&auto=format&fit=crop" }
            ].map((dest, i) => (
              <div key={i} className="group relative rounded-[32px] overflow-hidden aspect-[4/5] cursor-pointer shadow-xl">
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors z-10"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent z-10"></div>
                <img src={dest.img} alt={dest.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute bottom-6 left-6 z-20">
                  <div className="flex items-center gap-1.5 text-[#D4AF37] mb-2">
                    <MapPin size={16} />
                    <span className="text-[12px] font-bold uppercase tracking-wider">Qatar</span>
                  </div>
                  <h3 className="text-white text-[24px] font-bold leading-tight">{dest.name}</h3>
                </div>
              </div>
            ))}
          </div>
          
          <Link to="/destinasi" className="sm:hidden w-full mt-8 border-2 border-[#8A1538] text-[#8A1538] font-bold py-4 rounded-full flex justify-center items-center gap-2">
            Lihat Semua Destinasi <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* --- BENTO BOX FEATURES --- REMOVED */}

      {/* --- TESTIMONIALS (Clean Design) --- */}
      <section className="py-16 lg:py-24 bg-[#FDFBF7]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
           <h4 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 text-center lg:text-left">Testimoni</h4>
           <h2 className="text-[32px] lg:text-[44px] font-black text-[#8A1538] leading-tight mb-12 text-center lg:text-left">Cerita Perjalanan Mereka</h2>
           
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { 
                  name: "Siti Rahayu", 
                  role: "Nunggu Visa Extension",
                  image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop",
                  text: "Pengalaman yang luar biasa! Busnya sangat nyaman dan proses visanya mudah. Jalan-jalan di Qatar terasa mewah dengan fasilitator yang ramah."
                },
                { 
                  name: "Ahmad Subarjo", 
                  role: "Traveller",
                  image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop",
                  text: "Sangat terbantu dengan layanan Exit By Misykat. Hotelnya benar-benar strategis di pusat kota. Recomended pol buat yang butuh exit!"
                },
                { 
                  name: "Dini Maharani", 
                  role: "Nunggu Visa Baru",
                  image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200&auto=format&fit=crop",
                  text: "Awalnya mikir bakal capek, ternyata malah seru banget hitung-hitung liburan. Makanan yang disediain juga enak dan pas di lidah."
                }
              ].map((testi, idx) => (
                <div key={idx} className="bg-white p-8 rounded-[32px] shadow-[0_15px_30px_rgba(0,0,0,0.02)] border border-gray-50 flex flex-col justify-between hover:-translate-y-2 transition-transform duration-300 cursor-default">
                  <div>
                    <div className="flex gap-1 text-[#D4AF37] mb-6">
                      {[1,2,3,4,5].map(i => <Star key={i} size={16} fill="currentColor" />)}
                    </div>
                    <p className="text-gray-600 font-medium text-[15px] leading-relaxed italic mb-8">&quot;{testi.text}&quot;</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <img src={testi.image} alt={testi.name} className="w-12 h-12 rounded-full object-cover" />
                    <div>
                      <h5 className="font-bold text-[#111] leading-none mb-1.5">{testi.name}</h5>
                      <span className="text-[12px] font-medium text-gray-400">{testi.role}</span>
                    </div>
                  </div>
                </div>
              ))}
           </div>
        </div>
      </section>

      {/* --- CALL TO ACTION FOOTER --- */}
      <section className="bg-[#8A1538] py-20 lg:py-32 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://images.unsplash.com/photo-1626233486392-4f33fd2993cf?q=80&w=2000&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="max-w-[1280px] mx-auto px-6 relative z-10 text-center">
          <h2 className="text-white text-[36px] lg:text-[56px] font-black leading-tight mb-6">Siap Untuk Perjalanan<br/>Selanjutnya?</h2>
          <p className="text-white/80 font-medium text-[16px] lg:text-[20px] max-w-xl mx-auto mb-10">Amankan kursi Anda sekarang dan nikmati layanan kelas satu bersama ExitByMisykat.</p>
          <Link to="/jadwal-bus" className="inline-block bg-white text-[#8A1538] hover:bg-[#D4AF37] hover:text-white transition-all px-10 py-5 rounded-full font-bold text-[18px] shadow-2xl hover:scale-105">
            Booking Seat Cepat
          </Link>
        </div>
      </section>

      {/* --- MOBILE BOTTOM NAVIGATION --- REMOVED (Navbar component handles it) */}
    </div>
  );
};

export default Home;