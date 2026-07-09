import React, { useState, useEffect } from "react";
import {
  Search,
  MapPin,
  Compass,
  Star,
  Loader2,
  AlertCircle,
  ExternalLink,
  Tag,
  Clock,
  ArrowUpRight,
  Newspaper,
} from "lucide-react";
import { Sheet, SheetContent } from "../../components/ui/sheet";
import Navbar from "../../components/guest/Navbar";
import useDestinationStore from "../../stores/destinationStore";
import type { Destination } from "../../types/destination";

// ─── Tab categories ────────────────────────────────────────────────────────────
type TabKey = "all" | "qatar" | "saudi";
const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: "all",   label: "Informasi Terkini", icon: <Newspaper size={14} /> },
  { key: "qatar", label: "Destinasi Qatar",   icon: <MapPin size={14} /> },
  { key: "saudi", label: "Info Saudi",        icon: <Compass size={14} /> },
];

// Simple heuristic: classify destination by its name / text keywords.
// Backend doesn't have a category field yet, so we derive it client-side.
const getCategory = (dest: Destination) => {
  return dest.category || "qatar";
};

// ─── Utility ──────────────────────────────────────────────────────────────────
const truncate = (str: string, n: number) =>
  str.length > n ? str.slice(0, n - 1) + "…" : str;

// ─── Component ────────────────────────────────────────────────────────────────
const Destinasi: React.FC = () => {
  const [activeTab, setActiveTab]   = useState<TabKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const { destinations, getAllData, isLoading, isError } = useDestinationStore();

  useEffect(() => {
    getAllData();
  }, [getAllData]);

  const handleSelect = (dest: Destination) => {
    setSelectedDest(dest);
    setIsDetailOpen(true);
  };

  // Filtered list applying tab + search
  const filteredDestinations = destinations.filter((dest) => {
    const matchesTab =
      activeTab === "all" || getCategory(dest) === activeTab;
    const matchesSearch =
      dest.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dest.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  // Featured = first item; rest goes to grid
  const featured = filteredDestinations[0] ?? null;
  const rest     = filteredDestinations.slice(1);

  return (
    <div className="min-h-[100dvh] bg-[#F5F5F7] font-sans flex flex-col pb-32 lg:pb-24 selection:bg-[#8A1538] selection:text-white">
      <Navbar activeKey="info terkini" />

      {/* ─── HERO HEADER ─────────────────────────────────────────────────── */}
      <section className="relative w-full pt-24 pb-20 lg:pt-36 lg:pb-28 bg-[#8A1538] rounded-b-[48px] lg:rounded-b-[64px] overflow-hidden shadow-2xl shadow-[#8A1538]/20">
        {/* Texture overlay */}
        <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.07]">
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="Logo Watermark"
            className="w-auto h-[80%] object-contain pointer-events-none"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#6b0f2a] via-[#8A1538] to-[#a31d45] z-0" />

        {/* Decorative blobs */}
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/5 z-0 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-56 h-56 rounded-full bg-[#D4AF37]/10 z-0 blur-2xl" />

        <div className="relative z-10 max-w-[1280px] mx-auto px-6 lg:px-8">
          {/* Eyebrow */}
          <p className="text-[#D4AF37] font-extrabold tracking-[0.25em] text-[11px] lg:text-[13px] uppercase mb-3 flex items-center gap-2">
            <Tag size={12} /> Update 24 Jam
          </p>
          <h1 className="text-[36px] lg:text-[60px] font-black text-white leading-[1.05] mb-3">
            Informasi Terkini
          </h1>
          <p className="text-white/60 text-[14px] lg:text-[16px] font-medium max-w-lg mb-8">
            Berita, destinasi, dan panduan perjalanan umroh & wisata Qatar—semua dalam satu tempat.
          </p>

          {/* Search bar */}
          <div className="relative max-w-lg">
            <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari artikel, destinasi, info..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-full py-4 pl-12 pr-6 text-white placeholder:text-white/40 text-[14px] font-medium outline-none focus:bg-white/20 focus:border-white/40 transition-all"
            />
          </div>
        </div>
      </section>

      {/* ─── CONTENT AREA ────────────────────────────────────────────────── */}
      <div className="max-w-[1280px] w-full mx-auto px-6 lg:px-8 -mt-6 relative z-20">

        {/* Tab Filter Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 mb-8">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-black whitespace-nowrap transition-all shrink-0 ${
                activeTab === tab.key
                  ? "bg-[#8A1538] text-white shadow-lg shadow-[#8A1538]/25"
                  : "bg-white text-gray-500 border border-gray-100 hover:border-gray-200 hover:text-gray-800"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
          <span className="ml-auto text-[12px] text-gray-400 font-medium self-center shrink-0">
            {filteredDestinations.length} artikel
          </span>
        </div>

        {/* States */}
        {isLoading ? (
          <div className="bg-white rounded-[32px] p-16 text-center border border-gray-100 shadow-sm flex flex-col items-center justify-center min-h-[300px]">
            <Loader2 className="animate-spin text-[#8A1538] mb-4" size={40} />
            <p className="text-gray-500 font-medium">Memuat informasi...</p>
          </div>
        ) : isError ? (
          <div className="bg-white rounded-[32px] p-16 text-center border border-gray-100 shadow-sm text-rose-600 min-h-[300px] flex flex-col items-center justify-center">
            <AlertCircle size={40} className="mb-4" />
            <p className="font-bold">Gagal memuat informasi.</p>
          </div>
        ) : filteredDestinations.length === 0 ? (
          <div className="bg-white rounded-[32px] p-16 text-center border border-gray-100 shadow-sm min-h-[300px] flex flex-col items-center justify-center">
            <Compass size={40} className="text-gray-300 mb-4" />
            <p className="text-gray-500 font-medium">Tidak ada artikel ditemukan.</p>
            <button
              onClick={() => { setActiveTab("all"); setSearchQuery(""); }}
              className="mt-4 text-[#8A1538] font-bold text-sm hover:underline"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <div className="space-y-10">

            {/* ── Featured Card (Hero Article) ── */}
            {featured && (
              <div
                className="relative group cursor-pointer w-full rounded-[36px] overflow-hidden shadow-[0_20px_50px_-15px_rgba(0,0,0,0.18)] border border-gray-100"
                onClick={() => handleSelect(featured)}
              >
                <div className="w-full aspect-[21/9] md:aspect-[16/7] lg:aspect-[21/8] overflow-hidden">
                  <img
                    src={featured.image}
                    alt={featured.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/90 via-[#0a0a0a]/30 to-transparent" />

                {/* Featured badge */}
                <div className="absolute top-6 left-6 flex gap-2 flex-wrap">
                  <span className="bg-[#D4AF37] text-white text-[11px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full flex items-center gap-1">
                    <Star size={11} className="fill-white" /> Artikel Utama
                  </span>
                  <span className="bg-white/15 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                    {featured.category === "saudi" ? <Compass size={11} /> : featured.category === "qatar" ? <MapPin size={11} /> : <Newspaper size={11} />}
                    {featured.category_display || "Informasi"}
                  </span>
                </div>

                {/* Content overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-10">
                  <h2 className="text-[22px] lg:text-[34px] font-black text-white leading-tight mb-2 drop-shadow-md">
                    {featured.title}
                  </h2>
                  <p className="text-white/70 text-[13px] lg:text-[15px] font-medium line-clamp-2 max-w-2xl mb-4">
                    {featured.content}
                  </p>
                  <span className="inline-flex items-center gap-2 bg-white text-[#8A1538] font-black text-[12px] uppercase tracking-widest px-5 py-2.5 rounded-full hover:bg-[#8A1538] hover:text-white transition-all shadow-lg">
                    Baca Selengkapnya <ArrowUpRight size={14} />
                  </span>
                </div>
              </div>
            )}

            {/* ── Grid: Remaining Articles ── */}
            {rest.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {rest.map((dest) => (
                  <article
                    key={dest.id}
                    className="group bg-white rounded-[28px] overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
                    onClick={() => handleSelect(dest)}
                  >
                    {/* Thumbnail */}
                    <div className="w-full aspect-[4/3] overflow-hidden relative">
                      <img
                        src={dest.image}
                        alt={dest.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                      {/* Category pill */}
                      <span className={`absolute top-4 left-4 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${
                        dest.category === "saudi"
                          ? "bg-amber-500 text-white"
                          : dest.category === "terkini"
                          ? "bg-blue-600 text-white"
                          : "bg-[#8A1538] text-white"
                      }`}>
                        {dest.category_display || "Informasi"}
                      </span>
                    </div>

                    {/* Body */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-center gap-1.5 text-[#8A1538]">
                        <Clock size={12} />
                        <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                          {new Date(dest.updated_at).toLocaleDateString("id-ID", {
                            day: "numeric", month: "short", year: "numeric"
                          })}
                        </span>
                      </div>
                      <h3 className="text-[16px] font-black text-gray-900 leading-tight group-hover:text-[#8A1538] transition-colors">
                        {dest.title}
                      </h3>
                      <p className="text-[13px] text-gray-500 font-medium leading-relaxed line-clamp-3">
                        {truncate(dest.content, 120)}
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                        <div className="flex items-center gap-1.5 text-gray-400">
                          <MapPin size={12} />
                          <span className="text-[11px] font-bold uppercase tracking-widest">
                            {dest.location || (dest.category === "saudi" ? "Arab Saudi" : dest.category === "qatar" ? "Qatar" : "Berita")}
                          </span>
                        </div>
                        <span className="text-[11px] font-black uppercase tracking-widest text-[#8A1538] flex items-center gap-1 group-hover:gap-2 transition-all">
                          Baca <ArrowUpRight size={12} />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── DETAIL SHEET ─────────────────────────────────────────────────── */}
      <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-[40px] px-6 lg:px-8 pt-2 pb-10 sm:max-w-xl mx-auto border-none bg-white h-[92dvh] overflow-y-auto outline-none no-scrollbar shadow-[0_-20px_50px_rgba(0,0,0,0.15)]"
          showCloseButton={false}
        >
          {/* Drag Handle */}
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 mt-2" />

          <div className="space-y-6">
            {/* Header row */}
            <div className="flex justify-between items-start">
              <div className="flex-1 pr-4">
                <span className={`inline-block text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full mb-2 ${
                  selectedDest?.category === "saudi"
                    ? "bg-amber-100 text-amber-700"
                    : selectedDest?.category === "terkini"
                    ? "bg-blue-50 text-blue-700"
                    : "bg-rose-50 text-[#8A1538]"
                }`}>
                  {selectedDest?.category_display || "Informasi"}
                </span>
                <h2 className="text-[22px] font-black text-gray-900 leading-tight">{selectedDest?.title}</h2>
              </div>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="bg-gray-50 border border-gray-100 text-gray-500 font-bold text-[13px] px-5 py-2.5 rounded-full hover:bg-gray-100 transition-colors shrink-0"
              >
                Tutup
              </button>
            </div>

            {/* Hero image */}
            {selectedDest && (
              <div className="w-full h-[220px] rounded-[28px] overflow-hidden relative shadow-md">
                <img src={selectedDest.image} alt={selectedDest.title} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#111]/70 to-transparent">
                  <div className="flex gap-2 flex-wrap">
                    <span className="bg-[#D4AF37] px-3 py-1 rounded-full text-white text-[11px] font-bold tracking-wide flex items-center gap-1">
                      <Star size={10} className="fill-white" /> Wisata Pilihan
                    </span>
                    <span className="bg-white/20 backdrop-blur-md border border-white/20 px-3 py-1 rounded-full text-white text-[11px] font-bold tracking-wide flex items-center gap-1">
                      <MapPin size={10} /> {selectedDest?.location || (selectedDest?.category === "saudi" ? "Arab Saudi" : "Doha, Qatar")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Article text */}
            <div className="space-y-3">
              <h3 className="text-[#8A1538] font-black text-[14px] uppercase tracking-wider flex items-center gap-2">
                <Newspaper size={16} className="text-[#D4AF37]" /> {selectedDest?.place_name || "Tentang Informasi Ini"}
              </h3>
              <div 
                className="text-gray-600 text-[14px] font-medium leading-relaxed prose prose-sm max-w-none prose-p:my-2 prose-headings:my-3 prose-a:text-[#8A1538]"
                dangerouslySetInnerHTML={{ __html: selectedDest?.content || "" }}
              />
            </div>

            {/* Map — external button instead of iframe (Task 4) */}
            {selectedDest?.map_link && (
              <div className="space-y-3">
                <h3 className="text-[#8A1538] font-black text-[14px] uppercase tracking-wider flex items-center gap-2">
                  <MapPin size={16} className="text-[#D4AF37]" /> Lokasi di Peta
                </h3>
                <a
                  href={selectedDest.map_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full p-5 bg-gray-50 rounded-[20px] border border-gray-100 hover:border-[#8A1538]/20 hover:bg-[#8A1538]/5 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-[#8A1538]/10 text-[#8A1538] flex items-center justify-center shrink-0">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <p className="font-black text-gray-900 text-sm">Buka di Google Maps</p>
                      <p className="text-[12px] text-gray-400 font-medium">Lihat lokasi dan petunjuk arah lengkap</p>
                    </div>
                  </div>
                  <ExternalLink size={18} className="text-gray-300 group-hover:text-[#8A1538] transition-colors shrink-0" />
                </a>
              </div>
            )}

            {/* Close CTA */}
            <div className="pt-2">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="w-full bg-[#8A1538] hover:bg-[#7a1a36] active:scale-[0.98] transition-all text-white font-bold py-4 rounded-full text-[15px] shadow-xl shadow-[#8A1538]/15"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default Destinasi;
