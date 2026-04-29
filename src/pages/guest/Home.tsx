import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Home as HomeIcon,
  Calendar,
  Compass,
  MessageCircle,
  Ticket,
  Bus,
  Building2,
  Palmtree,
  Star,
} from "lucide-react";

const Home: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);

  // Handle scroll for desktop sticky navbar
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#fdfdfd] font-sans overflow-x-hidden selection:bg-[#8B1E3F] selection:text-white pb-28 lg:pb-0">
      {/* --- DESKTOP NAVIGATION --- */}
      <nav
        className={`hidden lg:flex fixed top-0 w-full z-50 transition-all duration-300 ease-in-out ${
          isScrolled
            ? "bg-white/90 backdrop-blur-md shadow-sm py-4"
            : "bg-transparent py-6"
        }`}
      >
        <div className="max-w-[1280px] w-full mx-auto px-8 flex justify-between items-center">
          <div className="w-[30%]">
            <Link
              to="/"
              className={`text-2xl font-bold tracking-tight ${isScrolled ? "text-[#8B1E3F]" : "text-white"}`}
            >
              ExitByMisykat
            </Link>
          </div>

          <div className="flex-1 flex justify-center items-center space-x-10">
            <Link
              to="/"
              className={`text-[15px] font-bold transition-all hover:!no-underline ${isScrolled ? "text-[#8B1E3F]" : "text-white drop-shadow-md"}`}
            >
              Beranda
            </Link>
            <Link
              to="/jadwal-bus"
              className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}
            >
              Jadwal Bus
            </Link>
            <Link
              to="/destinasi"
              className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}
            >
              Destinasi
            </Link>
            <a
              href="#tentang"
              className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}
            >
              Tentang
            </a>
            <Link
              to="/kontak"
              className={`text-[15px] font-medium transition-all hover:!no-underline ${isScrolled ? "text-gray-600 hover:text-[#8B1E3F]" : "text-white/90 hover:text-white hover:drop-shadow-md"}`}
            >
              Kontak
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

      {/* --- HERO SECTION --- */}
      <section className="relative w-full rounded-b-[48px] lg:rounded-b-[0px] bg-[#8B1E3F] lg:min-h-screen lg:flex lg:items-center">
        {/* Mobile Status Bar area padding */}
        <div className="pt-20 px-8 pb-64 lg:hidden">
          <h1 className="text-white text-[18px] font-bold tracking-tight mb-10">
            ExitByMisykat
          </h1>

          <h2 className="text-white text-[44px] leading-[1.1] font-medium font-sans tracking-[-0.03em] z-10 relative">
            Exit <span className="font-extrabold">Hemat,</span>
            <br />
            Pengalaman <span className="font-extrabold">Hebat.</span>
          </h2>
        </div>

        {/* Desktop Layout Container */}
        <div className="hidden lg:flex max-w-[1280px] mx-auto w-full px-8 flex-col lg:flex-row items-center justify-between z-10">
          <div className="lg:w-1/2 pt-24 pb-12">
            <h2 className="text-white text-6xl leading-[1.1] tracking-tight mb-8">
              Exit <span className="font-bold">Hemat,</span>
              <br />
              Pengalaman <span className="font-bold">Hebat.</span>
            </h2>
            <p className="text-white/80 text-lg max-w-md mb-10 leading-relaxed font-light">
              Perjalanan bus premium ke Qatar dengan itinerary singkat, praktis,
              dan pengalaman terbaik.
            </p>
            <Link to="/jadwal-bus">
              <button className="bg-white text-[#8B1E3F] px-8 py-4 rounded-full font-bold text-lg hover:bg-gray-100 hover:scale-[1.03] transition-all duration-300 shadow-xl shadow-black/10">
                Lihat Paket Bus Sekarang
              </button>
            </Link>
          </div>

          <div className="lg:w-1/2 relative h-full flex justify-end">
            {/* Using local asset for desktop */}
            <img
              src="/assets/bus1.png"
              alt="Premium Red Bus"
              className="w-full max-w-[120%] object-cover drop-shadow-2xl translate-x-12 translate-y-12 scale-[1.1]"
            />
          </div>
        </div>

        {/* Mobile Bus Image (Overlaying) */}
        <div className="lg:hidden absolute bottom-0 translate-y-[25%] -right-4 w-[105%] pointer-events-none flex justify-end">
          <img
            src="/assets/bus1.png"
            alt="Red Bus"
            className="w-[100%] h-auto object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.3)] shadow-black/20"
          />
        </div>
      </section>

      {/* --- CONTENT SECTION --- */}
      <section className="relative px-6 mt-36 lg:mt-0 pt-12 pb-20 lg:pt-32 lg:pb-48 max-w-[1280px] mx-auto w-full lg:px-8">
        <div className="max-w-xl lg:max-w-4xl mx-auto lg:text-center">
          <h3 className="text-[22px] lg:text-4xl font-extrabold text-gray-900 mb-6 lg:mb-8 tracking-tight">
            Tentang kami
          </h3>
          <p className="text-[#6B7280] font-medium text-[16px] leading-[1.7] mb-10 lg:mb-16 lg:text-xl lg:leading-[1.8] max-w-3xl mx-auto">
            Exit by Misykat membantu WNI yang sedang menunggu visa Indonesia
            dengan perjalanan bus premium ke Qatar, hotel strategis, dan
            itinerary singkat yang praktis serta nyaman.
          </p>

          {/* Mobile CTA (Hidden on Desktop since hero has it) */}
          <Link to="/jadwal-bus">
            <button className="lg:hidden w-full bg-[#8B1E3F] hover:bg-[#7a1a36] active:scale-[0.98] transition-all duration-200 text-white font-bold py-4 rounded-full text-[15px] shadow-[0_8px_16px_-6px_rgba(139,30,63,0.4)]">
              Lihat Paket Bus Sekarang
            </button>
          </Link>

          {/* --- FEATURE CARDS --- */}
          <div className="grid grid-cols-2 gap-4 mt-12 lg:grid-cols-4 lg:gap-8 lg:mt-20">
            {[
              {
                icon: <Ticket className="text-[#8B1E3F]" size={24} />,
                title: "Free Visa\n30 Hari",
              },
              {
                icon: <Bus className="text-[#8B1E3F]" size={24} />,
                title: "Hanya\nNaik Bus",
              },
              {
                icon: <Building2 className="text-[#8B1E3F]" size={24} />,
                title: "Hotel\nStrategis",
              },
              {
                icon: <Palmtree className="text-[#8B1E3F]" size={24} />,
                title: "Itinerary\nLiburan",
              },
            ].map((feature, idx) => (
              <div
                key={idx}
                className="bg-white border border-gray-100/80 p-6 lg:p-10 rounded-[32px] shadow-[0_8px_24px_rgba(0,0,0,0.02)] hover:shadow-2xl hover:-translate-y-2 hover:border-[#8B1E3F]/10 transition-all duration-500 group flex flex-col items-start lg:items-center lg:text-center cursor-default"
              >
                <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-full bg-[#F9EBEE] flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
                  {feature.icon}
                </div>
                <h4 className="text-[16px] lg:text-[18px] font-bold text-gray-900 leading-[1.3] whitespace-pre-line">
                  {feature.title}
                </h4>
              </div>
            ))}
          </div>

          {/* --- TESTIMONIALS SECTION --- */}
          <div className="mt-20 lg:mt-40 lg:text-left">
            <h3 className="text-[22px] lg:text-4xl font-extrabold text-gray-900 mb-8 lg:mb-12 tracking-tight lg:text-center">
              Apa Kata Mereka
            </h3>
            <div className="flex overflow-x-auto gap-6 pb-10 -mx-6 px-6 no-scrollbar snap-x scroll-smooth lg:grid lg:grid-cols-2 lg:overflow-visible lg:mx-0 lg:px-0 lg:gap-10">
              {[
                {
                  name: "Siti Rahayu",
                  rating: "5.0",
                  image:
                    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop",
                  text: "Pengalaman yang luar biasa! Busnya sangat nyaman dan proses visanya mudah. Jalan-jalan di Qatar sangat menyenangkan.",
                },
                {
                  name: "Ahmad Subarjo",
                  rating: "5.0",
                  image:
                    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop",
                  text: "Sangat terbantu dengan layanan ini. Hotelnya benar-benar strategis di pusat kota. Recomended untuk yang lagi nunggu visa!",
                },
              ].map((testi, idx) => (
                <div
                  key={idx}
                  className="min-w-[310px] lg:min-w-0 bg-white border border-gray-100 p-8 lg:p-10 rounded-[32px] shadow-[0_8px_30px_rgba(0,0,0,0.03)] snap-start hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex items-center gap-5 mb-6">
                    <img
                      src={testi.image}
                      alt={testi.name}
                      className="w-16 h-16 rounded-full object-cover ring-4 ring-[#F9EBEE]"
                    />
                    <div>
                      <h5 className="text-[18px] font-bold text-gray-900 leading-none mb-2">
                        {testi.name}
                      </h5>
                      <div className="flex items-center gap-1">
                        <div className="flex text-yellow-500">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={16} fill="currentColor" />
                          ))}
                        </div>
                        <span className="text-[14px] font-bold text-gray-400 ml-2">
                          {testi.rating}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-[#6B7280] text-[16px] leading-[1.7] italic font-medium">
                    &quot;{testi.text}&quot;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* --- MOBILE BOTTOM NAVIGATION --- */}
      <nav className="lg:hidden fixed bottom-0 w-full bg-white z-50 border-t border-gray-200">
        <div className="flex justify-around items-center pt-3 pb-8 px-2 max-w-md mx-auto">
          {/* Beranda */}
          <Link
            to="/"
            className="flex flex-col items-center justify-center w-[72px] gap-1 transition-all duration-200 cursor-pointer"
          >
            <HomeIcon size={24} className="text-[#8B1E3F]" strokeWidth={1.5} />
            <span className="text-[10px] font-medium leading-none text-[#8B1E3F]">
              Beranda
            </span>
          </Link>

          {/* Jadwal Bus */}
          <Link
            to="/jadwal-bus"
            className="flex flex-col items-center justify-center w-[72px] gap-1 transition-all duration-200 cursor-pointer"
          >
            <Calendar size={24} className="text-[#9CA3AF]" strokeWidth={1.5} />
            <span className="text-[10px] font-medium leading-none text-[#9CA3AF]">
              Jadwal Bus
            </span>
          </Link>

          {/* Destinasi */}
          <Link to={"/destinasi"}>
            {" "}
            <div
              role="button"
              className="flex flex-col items-center justify-center w-[72px] gap-1 transition-all duration-200 cursor-pointer"
            >
              <Compass size={24} className="text-[#9CA3AF]" strokeWidth={1.5} />
              <span className="text-[10px] font-medium leading-none text-[#9CA3AF]">
                Destinasi
              </span>
            </div>
          </Link>

          {/* Kontak */}
          <Link to="/kontak">
            <div
              role="button"
              className="flex flex-col items-center justify-center w-[72px] gap-1 transition-all duration-200 cursor-pointer"
            >
              <MessageCircle
                size={24}
                className="text-[#9CA3AF]"
                strokeWidth={1.5}
              />
              <span className="text-[10px] font-medium leading-none text-[#9CA3AF]">
                Kontak
              </span>
            </div>
          </Link>
        </div>

        {/* iOS style home indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] bg-[#111] rounded-full"></div>
      </nav>
    </div>
  );
};

export default Home;
