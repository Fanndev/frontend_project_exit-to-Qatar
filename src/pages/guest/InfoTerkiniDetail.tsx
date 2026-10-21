import React, { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  MapPin,
  Clock,
  ExternalLink,
  Newspaper,
  Loader2,
  AlertCircle,
  Star
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import useDestinationStore from "../../stores/destinationStore";

const InfoTerkiniDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedDestination, getDetailData, isLoading, isError } = useDestinationStore();

  useEffect(() => {
    if (id) {
      getDetailData(Number(id));
    }
  }, [id, getDetailData]);

  return (
    <div className="min-h-[100dvh] bg-[#F5F5F7] font-sans flex flex-col pb-32 lg:pb-24 selection:bg-[#8A1538] selection:text-white">
      <Navbar activeKey="info terkini" />

      {/* Hero Header with Back Button */}
      <section className="relative w-full pt-28 pb-16 lg:pt-36 lg:pb-24 bg-[#8A1538] rounded-b-[48px] lg:rounded-b-[64px] overflow-hidden shadow-2xl shadow-[#8A1538]/20">
        <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.07]">
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="Logo Watermark"
            className="w-auto h-[80%] object-contain pointer-events-none"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#6b0f2a] via-[#8A1538] to-[#a31d45] z-0" />
        
        <div className="max-w-[800px] mx-auto px-6 relative z-10">
          <button
            onClick={() => navigate("/infoterkini")}
            className="inline-flex items-center gap-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full font-bold text-xs uppercase tracking-wider transition-all mb-8 backdrop-blur-sm"
          >
            <ChevronLeft size={16} /> Kembali ke List
          </button>

          {isLoading ? (
            <div className="h-20 flex items-center">
              <Loader2 className="animate-spin text-white/55" size={32} />
            </div>
          ) : isError || !selectedDestination ? (
            <h1 className="text-white text-2xl font-black">Informasi Tidak Ditemukan</h1>
          ) : (
            <div className="space-y-4">
              <span className={`inline-block text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${
                selectedDestination.category === "saudi"
                  ? "bg-amber-500/20 text-amber-200 border border-amber-500/30"
                  : selectedDestination.category === "terkini"
                  ? "bg-blue-500/20 text-blue-200 border border-blue-500/30"
                  : "bg-white/10 text-white border border-white/20"
              }`}>
                {selectedDestination.category_display || "Informasi"}
              </span>
              <h1 className="text-[28px] lg:text-[40px] font-black text-white leading-tight drop-shadow-md">
                {selectedDestination.title}
              </h1>
              
              <div className="flex flex-wrap items-center gap-4 text-white/60 text-xs font-semibold pt-2 border-t border-white/10">
                <div className="flex items-center gap-1.5">
                  <Clock size={14} />
                  <span>
                    {new Date(selectedDestination.updated_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    })}
                  </span>
                </div>
                {selectedDestination.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin size={14} />
                    <span>{selectedDestination.location}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[800px] w-full mx-auto px-6 -mt-8 relative z-20">
        {isLoading ? (
          <div className="bg-white rounded-[32px] p-8 shadow-xl border border-gray-100 flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="animate-spin text-[#8A1538] mb-3" size={32} />
            <p className="text-gray-400 text-sm">Memuat detail informasi...</p>
          </div>
        ) : isError || !selectedDestination ? (
          <div className="bg-white rounded-[32px] p-8 shadow-xl border border-gray-100 flex flex-col items-center justify-center min-h-[300px] text-center">
            <AlertCircle className="text-rose-500 mb-3" size={40} />
            <h3 className="text-lg font-black text-gray-900 mb-1">Gagal Memuat Data</h3>
            <p className="text-gray-400 text-sm mb-6">Informasi tidak ditemukan atau server bermasalah.</p>
            <button
              onClick={() => navigate("/infoterkini")}
              className="bg-[#8A1538] hover:bg-[#7a1a36] text-white font-bold px-6 py-3 rounded-full text-sm transition-all"
            >
              Kembali ke List
            </button>
          </div>
        ) : (
          <article className="bg-white rounded-[32px] p-6 lg:p-10 shadow-xl border border-gray-100/60 space-y-8 overflow-hidden">
            {/* Hero Image */}
            <div className="w-full aspect-[16/10] rounded-[24px] overflow-hidden shadow-inner bg-gray-100 relative">
              <img
                src={selectedDestination.image}
                alt={selectedDestination.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="bg-[#D4AF37] px-3 py-1 rounded-full text-white text-[10px] font-black tracking-widest uppercase flex items-center gap-1 shadow-sm">
                  <Star size={10} className="fill-white" /> Rekomendasi
                </span>
              </div>
            </div>

            {/* Sub-header / Place name */}
            <div className="space-y-4">
              <h3 className="text-[#8A1538] font-black text-xs uppercase tracking-widest flex items-center gap-2">
                <Newspaper size={16} className="text-[#D4AF37]" /> {selectedDestination.place_name || "Detail Informasi"}
              </h3>

              {/* Rich Body Content */}
              <div
                className="text-gray-700 text-[15px] font-medium leading-[1.8] w-full max-w-full overflow-hidden [&>p]:my-3 [&>h1]:text-gray-900 [&>h1]:font-black [&>h2]:text-gray-900 [&>h2]:font-black [&>h3]:text-gray-900 [&>h3]:font-black [&>a]:text-[#8A1538] [&>strong]:text-gray-900 [&>img]:max-w-full [&>img]:h-auto [&_*]:max-w-full [&_*]:!break-words [&_*]:![word-break:normal] [&_*]:![overflow-wrap:break-word]"
                style={{ wordBreak: "normal", overflowWrap: "break-word" }}
                dangerouslySetInnerHTML={{ __html: selectedDestination.content || "" }}
              />
            </div>

            {/* Location Link */}
            {selectedDestination.map_link && (
              <div className="space-y-3 pt-6 border-t border-gray-100">
                <h4 className="text-gray-900 font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
                  <MapPin size={16} className="text-[#D4AF37]" /> Lokasi Terkait
                </h4>
                <a
                  href={selectedDestination.map_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full p-5 bg-gray-50 rounded-[20px] border border-gray-100 hover:border-[#8A1538]/20 hover:bg-[#8A1538]/5 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-[#8A1538]/10 text-[#8A1538] flex items-center justify-center shrink-0">
                      <MapPin size={20} />
                    </div>
                    <div className="text-left">
                      <p className="font-black text-gray-900 text-sm">Buka di Google Maps</p>
                      <p className="text-[12px] text-gray-400 font-medium">Lihat peta dan petunjuk arah lengkap</p>
                    </div>
                  </div>
                  <ExternalLink size={18} className="text-gray-300 group-hover:text-[#8A1538] transition-colors shrink-0" />
                </a>
              </div>
            )}
          </article>
        )}
      </main>

      {/* --- FOOTER --- */}
      <Footer className="mt-16" />
    </div>
  );
};

export default InfoTerkiniDetail;
