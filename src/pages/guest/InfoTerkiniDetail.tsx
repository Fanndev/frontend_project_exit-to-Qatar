import React, { useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  MapPin,
  Calendar,
  ExternalLink,
  Star,
  Check,
  Clock,
  Info,
  Building2,
  Compass,
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import useDestinationStore from "../../stores/destinationStore";
import { informationView } from "../../utils/information";
import { ImageIcon, AlertCircle, Loader2 } from "lucide-react";

const InfoTerkiniDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedDestination, getDetailData, isLoading, isError } = useDestinationStore();

  useEffect(() => {
    if (id) {
      getDetailData(Number(id));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [id, getDetailData]);

  const destinationData = useMemo(() => selectedDestination?.id === Number(id)
    ? informationView(selectedDestination) : null, [selectedDestination, id]);

  return (
    <div className="min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white pb-20 sm:pb-24 lg:pb-0">
      <Navbar activeKey="info terkini" />

      {/* ─── 1. HERO HEADER (KONSISTEN DENGAN LANDING, JADWAL BUS & REGISTER) ─── */}
      <section className="relative w-full min-h-[560px] sm:min-h-[620px] lg:min-h-[680px] xl:min-h-[720px] flex items-center justify-center overflow-hidden pt-28 sm:pt-32 lg:pt-36 pb-28 sm:pb-36 lg:pb-44 text-center text-white">
        {/* Background Image & Atmospheric Warm Sunset Layers */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/Background_SectionHero_MenuLayanan.jpeg"
            alt="Doha Skyline Backdrop"
            className="w-full h-full object-cover object-[center_35%] pointer-events-none select-none"
            fetchPriority="high"
          />

          {/* Top Navbar Dark Gradient Transition */}
          <div className="absolute top-0 left-0 right-0 w-full pointer-events-none select-none z-[1]">
            <img
              src="/assets/TopBackgroundNavbar_heroSection.png"
              alt="Top Navbar Shadow"
              className="w-full h-32 sm:h-44 md:h-56 lg:h-64 object-fill object-top select-none pointer-events-none opacity-85 mix-blend-multiply"
            />
          </div>

          {/* Atmospheric Brand Maroon Overlays */}
          <div className="absolute inset-0 bg-black/40 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/25 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade ke bg-brand-bg */}
          <div className="absolute bottom-0 left-0 right-0 h-36 sm:h-48 md:h-56 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-50% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Hero Content Container (Standard width 1280px) */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12">
          {/* Top Bar: Tombol Kembali ke List */}
          <div className="flex items-center justify-start mb-6 sm:mb-8">
            <button
              type="button"
              onClick={() => navigate("/infoterkini")}
              className="inline-flex items-center gap-2 text-white/90 hover:text-white bg-white/15 hover:bg-white/25 border border-white/25 px-4 sm:px-5 py-2 rounded-full font-bold text-xs uppercase tracking-wider transition-all backdrop-blur-md shadow-sm active:scale-95 cursor-pointer"
            >
              <ChevronLeft size={16} />
              <span>Kembali ke List</span>
            </button>
          </div>

          <div className="max-w-3xl mx-auto space-y-3.5 sm:space-y-4">
            {/* Tag Badge Pill: DESTINASI QATAR */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-gold text-gray-950 text-[11px] sm:text-xs font-bold tracking-widest uppercase shadow-md backdrop-blur-xs">
              <span className="w-2 h-2 rounded-full bg-gray-950" />
              <span>{destinationData?.categoryBadge || "INFORMASI"}</span>
            </div>

            {/* Title Destinasi (Semua Huruf Kapital, Serif Megah) */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white tracking-tight uppercase leading-[1.08] drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)]">
              {isLoading ? "Memuat informasi…" : destinationData?.title || "Informasi tidak ditemukan"}
            </h1>

            {/* Meta Info: Tanggal & Lokasi */}
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-white/90 text-xs sm:text-sm font-medium pt-1">
              <div className="flex items-center gap-1.5">
                <Calendar size={15} className="text-brand-gold" />
                <span>{destinationData?.date || "Tanggal belum tersedia"}</span>
              </div>
              <span className="hidden sm:inline text-white/40">•</span>
              <div className="flex items-center gap-1.5">
                <MapPin size={15} className="text-brand-gold" />
                <span>{destinationData?.locationArea || "Lokasi belum tersedia"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. MAIN CARD DETAIL CONTAINER (Sesuai Referensi Detail_Informasi_Terkini.png) ─ */}
      <main className="max-w-[880px] w-full mx-auto px-4 sm:px-6 -mt-16 sm:-mt-24 lg:-mt-28 relative z-20 mb-16 sm:mb-20">
        {isLoading && <p role="status" className="rounded-3xl bg-white p-10 text-center"><Loader2 aria-hidden="true" className="mx-auto mb-3 animate-spin" />Memuat detail informasi…</p>}
        {!isLoading && (isError || !destinationData) && <div role="alert" className="rounded-3xl bg-white p-10 text-center"><AlertCircle aria-hidden="true" className="mx-auto mb-3 text-brand-primary" /><p>Informasi tidak ditemukan atau server belum dapat dihubungi.</p><button type="button" onClick={() => id && void getDetailData(Number(id))} className="mt-4 rounded-full px-5 py-3 text-white">Coba lagi</button></div>}
        {!isLoading && !isError && destinationData && (
        <div className="bg-white rounded-3xl sm:rounded-[32px] p-5 sm:p-8 lg:p-10 border border-gray-200/90 shadow-[0_20px_50px_rgba(77,0,33,0.08)] space-y-8">
          {/* Main Featured Photo Container */}
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full rounded-2xl sm:rounded-[24px] overflow-hidden bg-gray-100 shadow-inner">
            {destinationData?.image ? <img src={destinationData.image} alt={destinationData.title} className="w-full h-full object-cover" loading="eager" /> : <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400"><ImageIcon aria-hidden="true" size={40} /><span className="text-sm">Foto belum tersedia</span></div>}
            <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />

            {/* Badge Rekomendasi di Sudut Kiri Atas */}
            <div className="absolute top-4 left-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-brand-primary text-white text-[11px] font-bold tracking-wider uppercase shadow-md backdrop-blur-xs border border-white/10">
                <Star size={13} className="fill-brand-gold text-brand-gold" />
                <span>{destinationData?.categoryBadge || "Informasi"}</span>
              </span>
            </div>
          </div>

          {/* Sub Header: Icon Gedung & Nama Destinasi */}
          <div className="flex items-center gap-3.5 pb-5 border-b border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0 border border-brand-primary/15 shadow-2xs">
              <Building2 size={24} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-brand-gold uppercase tracking-wider block">
                DESTINASI PILIHAN
              </span>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-gray-900 leading-tight">
                {destinationData?.title}
              </h2>
            </div>
          </div>

          {/* SECTION 1: DAYA TARIK */}
          <div className="space-y-3">
            <h3 className="text-sm sm:text-base font-serif font-bold text-brand-primary uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-primary shrink-0" />
              <span>DAYA TARIK</span>
            </h3>
            <div
              className="text-xs sm:text-[13.5px] text-gray-600 font-normal leading-relaxed text-justify sm:text-left [&>p]:mb-3 [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5"
              dangerouslySetInnerHTML={{ __html: destinationData.content }}
            />
          </div>

          {/* SECTION 2: YANG BISA DILIHAT (Container Background Brand BG #FFFCF5) */}
          <div className="bg-brand-bg rounded-2xl p-5 sm:p-6 border border-brand-primary/15 space-y-4">
            <h3 className="text-sm sm:text-base font-serif font-bold text-brand-primary uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-primary shrink-0" />
              <span>YANG BISA DILIHAT</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(destinationData?.detail?.yangBisaDilihat || []).map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl p-3.5 border border-gray-200/80 shadow-2xs flex items-center gap-3"
                >
                  <div className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200/60">
                    <Check size={12} strokeWidth={3} />
                  </div>
                  <span className="text-xs font-medium text-gray-800 leading-tight">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 3: CARA KE SANA (Numbered Steps) */}
          <div className="space-y-4">
            <h3 className="text-sm sm:text-base font-serif font-bold text-brand-primary uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-primary shrink-0" />
              <span>CARA KE SANA</span>
            </h3>

            <div className="space-y-2.5">
              {(destinationData?.detail?.caraKeSana || []).map((step, idx) => (
                <div key={idx} className="flex items-start gap-3 text-xs sm:text-[13px] text-gray-600 leading-relaxed">
                  <span className="w-5 h-5 rounded-full bg-brand-primary/10 text-brand-primary font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 border border-brand-primary/25">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 4: 2 KOLOM KOTAK KREM (WAKTU PERJALANAN & TIPS BERKUNJUNG) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Kotak Waktu Perjalanan */}
            <div className="bg-brand-bg rounded-2xl p-5 border border-brand-primary/15 space-y-2 flex flex-col justify-between">
              <div>
                <h4 className="text-xs sm:text-sm font-serif font-bold text-brand-primary uppercase tracking-wider flex items-center gap-2">
                  <Clock size={15} className="text-brand-gold" />
                  <span>WAKTU PERJALANAN</span>
                </h4>
                <p className="text-xs text-gray-600 font-normal leading-relaxed mt-2">
                  {destinationData?.detail?.waktuPerjalanan || "Belum tersedia pada informasi ini."}
                </p>
              </div>
            </div>

            {/* Kotak Tips Berkunjung */}
            <div className="bg-brand-bg rounded-2xl p-5 border border-brand-primary/15 space-y-2 flex flex-col justify-between">
              <div>
                <h4 className="text-xs sm:text-sm font-serif font-bold text-brand-primary uppercase tracking-wider flex items-center gap-2">
                  <Info size={15} className="text-brand-gold" />
                  <span>TIPS BERKUNJUNG</span>
                </h4>
                <p className="text-xs text-gray-600 font-normal leading-relaxed mt-2">
                  {destinationData?.detail?.tipsBerkunjung || "Belum tersedia pada informasi ini."}
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 5: QUOTE KUTIPAN KELAS DUNIA DENGAN GARIS MERAH BRAND PRIMARY */}
          <div className="bg-brand-primary/5 rounded-2xl p-5 sm:p-6 border-l-4 border-brand-primary border-t border-r border-b border-brand-primary/15">
            <p className="font-serif italic text-xs sm:text-sm text-brand-primary leading-relaxed text-center sm:text-left">
              "{destinationData?.detail?.quote || "Belum tersedia pada informasi ini."}"
            </p>
          </div>

          {/* SECTION 6: LOKASI TERKAIT (GOOGLE MAPS CARD) */}
          <div className={`space-y-3 pt-2 ${destinationData?.mapLink ? "" : "hidden"}`}>
            <h3 className="text-sm sm:text-base font-serif font-bold text-brand-primary uppercase tracking-wider flex items-center gap-2">
              <MapPin size={16} className="text-brand-gold" />
              <span>LOKASI TERKAIT</span>
            </h3>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 bg-brand-bg rounded-2xl border border-brand-primary/15 shadow-2xs gap-4 hover:border-brand-primary/30 transition-all">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-sm">
                  <MapPin size={18} />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-gray-900 flex items-center gap-1.5">
                    <span>Buka di Google Maps</span>
                    <ExternalLink size={13} className="text-gray-400" />
                  </h4>
                  <p className="text-[11px] text-gray-500 font-normal mt-0.5">
                    Lihat peta dan petunjuk arah lengkap menuju {destinationData?.title || "lokasi"}.
                  </p>
                </div>
              </div>

              <a
                href={destinationData?.mapLink || undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-white hover:bg-brand-primary hover:text-white text-gray-800 border border-gray-200 hover:border-brand-primary text-xs font-bold rounded-xl transition-all text-center shrink-0 cursor-pointer shadow-2xs"
              >
                Buka Peta
              </a>
            </div>
          </div>
        </div>

        )}

        {/* Bottom Navigation CTA Button */}
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => navigate("/infoterkini")}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-gray-50 border border-gray-200/90 text-xs sm:text-sm font-bold text-gray-800 shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            <ChevronLeft size={16} />
            <span>Kembali ke Katalog Info Terkini</span>
          </button>
        </div>
      </main>

      {/* ─── 3. FOOTER ──────────────────────────────────────────────────────── */}
      <Footer />
    </div>
  );
};

export default InfoTerkiniDetail;
