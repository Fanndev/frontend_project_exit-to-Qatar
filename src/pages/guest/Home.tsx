import { useState } from "react";

/* ─── Icons ─────────────────────────────────────────────── */
const IconHome = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
  </svg>
);
const IconExplore = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className={className}
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4l3 3" />
  </svg>
);
const IconCart = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className={className}
  >
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 01-8 0" />
  </svg>
);
const IconBell = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className={className}
  >
    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 01-3.46 0" />
  </svg>
);
const IconUser = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className={className}
  >
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);
const IconArrow = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    className={className}
  >
    <path
      d="M5 12h14M12 5l7 7-7 7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const IconMenu = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className={className}
  >
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

const NAV_ITEMS = [
  { icon: IconHome, label: "Beranda" },
  { icon: IconExplore, label: "Jelajahi" },
  { icon: IconCart, label: "Pemesanan" },
  { icon: IconBell, label: "Notifikasi" },
  { icon: IconUser, label: "Profil" },
];

const FEATURES = [
  {
    emoji: "🚌",
    title: "Armada Modern",
    desc: "Bus nyaman dengan AC & fasilitas lengkap untuk perjalanan menyenangkan.",
  },
  {
    emoji: "💸",
    title: "Harga Terjangkau",
    desc: "Tiket hemat tanpa mengorbankan kenyamanan dan keamanan penumpang.",
  },
  {
    emoji: "📍",
    title: "Rute Lengkap",
    desc: "Jangkauan luas ke berbagai kota di seluruh Indonesia.",
  },
];

/* ─── Main Component ─────────────────────────────────────── */
export default function Home() {
  const [activeNav, setActiveNav] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white font-sans flex flex-col">
      {/* ══════════════════════════════════════════
          DESKTOP NAVBAR  (md+)
      ══════════════════════════════════════════ */}
      <header className="hidden md:flex items-center justify-between px-10 lg:px-20 py-5 bg-white shadow-sm sticky top-0 z-50">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-[#8B1A2E] flex items-center justify-center">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth={2}
              className="w-4 h-4"
            >
              <rect x="2" y="8" width="20" height="12" rx="3" />
              <path d="M6 8V6a4 4 0 018 0v2" />
              <circle cx="7" cy="20" r="1.5" fill="white" />
              <circle cx="17" cy="20" r="1.5" fill="white" />
            </svg>
          </span>
          <span className="font-bold text-[#8B1A2E] text-lg tracking-tight">
            ExitByMisykat
          </span>
        </div>

        {/* Nav links */}
        <nav className="flex items-center gap-8">
          {NAV_ITEMS.map((item, i) => (
            <button
              key={i}
              onClick={() => setActiveNav(i)}
              className={`text-sm font-medium transition-colors duration-150 ${
                activeNav === i
                  ? "text-orange-200 border-b-2 border-[#8B1A2E] pb-0.5"
                  : "text-white hover:text-[#8B1A2E]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* CTA */}
        <button className="bg-[#8B1A2E] hover:bg-[#6e1524] active:scale-95 text-white text-sm font-semibold px-6 py-2.5 rounded-full transition-all duration-200 shadow-md shadow-[#8B1A2E]/20">
          Pesan Tiket →
        </button>
      </header>

      {/* ══════════════════════════════════════════
          MOBILE NAVBAR  (< md)
      ══════════════════════════════════════════ */}
      <header className="md:hidden flex items-center justify-between px-5 py-4 bg-[#8B1A2E] sticky top-0 z-50">
        <span className="text-white font-bold text-base tracking-tight">
          ExitByMisykat
        </span>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-white"
        >
          <IconMenu className="w-6 h-6" />
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="md:hidden bg-white shadow-lg border-b border-gray-100 px-5 py-3 flex flex-col gap-3 z-40">
          {NAV_ITEMS.map((item, i) => (
            <button
              key={i}
              onClick={() => {
                setActiveNav(i);
                setMobileMenuOpen(false);
              }}
              className={`text-left text-sm font-medium py-1.5 ${activeNav === i ? "text-[#8B1A2E]" : "text-gray-600"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* ══════════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════════ */}
      <section className="bg-[#8B1A2E] relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-20 pt-12 pb-0 md:pt-20 flex flex-col md:flex-row md:items-end gap-6 md:gap-0">
          {/* Left: Headline */}
          <div className="md:w-1/2 lg:w-5/12 pb-0 md:pb-16 z-10">
            <span className="inline-block bg-white/20 text-white/90 text-xs font-semibold px-3 py-1 rounded-full mb-5 tracking-widest uppercase">
              Transportasi Terpercaya
            </span>
            <h1 className="text-white text-4xl md:text-5xl lg:text-6xl font-light leading-tight mb-5">
              Exit <span className="font-extrabold">Hemat,</span>
              <br />
              Pengalaman
              <br />
              <span className="font-extrabold">Hebat.</span>
            </h1>
            <p className="text-white/70 text-sm md:text-base leading-relaxed mb-8 max-w-sm">
              Perjalanan nyaman dan terjangkau ke seluruh penjuru negeri. Pesan
              tiket bus sekarang dengan mudah.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button className="bg-white text-[#8B1A2E] font-bold text-sm px-7 py-3.5 rounded-full hover:bg-gray-100 active:scale-95 transition-all duration-200 shadow-lg flex items-center justify-center gap-2">
                Pesan Sekarang <IconArrow className="w-4 h-4" />
              </button>
              <button className="border border-white/40 text-white font-medium text-sm px-7 py-3.5 rounded-full hover:bg-white/10 active:scale-95 transition-all duration-200 flex items-center justify-center">
                Lihat Rute
              </button>
            </div>
          </div>

          {/* Right: Bus */}
          <div className="md:w-1/2 lg:w-7/12 relative flex items-end justify-center md:justify-end">
            {/* White wave */}
            <div className="absolute bottom-0 left-0 right-0 h-12 md:h-20 bg-white rounded-t-[50%] md:rounded-tl-[70%] md:rounded-tr-none" />

            {/*
              ── BUS IMAGE DIV ──
              Ganti isi komponen BusPlaceholder dengan gambar asli.
              Atau gunakan langsung:
               
            */}
            <img
              src="/images/bus.png"
              alt="Bus ExitByMisykat"
              className=" relative z-10 w-full max-h-60 md:max-h-80 lg:max-h-96 object-contain object-bottom"
            />
            {/* <BusPlaceholder className=" border relative z-10 w-full max-h-52 md:max-h-72 lg:max-h-96" /> */}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          STATS BAR
      ══════════════════════════════════════════ */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6 md:px-10 lg:px-20 py-8 grid grid-cols-3 divide-x divide-gray-200">
          {[
            { value: "500+", label: "Rute Tersedia" },
            { value: "50K+", label: "Penumpang / Bulan" },
            { value: "4.9★", label: "Rating Pengguna" },
          ].map((s, i) => (
            <div key={i} className="text-center px-4">
              <p className="text-2xl md:text-3xl font-extrabold text-[#8B1A2E]">
                {s.value}
              </p>
              <p className="text-gray-500 text-xs md:text-sm mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════
          ABOUT + FEATURES
      ══════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 lg:px-20 py-14 md:py-20">
        <div className="flex flex-col md:flex-row gap-12 md:gap-20 items-start">
          {/* About */}
          <div className="md:w-2/5">
            <span className="text-[#8B1A2E] text-xs font-bold uppercase tracking-widest mb-3 block">
              Tentang Kami
            </span>
            <h2 className="text-gray-900 text-2xl md:text-3xl font-bold leading-snug mb-4">
              Mitra perjalanan{" "}
              <span className="text-[#8B1A2E]">terpercaya</span> sejak 2010
            </h2>
            <p className="text-gray-500 text-sm md:text-base leading-relaxed mb-6">
              Lorem Ipsum is simply dummy text of the printing and typesetting
              industry. Lorem Ipsum has been the industry's standard dummy text
              ever since the 1500s, when an unknown printer took a galley of
              type and scrambled it to make a type specimen book.
            </p>
            <button className="bg-[#8B1A2E] hover:bg-[#6e1524] text-white text-sm font-semibold px-7 py-3 rounded-full transition-all duration-200 active:scale-95 shadow-md shadow-[#8B1A2E]/20 flex items-center gap-2 w-fit">
              Selengkapnya <IconArrow className="w-4 h-4" />
            </button>
          </div>

          {/* Feature cards */}
          <div className="md:w-3/5 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <div
                key={i}
                className="bg-gray-50 hover:bg-[#8B1A2E] group rounded-2xl p-5 transition-all duration-300 cursor-default"
              >
                <span className="text-3xl mb-3 block">{f.emoji}</span>
                <h3 className="font-bold text-gray-900 group-hover:text-white text-sm mb-2 transition-colors duration-300">
                  {f.title}
                </h3>
                <p className="text-gray-500 group-hover:text-white/80 text-xs leading-relaxed transition-colors duration-300">
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          MOBILE BOTTOM NAV  (< md)
      ══════════════════════════════════════════ */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-2 pt-3 pb-5 z-50 shadow-lg">
        <ul className="flex justify-around items-center">
          {NAV_ITEMS.map((item, i) => {
            const Icon = item.icon;
            return (
              <li key={i}>
                <button
                  onClick={() => setActiveNav(i)}
                  className={` text-white flex flex-col items-center gap-0.5 transition-colors duration-150 px-3 py-1 ${
                    activeNav === i ? "text-[#8B1A2E]" : "text-gray-400"
                  }`}
                  aria-label={item.label}
                >
                  <Icon className="w-6 h-6" />
                  <span className="text-[10px]">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Spacer agar konten tidak tertutup bottom nav di mobile */}
      <div className="md:hidden h-20" />
    </div>
  );
}
