import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import Navigation from "../../components/guest/Navigation";
import { Timer, ListPlus, DollarSign } from "lucide-react";
import useDestinationStore from "../../stores/destinationStore";

const Home: React.FC = () => {
  const { destinations, getAllData } = useDestinationStore();

  useEffect(() => {
    getAllData();
  }, []);

  return (
    <div className="min-h-screen bg-[#8B1E3F] text-white font-sans selection:bg-white selection:text-[#8B1E3F]">
      <div className="absolute top-0 w-full z-50">
        <Navigation />
      </div>
      
      {/* Hero Section */}
      <div className="relative h-[80vh] w-full">
        <div className="absolute inset-0">
          <img 
            src="/assets/doha_skyline.png" 
            alt="Doha Skyline" 
            className="w-full h-full object-cover object-bottom"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-[#8B1E3F]"></div>
        </div>
        
        <div className="relative z-10 pt-32 px-8 lg:px-12 flex flex-col h-full justify-center">
          <h1 className="text-4xl lg:text-5xl font-serif text-white mb-6 leading-tight font-medium">
            Exit Hemat,<br />
            Pengalaman Hebat.
          </h1>
          <div>
            <Link 
              to="/jadwal-bus" 
              className="inline-block px-6 py-2 border border-white/20 bg-white/5 backdrop-blur-md rounded-full text-xs font-light tracking-wide hover:bg-white/15 active:scale-[0.98] transition-all duration-300 shadow-lg shadow-black/10 text-white"
            >
              Lihat Paket Bus Sekarang
            </Link>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="px-6 lg:px-12 relative z-10 -mt-16">
        <h2 className="text-3xl font-serif text-white mb-4">Tentang Kami</h2>
        <p className="text-white text-xs leading-relaxed font-light mb-8 max-w-2xl">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida.
        </p>

        {/* Buttons Grid */}
        <div className="grid grid-cols-2 gap-3 lg:gap-4 mb-12">
          <Link to="/calculator" className="bg-[#a82d52]/40 border border-white/20 rounded-xl p-4 flex items-center gap-3 hover:bg-[#a82d52]/60 transition-colors backdrop-blur-sm">
            <Timer size={22} className="text-white" strokeWidth={1.5} />
            <span className="text-xs lg:text-sm font-medium leading-tight text-white">Kalkulator<br />Waktu</span>
          </Link>
          <Link to="/fasilitas" className="bg-[#a82d52]/40 border border-white/20 rounded-xl p-4 flex items-center gap-3 hover:bg-[#a82d52]/60 transition-colors backdrop-blur-sm">
            <ListPlus size={22} className="text-white" strokeWidth={1.5} />
            <span className="text-xs lg:text-sm font-medium leading-tight text-white">Lihat<br />Fasilitas</span>
          </Link>
          <Link to="/daftar-visa" className="bg-[#a82d52]/40 border border-white/20 rounded-xl p-4 flex items-center gap-3 hover:bg-[#a82d52]/60 transition-colors backdrop-blur-sm">
            <DollarSign size={22} className="text-white" strokeWidth={1.5} />
            <span className="text-xs lg:text-sm font-medium leading-tight text-white">Buat Visa<br />Only</span>
          </Link>
          <Link to="/ulasan" className="bg-[#a82d52]/40 border border-white/20 rounded-xl p-4 flex items-center gap-3 hover:bg-[#a82d52]/60 transition-colors backdrop-blur-sm">
            <DollarSign size={22} className="text-white" strokeWidth={1.5} />
            <span className="text-xs lg:text-sm font-medium leading-tight text-white">Tinggalkan<br />Ulasan</span>
          </Link>
        </div>

        {/* Arched Cards Carousel Grid */}
        <div className="flex overflow-x-auto gap-4 pb-8 mb-12 no-scrollbar snap-x snap-mandatory scroll-smooth">
          {destinations && destinations.length > 0 ? (
            destinations.map((dest) => (
              <div 
                key={dest.id}
                className="min-w-[180px] sm:min-w-[220px] flex-shrink-0 snap-center rounded-t-full overflow-hidden relative group cursor-pointer border border-white/10 h-64 sm:h-72"
              >
                <img 
                  src={dest.image} 
                  alt={dest.name} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#8B1E3F]/20 to-[#8B1E3F]/95 flex flex-col justify-end p-4 text-center">
                  <h3 className="text-white font-serif text-base sm:text-lg leading-none mb-1">{dest.name}</h3>
                  <span className="text-white/80 text-[10px] uppercase tracking-wider">Discover</span>
                </div>
              </div>
            ))
          ) : (
            // Fallback skeleton cards if data is empty or loading
            [1, 2, 3].map((num) => (
              <div 
                key={num}
                className="min-w-[180px] sm:min-w-[220px] flex-shrink-0 snap-center rounded-t-full overflow-hidden relative border border-white/10 h-64 sm:h-72 bg-white/5 animate-pulse"
              />
            ))
          )}
        </div>

        <p className="text-white text-xs mb-16 leading-relaxed font-light text-center max-w-2xl mx-auto">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis.
        </p>

        {/* Footer */}
        <div className="text-center pb-12">
          <h2 className="text-3xl font-serif text-[#F3C57B] mb-6 tracking-wide">Misykat</h2>
          <div className="flex justify-center items-center gap-3 text-[11px] text-white font-light">
            <Link to="/kontak" className="hover:text-white transition-colors">Hubungi Kami</Link>
            <span>|</span>
            <Link to="/faq" className="hover:text-white transition-colors">FAQ</Link>
            <span>|</span>
            <Link to="/legal" className="hover:text-white transition-colors">Informasi Legal</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
