import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Star,
  ArrowRight,
  AlertCircle,
  Users,
  Bus,
  Headset,
  ShieldCheck,
  Newspaper,
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import useDestinationStore from "../../stores/destinationStore";
import { feedbackPreviewEnabled } from '../../features/feedback/feedbackTransport';
import { PublicTestimonials } from '../../features/feedback/PublicTestimonials';

const renderIcon = (name: string) => {
  const props = { className: "text-[#8A1538] stroke-[1.8]", size: 24 };
  switch (name) {
    case "Star":
      return <Star {...props} />;
    case "Users":
      return <Users {...props} />;
    case "Bus":
      return <Bus {...props} />;
    case "Headset":
      return <Headset {...props} />;
    case "ShieldCheck":
      return <ShieldCheck {...props} />;
    default:
      return null;
  }
};

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { destinations, getAllData, isLoading, isError } =
    useDestinationStore();

  const [dateQuery, setDateQuery] = useState("");
  const [selectedServiceType, setSelectedServiceType] = useState("full_package");

  const stats = [
    {
      id: "rating",
      iconName: "Star",
      value: "4.8",
      label: "Rating Pelanggan",
    },
    {
      id: "penumpang",
      iconName: "Users",
      value: "4.000+",
      label: "Penumpang Dilayani",
    },
    {
      id: "bus",
      iconName: "Bus",
      value: "80+",
      label: "Keberangkatan Bus",
      subtitle: "Setiap Bulan",
    },
    {
      id: "support",
      iconName: "Headset",
      value: "24/7",
      label: "Customer Support",
      subtitle: "Siap Membantu",
    },
    {
      id: "safety",
      iconName: "ShieldCheck",
      value: "100%",
      label: "Aman & Terpercaya",
      subtitle: "Perjalanan Nyaman",
    },
  ];

  useEffect(() => {
    getAllData();
  }, [getAllData]);

  return (
    <div className="bg-[#FAFAFA] font-sans overflow-x-hidden selection:bg-[#8A1538] selection:text-white pb-24 lg:pb-0">
      <Navbar activeKey="beranda" />

      {/* --- HERO SECTION --- */}
      <section className="relative w-full h-[85vh] lg:h-[90vh] flex items-center justify-center">
        {/* Background Image & Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/doha_skyline.png"
            alt="Doha Skyline"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538]/60 via-[#8A1538]/40 to-[#111111]/80 mix-blend-multiply"></div>
          <div className="absolute inset-0 bg-black/20"></div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 w-full max-w-[1280px] mx-auto px-6 lg:px-8 pt-24 lg:pt-28 flex flex-col lg:flex-row items-center">
          <div className="w-full lg:w-[60%] text-center lg:text-left">
            <span className="inline-block py-1.5 px-4 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-[12px] lg:text-[14px] font-bold uppercase tracking-[0.2em] mb-6 shadow-xl">
              PREMIUM EXIT TO QATAR
            </span>
            <h1 className="text-[40px] lg:text-[72px] font-black text-white leading-[1.1] tracking-[-0.02em] mb-6 drop-shadow-2xl">
              Exit Hemat, <br className="hidden lg:block" />
              <span
                className="text-[#8A1538]"
                style={{
                  textShadow:
                    "2px 2px 0 #fff, -2px -2px 0 #fff, 2px -2px 0 #fff, -2px 2px 0 #fff, 0 0 15px rgba(255,255,255,1), 0 0 20px rgba(255,255,255,0.8)",
                }}
              >
                Pengalaman Hebat.
              </span>
            </h1>
            <p className="text-white/90 text-[15px] lg:text-[20px] font-bold  leading-relaxed max-w-xl mx-auto lg:mx-0 mb-10 drop-shadow-lg">
              Perjalanan eksklusif dengan bus premium, itinerary efisien, dan
              fasilitator berpengalaman untuk Re-entry visa.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center lg:justify-start gap-4">
              <Link
                to="/jadwal-bus"
                className="w-full sm:w-auto bg-[#8A1538] hover:bg-[#70112d] text-center justify-center text-white px-8 py-4 rounded-full font-bold text-[16px] shadow-xl hover:shadow-yellow-900/20 active:scale-95 transition-all"
              >
                Pilih Jadwal Keberangkatan
              </Link>
              <Link
                to="/infoterkini"
                className="w-full sm:w-auto bg-white/10 hover:bg-white/20 backdrop-blur-md justify-center text-center border border-white/30 text-white px-8 py-4 rounded-full font-bold text-[16px] transition-all"
              >
                Informasi Terkini
              </Link>
              <Link
                to="/calculator"
                className="w-full sm:w-auto bg-[#8A1538]/90 hover:bg-[#8A1538] backdrop-blur-md justify-center text-center border border-rose-400/40 text-white px-8 py-4 rounded-full font-bold text-[16px] shadow-lg transition-all"
              >
                Cek In Bus Online
              </Link>
            </div>
          </div>

          {/* Decorative Glass Element on Desktop */}
          <div className="hidden lg:block w-[40%] pl-12">
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[32px] p-8 shadow-2xl relative">
              <div className="absolute -top-6 -right-6 w-24 h-24 bg-[#D4AF37]/30 blur-2xl rounded-full"></div>
              <h3 className="text-white font-bold text-xl mb-6 drop-shadow">
                Booking Cepat
              </h3>

              <div className="space-y-4 relative z-10">
                <div className="bg-white/10 hover:bg-white/15 transition-colors rounded-xl p-3 flex items-center gap-4 cursor-text">
                  <Calendar className="text-[#D4AF37] shrink-0" size={24} />
                  <div className="text-left flex-1">
                    <p className="text-white/60 text-[12px] font-semibold uppercase mb-1">
                      Pilih Tanggal
                    </p>
                    <input
                      type="date"
                      value={dateQuery}
                      onChange={(e) => setDateQuery(e.target.value)}
                      className="bg-transparent border-none outline-none text-white font-bold w-full p-0 [color-scheme:dark]"
                    />
                  </div>
                </div>
                <div className="bg-white/10 hover:bg-white/15 transition-colors rounded-xl p-3 flex items-center gap-4 cursor-text">
                  <MapPin className="text-[#D4AF37] shrink-0" size={24} />
                  <div className="text-left flex-1">
                    <p className="text-white/60 text-[12px] font-semibold uppercase mb-1">
                      Pilih Layanan
                    </p>
                    <select
                      value={selectedServiceType}
                      onChange={(e) => setSelectedServiceType(e.target.value)}
                      className="bg-transparent border-none outline-none text-white font-bold w-full p-0 focus:ring-0 [&>option]:text-gray-900"
                    >
                      <option value="full_package" className="text-gray-900">
                        Exit to Qatar
                      </option>
                      <option value="visa_only" className="text-gray-900">
                        Visa Only
                      </option>
                    </select>
                  </div>
                </div>
                <Link
                  to={`/jadwal-bus?tab=${selectedServiceType}${dateQuery ? `&search=${encodeURIComponent(dateQuery)}` : ""}`}
                  className="w-full block text-center bg-white text-[#8A1538] font-bold py-4 rounded-xl mt-2 hover:bg-gray-100 transition-colors shadow-lg"
                >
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
        <div className="max-w-[1100px] mx-auto px-6">
          <div className="bg-white rounded-[24px] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] border-2 border-[#8A1538] p-8 grid grid-cols-2 md:grid-cols-5 gap-y-8 md:gap-y-0 md:divide-x divide-gray-100">
            {stats.map((stat, index) => (
              <div
                key={stat.id}
                className={`text-center flex flex-col items-center justify-between min-h-[160px] px-2 ${
                  index === 4 ? "col-span-2 md:col-span-1" : ""
                }`}
              >
                {/* Icon Container */}
                <div className="w-14 h-14 rounded-full bg-[#8A1538]/5 border border-[#8A1538]/10 flex items-center justify-center mb-3">
                  {renderIcon(stat.iconName)}
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col justify-center">
                  <h4 className="text-[28px] font-black text-[#8A1538] leading-none mb-1">
                    {stat.value}
                  </h4>
                  <p className="text-[13px] text-gray-800 font-bold leading-snug">
                    {stat.label}
                  </p>
                </div>

                {/* Bottom Decoration */}
                <div className="mt-3 min-h-[24px] flex items-center justify-center">
                  {stat.id === "rating" && (
                    <div className="flex gap-0.5 text-yellow-500">
                      <span className="text-xs">★</span>
                      <span className="text-xs">★</span>
                      <span className="text-xs">★</span>
                      <span className="text-xs">★</span>
                      <span className="text-xs">★</span>
                    </div>
                  )}

                  {stat.id === "penumpang" && (
                    <div className="flex -space-x-1.5 overflow-hidden">
                      <img
                        className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=64&h=64&q=80"
                        alt="Avatar 1"
                      />
                      <img
                        className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                        src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=64&h=64&q=80"
                        alt="Avatar 2"
                      />
                      <img
                        className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                        src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=64&h=64&q=80"
                        alt="Avatar 3"
                      />
                      <img
                        className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                        src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=64&h=64&q=80"
                        alt="Avatar 4"
                      />
                      <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-gray-100 ring-2 ring-white text-[10px] font-bold text-gray-500">
                        +
                      </span>
                    </div>
                  )}

                  {stat.subtitle && (
                    <span className="text-[11px] text-gray-400 font-semibold tracking-wide">
                      {stat.subtitle}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- DESTINATION PREVIEW (CAROUSEL) --- */}
      <section className="py-16 lg:py-24 bg-[#FAFAFA]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h4 className="text-[#8A1538] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2">
                Update 24 jam
              </h4>
              <h2 className="text-[32px] lg:text-[44px] font-black text-[#111] leading-tight">
                Informasi Terkini <span className="text-[#8A1538]">Qatar</span>
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <Link
                to="/infoterkini"
                className="hidden sm:flex items-center gap-2 text-[#8A1538] font-bold hover:gap-4 transition-all mr-2"
              >
                Lihat Semua <ArrowRight size={20} />
              </Link>
            </div>
          </div>

          {/* Grid Container */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {isLoading ? (
              // Loading State (Skeletons)
              [1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="w-full aspect-[4/5] rounded-[32px] bg-gray-200/50 animate-pulse"
                ></div>
              ))
            ) : isError ? (
              // Error State
              <div className="w-full py-12 text-center bg-white border border-gray-100/60 rounded-[32px] shadow-sm flex flex-col items-center justify-center min-h-[250px] px-6">
                <AlertCircle
                  className="text-[#8A1538] mb-3 animate-bounce"
                  size={32}
                />
                <p className="text-[#8A1538] font-bold text-[16px] mb-1">
                  Gagal memuat data destinasi
                </p>
                <p className="text-gray-400 text-sm">
                  Silakan segarkan halaman atau coba lagi nanti.
                </p>
              </div>
            ) : destinations.length === 0 ? (
              // Informative Empty State
              <div className="w-full py-16 text-center bg-white border-2 border-[#8A1538] rounded-[32px] shadow-sm flex flex-col items-center justify-center min-h-[300px] px-8">
                <div className="w-16 h-16 bg-[#8A1538]/5 rounded-full flex items-center justify-center text-[#8A1538] mb-6 border border-[#8A1538]/10">
                  <Newspaper size={28} className="stroke-[1.8]" />
                </div>
                <h4 className="text-[#111] font-bold text-[20px] mb-3">
                  Belum Ada Informasi Terkini
                </h4>
                <p className="text-gray-500 text-[14px] max-w-2xl mx-auto leading-relaxed">
                  Saat ini kami sedang menyiapkan informasi dan update terbaru
                  seputar perjalanan, kebijakan, dan destinasi terbaik di Qatar
                  untuk Anda. Silakan hubungi tim kami melalui WhatsApp untuk
                  informasi lebih lanjut.
                </p>
              </div>
            ) : (
              destinations.slice(0, 3).map((dest) => (
                <div
                  key={dest.id}
                  onClick={() => navigate(`/infoterkini/${dest.id}`)}
                  className="w-full aspect-[4/5] group relative rounded-[32px] overflow-hidden cursor-pointer shadow-xl transition-all duration-300 hover:shadow-2xl"
                >
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors z-10"></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent z-10"></div>
                  <img
                    src={dest.image}
                    alt={dest.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />

                  {/* Badges on Top */}
                  <div className="absolute top-6 left-6 z-20 flex gap-2">
                    <div className="bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm">
                      <span className="text-[#8A1538] font-bold text-[10px] uppercase tracking-wider">
                        {dest.category_display || "Informasi"}
                      </span>
                    </div>
                  </div>

                  <div className="absolute bottom-6 left-6 right-6 z-20">
                    <div className="flex items-center gap-1.5 text-[#D4AF37] mb-2">
                      <MapPin size={16} />
                      <span className="text-[12px] font-bold uppercase tracking-wider">
                        {dest.location || "Qatar"}
                      </span>
                    </div>
                    <h3 className="text-white text-[24px] font-black leading-tight line-clamp-2 drop-shadow-md">
                      {dest.title}
                    </h3>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            to="/infoterkini"
            className="sm:hidden w-full mt-4 border-2 border-[#8A1538] text-[#8A1538] font-bold py-4 rounded-full flex justify-center items-center gap-2"
          >
            Lihat Semua Informasi Terkini <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* --- SERVICES SECTION --- */}
      <section className="py-16 lg:py-24 bg-[#FAFAFA]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <h4 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2">
              Layanan Kami
            </h4>
            <h2 className="text-[5.8vw] sm:text-[32px] lg:text-[44px] font-black text-[#111] leading-tight whitespace-nowrap">
              Pilih Cara Perjalanan Anda
            </h2>
            <p className="text-gray-500 text-[15px] lg:text-[17px] font-medium max-w-xl mx-auto mt-4">
              Kami menyediakan dua opsi layanan terbaik untuk memfasilitasi
              kebutuhan Exit Visa Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-[1000px] mx-auto">
            {/* Service 1: Full Paket */}
            <div className="bg-white rounded-[32px] p-8 lg:p-10 border border-gray-100/80 shadow-[0_15px_40px_-15px_rgba(0,0,0,0.05)] flex flex-col justify-between hover:shadow-[0_20px_50px_-15px_rgba(138,21,56,0.08)] transition-all duration-300 group">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#8A1538]/10 text-[#8A1538] flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-8 h-8"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect
                      x="2"
                      y="3"
                      width="20"
                      height="14"
                      rx="2"
                      ry="2"
                    ></rect>
                    <line x1="8" y1="21" x2="16" y2="21"></line>
                    <line x1="12" y1="17" x2="12" y2="21"></line>
                  </svg>
                </div>
                <h3 className="text-[24px] font-black text-[#111] mb-4">
                  Exit To Qatar (Bus & Visa)
                </h3>
                <p className="text-gray-500 font-medium text-[15px] leading-relaxed mb-8">
                  Nikmati perjalanan Exit Qatar yang praktis dan nyaman dalam
                  satu paket lengkap. Sudah termasuk bus premium pulang-pergi,
                  pengurusan Visa Umroh resmi, akomodasi hotel, konsumsi makanan
                  Indonesia, city tour Doha, serta pendampingan tim profesional
                  dari awal hingga perjalanan selesai.
                </p>
              </div>
              <Link
                to="/jadwal-bus"
                className="w-full text-center block bg-[#8A1538] hover:bg-[#7a1a36] text-white font-bold py-4 rounded-full text-[15px] shadow-lg shadow-[#8A1538]/10 active:scale-[0.98] transition-all"
              >
                Pilih Jadwal & Booking
              </Link>
            </div>

            {/* Service 2: Visa Only */}
            <div className="bg-white rounded-[32px] p-8 lg:p-10 border border-gray-100/80 shadow-[0_15px_40px_-15px_rgba(0,0,0,0.05)] flex flex-col justify-between hover:shadow-[0_20px_50px_-15px_rgba(138,21,56,0.08)] transition-all duration-300 group">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/10 text-[#D4AF37] flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-8 h-8"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                    <polyline points="10 9 9 9 8 9"></polyline>
                  </svg>
                </div>
                <h3 className="text-[24px] font-black text-[#111] mb-4">
                  Pengurusan Visa Only (85 Hari)
                </h3>
                <p className="text-gray-500 font-medium text-[15px] leading-relaxed mb-8">
                  Solusi tepat bagi Anda yang sudah memiliki tiket sendiri dan
                  hanya membutuhkan pengurusan Visa Umroh. Proses aman, dan
                  transparan hingga visa resmi terbit tanpa ribet.
                </p>
              </div>
              <Link
                to="/jadwal-bus?tab=visa_only"
                className="w-full text-center block bg-[#D4AF37] hover:bg-[#c49f30] text-white font-bold py-4 rounded-full text-[15px] shadow-lg shadow-[#D4AF37]/10 active:scale-[0.98] transition-all"
              >
                Daftar Visa Only
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --- TESTIMONIALS (Clean Design) --- */}
      {feedbackPreviewEnabled() ? <PublicTestimonials /> : <>
      <section className="py-16 lg:py-24 bg-[#FDFBF7]">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <h4 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 text-center lg:text-left">
            Testimoni
          </h4>
          <h2 className="text-[32px] lg:text-[44px] font-black text-[#8A1538] leading-tight mb-12 text-center lg:text-left">
            Cerita Perjalanan Mereka
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                name: "Dini Maharani",
                role: "Nunggu Visa Extension",
                image: "/assets/dini_maharani.jpeg",
                text: "Pengalaman yang luar biasa! Busnya sangat nyaman dan proses visanya mudah. Jalan-jalan di Qatar terasa mewah dengan fasilitator yang ramah.",
              },
              {
                name: "Muhammad Rizaldi",
                role: "Traveller",
                image: "/assets/muhammad_rizaldi.jpeg",
                text: "Sangat terbantu dengan layanan Exit By Misykat. Hotelnya benar-benar strategis di pusat kota. Recomended pol buat yang butuh exit!",
              },
              {
                name: "Ahmad Wijani",
                role: "Nunggu Visa Baru",
                image: "/assets/ahmad_wijani.jpeg",
                text: "Awalnya mikir bakal capek, ternyata malah seru banget hitung-hitung liburan. Makanan yang disediain juga enak dan pas di lidah.",
              },
            ].map((testi, idx) => (
              <div
                key={idx}
                className="bg-white p-8 rounded-[32px] shadow-[0_15px_30px_rgba(0,0,0,0.02)] border border-gray-50 flex flex-col justify-between hover:-translate-y-2 transition-transform duration-300 cursor-default"
              >
                <div>
                  <div className="flex gap-1 text-[#D4AF37] mb-6">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star key={i} size={16} fill="currentColor" />
                    ))}
                  </div>
                  <p className="text-gray-600 font-medium text-[15px] leading-relaxed italic mb-8">
                    &quot;{testi.text}&quot;
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <img
                    src={testi.image}
                    alt={testi.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <h5 className="font-bold text-[#111] leading-none mb-1.5">
                      {testi.name}
                    </h5>
                    <span className="text-[12px] font-medium text-gray-400">
                      {testi.role}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- CALL TO ACTION FOOTER --- */}
      </>}
      <section className="bg-[#8A1538] py-20 lg:py-32 relative overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 z-0 flex items-center justify-center opacity-10">
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="Logo Watermark"
            className="w-auto h-[80%] object-contain pointer-events-none"
          />
        </div>
        <div className="max-w-[1280px] mx-auto px-6 relative z-10 text-center">
          <h2 className="text-white text-[36px] lg:text-[56px] font-black leading-tight mb-6">
            Siap Untuk Perjalanan
            <br />
            Selanjutnya?
          </h2>
          <p className="text-white/80 font-medium text-[16px] lg:text-[20px] max-w-xl mx-auto mb-10">
            Amankan kursi Anda sekarang dan nikmati layanan kelas satu bersama
            ExitByMisykat.
          </p>
          <Link
            to="/jadwal-bus"
            className="inline-block bg-white text-[#8A1538] hover:bg-[#D4AF37] hover:text-white transition-all px-10 py-5 rounded-full font-bold text-[18px] shadow-2xl hover:scale-105"
          >
            Booking Seat Cepat
          </Link>
        </div>
      </section>

      {/* --- MOBILE BOTTOM NAVIGATION --- REMOVED (Navbar component handles it) */}
    </div>
  );
};

export default Home;
