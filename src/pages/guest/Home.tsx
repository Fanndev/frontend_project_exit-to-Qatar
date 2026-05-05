
import { useState, useRef } from "react";

import { Dialog, DialogContent } from "../../components/ui/dialog";
import Navigation from "../../components/guest/Navigation";
import { Link } from "react-router-dom";
import { Building2, Bus, ChevronLeft, ChevronRight, ImageIcon, Palmtree, Star, Ticket, Type, Plus } from "lucide-react";
import React from "react";

const Home: React.FC = () => {
  const features = [
    {
      id: "visa",
      icon: <Ticket size={24} />,
      title: "Free Visa\n30 Hari",
      description: "Kemudahan administrasi tanpa biaya tambahan. Proses visa 100% dibantu oleh tim profesional kami.",
      subFeatures: [
        {
          title: "Bantuan Profesional",
          description: "Proses visa 100% dibantu oleh tim profesional kami dari awal hingga selesai.",
          image: "https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Masa Berlaku 30 Hari",
          description: "Visa kunjungan berlaku selama 30 hari penuh di Qatar, memberi Anda waktu cukup untuk eksplorasi.",
          image: "https://images.unsplash.com/photo-1557333610-90ee4a951ecf?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Tanpa Biaya Tersembunyi",
          description: "Semua biaya sudah termasuk dalam paket. Tidak ada biaya tambahan yang mendadak.",
          image: "https://images.unsplash.com/photo-1585829365294-bb7c63b3ecda?q=80&w=800&auto=format&fit=crop"
        }
      ]
    },
    {
      id: "bus",
      icon: <Bus size={24} />,
      title: "Hanya\nNaik Bus",
      description: "Perjalanan darat premium dengan fasilitas lengkap. Bus Luxury Coach dengan kursi yang lega dan empuk.",
      subFeatures: [
        {
          title: "Luxury Coach",
          description: "Bus dengan kursi yang lega, empuk, dan sandaran yang nyaman untuk perjalanan jauh.",
          image: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Fasilitas Premium",
          description: "Dilengkapi AC dingin, sistem hiburan, serta snack dan minuman gratis selama perjalanan.",
          image: "https://images.unsplash.com/photo-1570125909232-eb263c188f7e?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Driver Berpengalaman",
          description: "Driver profesional yang sangat berpengalaman di jalur lintas negara Arab.",
          image: "https://images.unsplash.com/photo-1494515843206-f3117d3f51b7?q=80&w=800&auto=format&fit=crop"
        }
      ]
    },
    {
      id: "hotel",
      icon: <Building2 size={24} />,
      title: "Hotel\nStrategis",
      description: "Istirahat nyaman di pusat keramaian kota. Hotel bintang 4 yang terletak di pusat kota Doha.",
      subFeatures: [
        {
          title: "Bintang 4 Doha",
          description: "Menginap di hotel pilihan bintang 4 dengan standar internasional di jantung kota Doha.",
          image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Lokasi Strategis",
          description: "Dekat dengan akses transportasi umum, metro station, dan pusat perbelanjaan utama.",
          image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Fasilitas Modern",
          description: "Kamar luas dengan fasilitas lengkap dan sarapan lezat setiap pagi.",
          image: "https://images.unsplash.com/photo-1540518614846-7eded433c457?q=80&w=800&auto=format&fit=crop"
        }
      ]
    },
    {
      id: "itinerary",
      icon: <Palmtree size={24} />,
      title: "Itinerary\nLiburan",
      description: "Jadwal perjalanan yang seru dan berkesan. Mengunjungi destinasi ikonik di Qatar.",
      subFeatures: [
        {
          title: "Destinasi Ikonik",
          description: "Mengunjungi Museum of Islamic Art dan berfoto di Doha Corniche yang menawan.",
          image: "https://images.unsplash.com/photo-1517544845501-bb7810f64d76?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Souq Waqif",
          description: "Eksplorasi pasar tradisional yang penuh budaya dan sejarah Qatar.",
          image: "https://images.unsplash.com/photo-1578891122841-3950d6f26487?q=80&w=800&auto=format&fit=crop"
        },
        {
          title: "Waktu Fleksibel",
          description: "Tersedia waktu bebas untuk belanja oleh-oleh atau eksplorasi pribadi.",
          image: "https://images.unsplash.com/photo-1578894381163-e72c17f3d45e?q=80&w=800&auto=format&fit=crop"
        }
      ]
    },
  ];


  const [selectedFeature, setSelectedFeature] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = scrollRef.current.offsetWidth * 0.8;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (scrollRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      scrollRef.current.scrollLeft += e.deltaY;
    }
  };

  // Drag to scroll logic
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
  };

  const handleMouseLeave = () => setIsDragging(false);
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 2; // scroll-speed
    scrollRef.current.scrollLeft = scrollLeft - walk;
  };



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
        <div className="max-w-xl lg:max-w-4xl mx-auto lg:text-center" />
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

        <div className="mt-20 lg:mt-32">
          <div className="text-center mb-12">
            <span className="bg-[#8B1E3F]/10 text-[#8B1E3F] text-sm font-bold px-5 py-2 rounded-full uppercase tracking-widest mb-4 inline-block">
              Our Excellence
            </span>
            <h3 className="text-[28px] lg:text-[44px] font-black text-gray-900 tracking-tight leading-tight">
              Mengapa Harus Exit Bersama kami !?
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-8">
            {features.map((feature) => (
              <div
                key={feature.id}
                onClick={() => setSelectedFeature(feature)}
                className={`bg-white border p-6 lg:p-10 rounded-[32px] transition-all duration-500 group flex flex-col items-start lg:items-center lg:text-center cursor-pointer ${selectedFeature?.id === feature.id ? "border-[#8B1E3F] shadow-2xl shadow-[#8B1E3F]/10 -translate-y-2" : "border-gray-100/80 shadow-[0_8px_24px_rgba(0,0,0,0.02)] hover:shadow-xl"}`}
              >
                <div className={`w-14 h-14 lg:w-16 lg:h-16 rounded-full flex items-center justify-center mb-6 transition-all duration-500 ${selectedFeature?.id === feature.id ? "bg-[#8B1E3F] text-white scale-110" : "bg-[#F9EBEE] text-[#8B1E3F]"}`}>
                  {feature.icon}
                </div>
                <h4 className={`text-[16px] lg:text-[18px] font-bold leading-[1.3] whitespace-pre-line transition-colors ${selectedFeature?.id === feature.id ? "text-[#8B1E3F]" : "text-gray-900"}`}>
                  {feature.title}
                </h4>
              </div>
            ))}
          </div>

          {/* Sub-Feature Slide Pop-up */}
          <Dialog open={!!selectedFeature} onOpenChange={(open) => !open && setSelectedFeature(null)}>
            <DialogContent showCloseButton={false} className="p-0 max-w-[95vw] lg:max-w-4xl mx-auto border-none bg-transparent overflow-visible outline-none shadow-none">


              <div className="relative group">
                {/* Horizontal Scroll Slider */}
                <div
                  ref={scrollRef}
                  onWheel={handleWheel}
                  onMouseDown={handleMouseDown}
                  onMouseLeave={handleMouseLeave}
                  onMouseUp={handleMouseUp}
                  onMouseMove={handleMouseMove}
                  className={`flex overflow-x-auto gap-4 lg:gap-6 px-6 lg:px-10 pb-12 pt-6 no-scrollbar snap-x snap-mandatory scroll-smooth touch-pan-x w-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                >

                  {selectedFeature?.subFeatures.map((sub: any, i: number) => (
                    <div
                      key={i}
                      className="min-w-[260px] lg:min-w-[340px] flex-shrink-0 bg-white rounded-[40px] overflow-hidden shadow-2xl snap-start flex flex-col border border-gray-100 select-none"
                    >



                      <div className="h-[240px] w-full overflow-hidden">
                        <img
                          src={sub.image}
                          alt={sub.title}
                          className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
                        />
                      </div>
                      <div className="p-8 lg:p-10 flex flex-col flex-1">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-8 h-8 rounded-full bg-[#F9EBEE] flex items-center justify-center text-[#8B1E3F]">
                            <Star size={14} fill="currentColor" />
                          </div>
                          <span className="text-[10px] font-black text-[#8B1E3F] uppercase tracking-[0.2em]">Sub Keunggulan {i + 1}</span>
                        </div>
                        <h4 className="text-2xl lg:text-3xl font-black text-gray-900 mb-4 leading-tight">
                          {sub.title}
                        </h4>
                        <p className="text-[#6B7280] text-[15px] lg:text-[16px] leading-relaxed font-medium">
                          {sub.description}
                        </p>
                      </div>
                    </div>
                  ))}
                  {/* Spacer to ensure padding-right is respected and scroll can reach the end */}
                  <div className="min-w-[24px] lg:min-w-[40px] flex-shrink-0" />
                </div>


                {/* Desktop Navigation Buttons */}
                <div className="hidden lg:block">
                  <button
                    onClick={() => scroll('left')}
                    className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-6 w-12 h-12 bg-white text-[#8B1E3F] rounded-full flex items-center justify-center shadow-xl hover:scale-110 transition-all z-40 border border-gray-100"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <button
                    onClick={() => scroll('right')}
                    className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-6 w-12 h-12 bg-white text-[#8B1E3F] rounded-full flex items-center justify-center shadow-xl hover:scale-110 transition-all z-40 border border-gray-100"
                  >
                    <ChevronRight size={24} />
                  </button>
                </div>


              </div>
            </DialogContent>
          </Dialog>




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
