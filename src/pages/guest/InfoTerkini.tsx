import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  MapPin,
  ArrowRight,
  Bus,
  MessageCircle,
  Calendar,
  Compass,
  Bookmark,
  Sparkles,
  Check,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import useDestinationStore from "../../stores/destinationStore";
import { informationView } from "../../utils/information";
import { ImageIcon, AlertCircle, Loader2 } from "lucide-react";

type CategoryFilter = "all" | "qatar" | "terkini" | "saudi";
const FILTER_PILLS: { key: CategoryFilter; label: string }[] = [
  { key: "all", label: "Semua Info" },
  { key: "qatar", label: "Destinasi Qatar" },
  { key: "terkini", label: "Informasi Terkini" },
  { key: "saudi", label: "Info Saudi" },
];

const InfoTerkini: React.FC = () => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [bookmarkedArticles, setBookmarkedArticles] = useState<number[]>([]);

  const { destinations: apiDestinations, getAllData, isLoading, isError } = useDestinationStore();

  useEffect(() => {
    getAllData();
  }, [getAllData]);

  const toggleBookmark = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setBookmarkedArticles((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const items = useMemo(() => apiDestinations.filter(item => item.is_active).map(informationView), [apiDestinations]);
  const matches = (item: ReturnType<typeof informationView>) => {
    const query = searchQuery.trim().toLocaleLowerCase("id-ID");
    return (activeFilter === "all" || item.category === activeFilter) &&
      (!query || `${item.title} ${item.description} ${item.locationArea} ${item.categoryBadge}`.toLocaleLowerCase("id-ID").includes(query));
  };
  const filteredDestinations = items.filter(item => item.category === "qatar" && matches(item));
  const filteredArticles = items.filter(item => item.category !== "qatar" && matches(item));
  const handleCardClick = (item: { id: number }) => navigate(`/infoterkini/${item.id}`);

  return (
    <div className="min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white pb-24 lg:pb-0">
      <Navbar activeKey="info terkini" />

      {/* ─── 1. HERO HEADER (KONSISTEN DENGAN LANDING, JADWAL BUS & REGISTER) ─── */}
      <section className="relative w-full min-h-[580px] sm:min-h-[660px] lg:min-h-[720px] xl:min-h-[760px] flex items-center justify-center overflow-hidden pt-28 sm:pt-32 lg:pt-36 pb-20 sm:pb-24 lg:pb-32">
        {/* Background Image & Atmospheric Warm Sunset Layers */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/Background_SectionHero_MenuLayanan.jpeg"
            alt="Doha Skyline Architecture"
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

          {/* Brand Overlays: Darkening for text contrast + Brand Maroon Tint */}
          <div className="absolute inset-0 bg-black/40 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/25 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade ke bg-brand-bg */}
          <div className="absolute bottom-0 left-0 right-0 h-36 sm:h-48 md:h-56 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-45% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Content Container (Standard width 1280px) */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 text-center text-white">
          <div className="max-w-3xl mx-auto space-y-4">
            {/* Eyebrow Badge Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-sm">
              <span>UPDATE 24 JAM • MISYKAT PORTAL</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-serif font-bold text-white tracking-tight leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
              Informasi Terkini
            </h1>

            {/* Subtitle */}
            <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
              Eksplorasi destinasi ikonik, panduan perjalanan, dan pembaruan penting seputar kepulangan dan wisata di Qatar bersama MisyKat Group.
            </p>

            {/* Kapsul Pencarian Putih Bersih (Search Bar) */}
            <div className="pt-2 max-w-[620px] mx-auto">
              <div className="flex items-center bg-white rounded-full p-1.5 sm:p-2 border border-gray-200/60 shadow-[0_12px_36px_rgba(0,0,0,0.2)] transition-all focus-within:ring-2 focus-within:ring-brand-primary/30">
                <Search size={18} className="text-gray-400 ml-3.5 sm:ml-4 shrink-0" />
                <input
                  type="text"
                  placeholder="Cari destinasi, museum, masjid, atau tips re-entry..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full !bg-transparent !border-0 py-2 px-3 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 !outline-none font-medium !min-h-0 !shadow-none focus:!ring-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-gray-400 hover:text-gray-600 text-xs px-2 cursor-pointer transition-colors"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="button"
                  className="bg-brand-primary hover:bg-brand-primary/90 active:scale-95 text-white font-bold text-xs sm:text-[13px] px-5 sm:px-6 py-2.5 rounded-full shrink-0 transition-all shadow-sm cursor-pointer"
                >
                  Cari
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. CATEGORY PILL FILTER NAVIGATION ─────────────────────────────── */}
      <section className="relative z-20 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 -mt-2 sm:-mt-4 mb-8 sm:mb-12">
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar py-2">
          {FILTER_PILLS.map((pill) => {
            const isActive = activeFilter === pill.key;
            return (
              <button
                key={pill.key}
                onClick={() => setActiveFilter(pill.key)}
                className={`px-5 py-2.5 rounded-full text-xs sm:text-[13px] font-bold tracking-wide transition-all duration-300 whitespace-nowrap cursor-pointer shrink-0 ${
                  isActive
                    ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/25 scale-[1.03]"
                    : "bg-white/90 text-gray-700 hover:bg-white hover:text-brand-primary border border-gray-200/80 hover:border-brand-primary/30 shadow-xs"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── 3. DESTINASI IKONIK QATAR GRID SECTION ─────────────────────────── */}
      <section className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 mb-14 sm:mb-18">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 sm:mb-8">
          <div>
            <span className="text-brand-gold font-bold text-xs sm:text-sm block mb-1 tracking-wider uppercase">
              Katalog Eksplorasi
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[38px] text-gray-950 font-serif font-bold tracking-tight leading-tight">
              <span>Destinasi </span>
              <span className="italic">Ikonik </span>
              <span>Qatar</span>
            </h2>
            <p className="text-gray-600 text-xs sm:text-[13px] max-w-xl mt-1.5 leading-relaxed font-normal">
              Rekomendasi tempat bersejarah, arsitektur modern, dan titik kumpul favorit selama masa tunggu atau city tour di Qatar.
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-500 font-semibold self-start sm:self-end bg-white/70 px-3.5 py-1.5 rounded-full border border-gray-200/80 shadow-2xs">
            <span>{isLoading ? "Memuat data…" : isError ? "Data belum tersedia" : `Menampilkan ${filteredDestinations.length} destinasi`}</span>
            <Sparkles size={14} className="text-brand-gold shrink-0" />
          </div>
        </div>

        {/* 9 Destination Cards Grid (3 Kolom Sesuai Referensi) */}
        {isLoading ? (
          <p role="status" className="p-10 text-center text-sm text-gray-500"><Loader2 aria-hidden="true" className="mx-auto mb-3 animate-spin" />Memuat informasi dari server…</p>
        ) : isError ? (
          <div role="alert" className="rounded-3xl border border-gray-200 bg-white p-10 text-center"><AlertCircle aria-hidden="true" className="mx-auto mb-3 text-brand-primary" /><p>Informasi belum dapat dimuat.</p><button type="button" onClick={() => void getAllData()} className="mt-4 rounded-full px-5 py-3 text-white">Coba lagi</button></div>
        ) : filteredDestinations.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-gray-200/80 shadow-xs">
            <Compass size={36} className="text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium text-sm">Tidak ada destinasi yang cocok dengan pencarian.</p>
            <button
              onClick={() => {
                setActiveFilter("all");
                setSearchQuery("");
              }}
              className="mt-3 text-xs font-bold text-white hover:underline cursor-pointer"
            >
              Reset Filter Pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredDestinations.map((dest) => (
              <Link
                key={dest.id}
                to={`/infoterkini/${dest.id}`}
                className="group bg-white rounded-2xl overflow-hidden border border-gray-200/80 shadow-xs hover:shadow-xl hover:border-brand-primary/20 transition-all duration-300 cursor-pointer flex flex-col h-full hover:-translate-y-1"
              >
                {/* Image & Badge Container */}
                <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
                  {dest.image ? <img src={dest.image} alt={dest.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" /> : <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400"><ImageIcon aria-hidden="true" size={32} /><span className="text-xs">Foto belum tersedia</span></div>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-black/10 to-transparent pointer-events-none" />

                  {/* Dark Category Pill */}
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-md bg-brand-primary/90 text-white text-[10px] font-bold tracking-wide shadow-sm border border-white/10 backdrop-blur-xs">
                    {dest.categoryBadge}
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Location Area */}
                    <div className="flex items-center gap-1.5 text-gray-500 text-[11px] mb-1.5 font-normal">
                      <MapPin size={12} className="text-brand-gold shrink-0" />
                      <span className="truncate">{dest.locationArea}</span>
                    </div>

                    {/* Title */}
                    <h3 className="text-base sm:text-lg font-serif font-bold text-gray-900 group-hover:text-brand-primary transition-colors leading-snug mb-2 line-clamp-1">
                      {dest.title}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-gray-500 font-normal leading-relaxed line-clamp-3 mb-4">
                      {dest.description}
                    </p>
                  </div>

                  {/* Footer Card: Lihat Detail & Tag Info */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs mt-auto">
                    <span className="font-bold text-brand-primary flex items-center gap-1 text-[11px] group-hover:gap-1.5 transition-all">
                      Lihat Detail <ArrowRight size={13} />
                    </span>

                    <span className="text-[11px] text-gray-400 font-medium">
                      {dest.bottomTag} • <strong className="font-semibold text-gray-700">{dest.bottomValue}</strong>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ─── 4. CITY TOUR BUS BANNER (Sesuai Referensi Informasi Terkini.png) ── */}
      <section className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 mb-14 sm:mb-18">
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-brand-primary/15 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden">
          {/* Subtle brand tint side border */}
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-brand-primary" />

          <div className="flex items-center gap-3.5 text-center sm:text-left pl-1 sm:pl-2">
            <div className="w-11 h-11 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-sm">
              <Bus size={20} />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-serif font-bold text-gray-900">
                Layanan City Tour Bersama MisyKat
              </h4>
              <p className="text-xs text-gray-600 font-normal mt-0.5">
                Armada bus shuttle kami siap mengantarkan rombongan jamaah ke seluruh destinasi di atas selama masa transit.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/jadwal-bus")}
            className="w-full sm:w-auto px-6 py-2.5 bg-brand-primary hover:bg-brand-primary/90 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-sm shrink-0 cursor-pointer text-center"
          >
            Booking Tour Transit
          </button>
        </div>
      </section>

      {/* ─── 5. KABAR & ARTIKEL TERKINI SECTION (Regulasi & Berita Resmi) ─────── */}
      <section className="w-full bg-[#F5EFE6]/60 py-14 sm:py-18 border-y border-[#E8DDD0]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12">
          {/* Header */}
          <div className="text-center max-w-xl mx-auto mb-9 sm:mb-12">
            <span className="text-brand-gold font-bold text-xs sm:text-sm block mb-1 tracking-wider uppercase">
              Panduan & Regulasi Resmi
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[38px] text-gray-950 font-serif font-bold tracking-tight leading-tight">
              <span>Kabar & </span>
              <span className="italic">Artikel </span>
              <span>Terkini</span>
            </h2>
            <p className="text-xs sm:text-[13px] text-gray-600 font-normal mt-1.5 leading-relaxed">
              Informasi regulasi imigrasi, re-activation visa Umrah, tata cara transit, dan kabar keberangkatan bus MisyKat.
            </p>
          </div>

          {!isLoading && !isError && filteredArticles.length === 0 && <p role="status" className="mb-6 text-center text-sm text-gray-500">Belum ada artikel yang sesuai dengan filter ini.</p>}
          {/* Artikel dari API backend */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {filteredArticles.map((art) => {
              const isBookmarked = bookmarkedArticles.includes(art.id);
              return (
                <div
                  key={art.id}
                  className="bg-white rounded-2xl p-6 border border-gray-200/80 shadow-xs hover:shadow-lg hover:border-brand-primary/20 transition-all duration-300 flex flex-col justify-between h-full"
                >
                  <div>
                    {/* Top Badges: Category & Read Time */}
                    <div className="flex items-center justify-between text-xs mb-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-primary/5 text-brand-primary text-[10px] font-bold border border-brand-primary/15">
                        {art.categoryBadge}
                      </span>
                      <span className="text-gray-400 text-[11px] font-medium">
                        {art.categoryBadge}
                      </span>
                    </div>

                    {/* Date & Topic */}
                    <p className="text-[11px] text-gray-400 mb-2">
                      {art.date}{art.date && art.locationArea ? " • " : ""}{art.locationArea}
                    </p>

                    {/* Title */}
                    <h3 onClick={() => handleCardClick(art)} className="text-base sm:text-lg font-serif font-bold text-gray-900 leading-snug mb-2.5 hover:text-brand-primary transition-colors cursor-pointer">
                      {art.title}
                    </h3>

                    {/* Summary */}
                    <p className="text-xs text-gray-500 font-normal leading-relaxed line-clamp-3 mb-6">
                      {art.description}
                    </p>
                  </div>

                  {/* Author & Bookmark Action */}
                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-auto">
                    <button type="button" onClick={() => handleCardClick(art)} className="rounded-lg px-3 py-2 text-xs text-white">Baca artikel <ArrowRight aria-hidden="true" size={14} /></button>

                    <button
                      type="button"
                      onClick={(e) => toggleBookmark(art.id, e)}
                      title={isBookmarked ? "Hapus simpanan" : "Simpan artikel"}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isBookmarked
                          ? "text-brand-primary bg-brand-primary/10"
                          : "text-gray-400 hover:text-brand-primary hover:bg-gray-50"
                      }`}
                    >
                      <Bookmark size={15} className={isBookmarked ? "fill-brand-primary text-brand-primary" : ""} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 6. CALL TO ACTION CONTAINER (KONSISTEN DENGAN BRAND THEME) ──────── */}
      <section className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
        <div className="relative rounded-3xl bg-brand-primary p-8 sm:p-12 lg:p-14 text-center text-white overflow-hidden shadow-2xl">
          {/* Subtle Brand Radial Glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#730031_0%,transparent_75%)] opacity-80 pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            {/* Top Eyebrow Tag */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-bold mb-4 backdrop-blur-xs border border-white/15">
              <MessageCircle size={13} className="text-brand-gold" />
              <span>Pusat Bantuan Jamaah 24/7</span>
            </div>

            {/* Title */}
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight leading-snug mb-3">
              Butuh Informasi Tambahan Seputar Perjalanan ke Qatar?
            </h2>

            {/* Description */}
            <p className="text-xs sm:text-sm text-white/85 font-normal leading-relaxed mb-7 sm:mb-8 max-w-xl mx-auto">
              Konsultasikan jadwal kepulangan, pengurusan visa kilat, dan ketersediaan kursi bus bersama fasilitator resmi MisyKat Group 24/7.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <a
                href="/kontak"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3.5 bg-brand-gold hover:brightness-110 active:scale-95 text-gray-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle size={16} />
                <span>Konsultasi Gratis via WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => navigate("/jadwal-bus")}
                className="w-full sm:w-auto px-6 py-3.5 bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-xl transition-all border border-white/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Calendar size={16} />
                <span>Lihat Jadwal Bus Lengkap</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 7. FOOTER ──────────────────────────────────────────────────────── */}
      <Footer />
    </div>
  );
};

export default InfoTerkini;
