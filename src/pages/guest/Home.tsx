import React from "react";
import { Link } from "react-router-dom";
import {
  Ticket,
  Bus,
  Building2,
  Palmtree,
  Star,
  ChevronRight,
} from "lucide-react";
import Navigation from "../../components/guest/Navigation";

const Home: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#fdfdfd] font-sans overflow-x-hidden selection:bg-[#8B1E3F] selection:text-white pb-28 lg:pb-0">
      <Navigation />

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
          <p className="text-[#6B7280] font-medium text-[16px] leading-[1.7] mb-6 lg:mb-8 lg:text-xl lg:leading-[1.8] max-w-3xl mx-auto">
            Exit by Misykat membantu WNI yang sedang menunggu visa Indonesia
            dengan perjalanan bus premium ke Qatar, hotel strategis, dan
            itinerary singkat yang praktis serta nyaman. Kami adalah solusi terpercaya untuk perjalanan lintas negara Anda.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Link to="/tentang-kami" className="w-full sm:w-auto">
              <button className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] active:scale-[0.98] transition-all duration-200 text-white font-bold py-4 px-10 rounded-full text-[16px] shadow-[0_8px_16px_-6px_rgba(139,30,63,0.4)] flex items-center justify-center gap-2">
                Pelajari Tentang Kami <ChevronRight size={20} />
              </button>
            </Link>
            <Link to="/jadwal-bus" className="w-full sm:w-auto">
              <button className="w-full bg-white border-2 border-[#8B1E3F] text-[#8B1E3F] hover:bg-[#F9EBEE] active:scale-[0.98] transition-all duration-200 font-bold py-4 px-10 rounded-full text-[16px] flex items-center justify-center">
                Lihat Paket Bus
              </button>
            </Link>
          </div>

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

    </div>
  );
};

export default Home;
