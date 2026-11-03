import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Users,
  Compass,
  Bus,
  Award,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  Building2,
  Hotel
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import { company } from "../../config/company";

const TentangKami: React.FC = () => {
  return (
    <div className="about-v1 min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white pb-16 lg:pb-20">
      {/* Shared Navigation Header */}
      <Navbar activeKey="beranda" />

      {/* ─── 1. HERO SECTION (KONSISTEN DENGAN MASTER DESIGN SYSTEM) ─── */}
      <section className="relative w-full min-h-[460px] sm:min-h-[520px] lg:min-h-[600px] flex items-center justify-center overflow-hidden pt-24 sm:pt-28 lg:pt-32 pb-16 sm:pb-20 lg:pb-24">
        {/* Background Doha Architecture & Sunset */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/Background_SectionHero_MenuLayanan.jpeg"
            alt="Doha Skyline Qatar Architecture"
            className="w-full h-full object-cover object-[center_35%] pointer-events-none select-none"
            fetchPriority="high"
          />

          {/* Top Navbar Dark Gradient */}
          <div className="absolute top-0 left-0 right-0 w-full pointer-events-none select-none z-[1]">
            <img
              src="/assets/TopBackgroundNavbar_heroSection.png"
              alt="Top Navbar Shadow"
              className="w-full h-32 sm:h-44 md:h-56 lg:h-64 object-fill object-top select-none pointer-events-none opacity-85 mix-blend-multiply"
            />
          </div>

          {/* Brand Tint & Contrast Overlays */}
          <div className="absolute inset-0 bg-black/45 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/30 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade to bg-brand-bg */}
          <div className="absolute bottom-0 left-0 right-0 h-32 sm:h-44 md:h-52 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-45% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Hero Content Container */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 text-center text-white">
          <div className="max-w-3xl mx-auto space-y-4">
            {/* Eyebrow Badge Pill */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#5A2C17]/80 backdrop-blur-md border border-[#C68D37]/50 text-[#F5DE98] text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-xs">
              <Building2 size={13} className="text-[#F5DE98]" />
              <span>PROFIL PERUSAHAAN</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-serif font-bold text-white tracking-tight leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
              Exit Hemat,<br className="hidden sm:inline" /> Pengalaman Hebat.
            </h1>

            {/* Subtitle */}
            <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
              Kenali {company.brand}, pilihan layanan perjalanan Exit Qatar, dan cara kami membantu Anda mempersiapkan perjalanan.
            </p>
          </div>
        </div>
      </section>

      {/* ─── 2. MAIN STORY SECTION (TENTANG KAMI & TIM OPERASIONAL) ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-20 -mt-6 sm:-mt-8 mb-16 lg:mb-20">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-10 lg:p-12 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Image with frame */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm aspect-[4/3] sm:aspect-[1.25/1] bg-slate-100">
                <img
                  src="/images/Team.jpeg"
                  alt="Dokumentasi tim dan kegiatan perjalanan"
                  className="w-full h-full object-cover object-[center_32%]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                    Exit By Misykat
                  </span>
                  <p className="text-xs font-semibold drop-shadow-xs">
                    Perjalanan dan layanan sesuai kebutuhan Anda
                  </p>
                </div>
              </div>

              {/* Quick stats grid */}
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
                  <span className="font-serif font-black text-xl text-brand-primary block">
                    Exit Qatar
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">Perjalanan</span>
                </div>
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
                  <span className="font-serif font-black text-xl text-brand-primary block">
                    Visa Only
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">Pengajuan Visa</span>
                </div>
                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3">
                  <span className="font-serif font-black text-xl text-brand-primary block">
                    Grup
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">Layanan Rombongan</span>
                </div>
              </div>
            </div>

            {/* Right Column: Narrative Copy */}
            <div className="lg:col-span-7 space-y-4.5 text-left">
              {/* Eyebrow Pill */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                <span>TENTANG KAMI</span>
              </div>

              {/* Main Heading & Tagline */}
              <div>
                <h2 className="text-2xl sm:text-3xl lg:text-[36px] text-slate-900 leading-tight">
                  <span className="font-serif font-bold">Exit By</span>{" "}
                  <span className="font-serif italic font-bold text-brand-primary">Misykat</span>
                </h2>
                <p className="text-brand-primary font-bold italic text-sm sm:text-base mt-1">
                  Exit Hemat, Pengalaman Hebat.
                </p>
              </div>

              {/* Unified & Cohesive Story Narrative */}
              <div className="space-y-3.5 text-slate-700 text-xs sm:text-[13.5px] leading-relaxed font-normal">
                <p>
                  <strong>{company.brand}</strong> adalah brand perjalanan yang dikelola oleh <strong>{company.legalName}</strong>. Kami berfokus pada layanan perjalanan Exit Qatar dan kebutuhan visa bagi pelanggan yang ingin kembali ke Arab Saudi.
                </p>
                <p>
                  Kami menyediakan pilihan perjalanan Exit Qatar, Visa Only, Re-Activation Visa, dan layanan grup. Fasilitas, jadwal, persyaratan dokumen, serta biaya setiap layanan dapat dilihat pada paket yang tersedia sebelum pendaftaran.
                </p>
                <p>
                  Tim kami membantu pelanggan memahami tahapan pendaftaran, menyiapkan dokumen yang diperlukan, dan memperoleh informasi terkait perjalanan atau pengajuan visa sesuai layanan yang dipilih.
                </p>
                <p>
                  Untuk pertanyaan lebih lanjut, hubungi kami melalui <a className="font-semibold text-brand-primary underline" href={`mailto:${company.email}`}>{company.email}</a> atau <a className="font-semibold text-brand-primary underline" href={company.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp {company.whatsappDisplay}</a>.
                </p>
              </div>

              {/* Trust Badges */}
              <div className="pt-2 flex flex-wrap gap-2 text-xs text-slate-700">
                <span className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/70 font-medium">
                  <CheckCircle2 size={14} className="text-emerald-600" /> Pilihan layanan beragam
                </span>
                <span className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/70 font-medium">
                  <CheckCircle2 size={14} className="text-emerald-600" /> Rincian paket sebelum daftar
                </span>
                <span className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/70 font-medium">
                  <CheckCircle2 size={14} className="text-emerald-600" /> Bantuan layanan pelanggan
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3. VISI & MISI SECTION ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 mb-16 lg:mb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card Visi */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center mb-4">
                <Compass size={24} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary bg-brand-primary/5 px-2.5 py-0.5 rounded-md border border-brand-primary/15 inline-block mb-3">
                VISI PERUSAHAAN
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 mb-3">
                Perjalanan yang Lebih Mudah Dipahami
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                Menjadi pilihan layanan perjalanan yang membantu pelanggan memahami paket, persyaratan, dan langkah pendaftaran secara jelas sebelum berangkat.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-brand-primary font-semibold">
              <span>Informasi jelas untuk setiap pilihan perjalanan</span>
            </div>
          </div>

          {/* Card Misi */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4 border border-amber-200/60">
                <Award size={24} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200/80 inline-block mb-3">
                MISI LAYANAN
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 mb-3">
                Fokus pada Kebutuhan Pelanggan
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 font-normal">
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-amber-700 shrink-0 mt-0.5" />
                  <span>Menyajikan pilihan layanan dan jadwal yang tersedia.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-amber-700 shrink-0 mt-0.5" />
                  <span>Menjelaskan persyaratan dokumen sebelum pendaftaran.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-amber-700 shrink-0 mt-0.5" />
                  <span>Membantu pelanggan memahami tahapan perjalanan dan visa.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="text-amber-700 shrink-0 mt-0.5" />
                  <span>Menyediakan informasi tagihan dan status pendaftaran.</span>
                </li>
              </ul>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-amber-800 font-semibold">
              <span>Layanan mengikuti paket dan persyaratan yang berlaku</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4. NILAI-NILAI UTAMA (CORE VALUES) ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 mb-16 lg:mb-20">
        <div className="text-center mb-8">
          <span className="text-brand-gold font-bold text-xs uppercase tracking-wider block mb-1">
            NILAI LAYANAN
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 tracking-tight">
            Mengapa Memilih {company.brand}?
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mt-2 leading-relaxed">
            Temukan informasi dan dukungan yang membantu Anda merencanakan perjalanan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Nilai 1 */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs text-left flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center mb-3.5">
                <ShieldCheck size={20} />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                Informasi yang Jelas
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Persyaratan dokumen, pilihan layanan, dan rincian biaya dapat diperiksa sebelum pendaftaran.
              </p>
            </div>
          </div>

          {/* Nilai 2 */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs text-left flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60 flex items-center justify-center mb-3.5">
                <Bus size={20} />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                Pilihan Perjalanan
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Pilih jadwal dan fasilitas perjalanan yang sesuai dengan kebutuhan Anda dari paket yang tersedia.
              </p>
            </div>
          </div>

          {/* Nilai 3 */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs text-left flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center mb-3.5">
                <Hotel size={20} />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                Layanan Sesuai Paket
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Informasi transportasi, akomodasi, dan layanan tambahan mengikuti paket yang Anda pilih.
              </p>
            </div>
          </div>

          {/* Nilai 4 */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs text-left flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 border border-rose-200/60 flex items-center justify-center mb-3.5">
                <Users size={20} />
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                Bantuan Tim
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Layanan pelanggan membantu Anda memahami tahapan pendaftaran dan kebutuhan dokumen.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 5. PILIHAN LAYANAN UTAMA (LINK KE JADWAL & REGISTRASI) ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 mb-16 lg:mb-20">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-10 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <span className="text-brand-gold font-bold text-xs uppercase tracking-wider block mb-1">
                SOLUSI PERJALANAN KAMI
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 tracking-tight">
                Layanan Sesuai Kebutuhan Anda
              </h2>
            </div>
            <Link
              to="/jadwal-bus"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl !bg-brand-primary hover:!bg-[#72112e] !text-white text-xs font-bold shadow-xs transition-colors shrink-0"
            >
              <span>Lihat Semua Jadwal</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Service 1 */}
            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-md inline-block mb-3">
                  PAKET UTAMA
                </span>
                <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                  Exit To Qatar (Bus &amp; Visa)
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed font-normal mb-4">
                  Pilihan paket perjalanan Exit Qatar dengan fasilitas sesuai rincian paket dan jadwal.
                </p>
              </div>
              <Link
                to="/jadwal-bus"
                className="text-xs font-bold text-brand-primary hover:underline inline-flex items-center gap-1"
              >
                <span>Pilih Jadwal Bus</span>
                <ArrowRight size={12} />
              </Link>
            </div>

            {/* Service 2 */}
            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100/70 px-2 py-0.5 rounded-md inline-block mb-3">
                  KHUSUS VISA
                </span>
                <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                  Visa Umrah Only (Long Stay)
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed font-normal mb-4">
                  Layanan pengajuan visa bagi pelanggan yang mengatur perjalanan secara mandiri.
                </p>
              </div>
              <Link
                to="/jadwal-bus?tab=visa_only"
                className="text-xs font-bold text-amber-800 hover:underline inline-flex items-center gap-1"
              >
                <span>Daftar Visa Only</span>
                <ArrowRight size={12} />
              </Link>
            </div>

            {/* Service 3 */}
            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800 bg-indigo-100/70 px-2 py-0.5 rounded-md inline-block mb-3">
                  REAKTIVASI
                </span>
                <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                  Re-Activation Visa
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed font-normal mb-4">
                  Konsultasikan kebutuhan dokumen dan persyaratan reaktivasi visa dengan tim kami.
                </p>
              </div>
              <Link
                to="/kontak"
                className="text-xs font-bold text-indigo-800 hover:underline inline-flex items-center gap-1"
              >
                <span>Konsultasi Syarat</span>
                <ArrowRight size={12} />
              </Link>
            </div>

            {/* Service 4 */}
            <div className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-4.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-md inline-block mb-3">
                  ROMBONGAN
                </span>
                <h4 className="font-bold text-slate-900 text-sm mb-1.5">
                  Paket LA Group Organizer
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed font-normal mb-4">
                  Tanyakan pilihan layanan dan jadwal yang tersedia untuk perjalanan rombongan.
                </p>
              </div>
              <Link
                to="/kontak"
                className="text-xs font-bold text-emerald-800 hover:underline inline-flex items-center gap-1"
              >
                <span>Reservasi Grup</span>
                <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 6. DOKUMENTASI & GALERI PERJALANAN ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 mb-16 lg:mb-20">
        <div className="text-center mb-8">
          <span className="text-brand-gold font-bold text-xs uppercase tracking-wider block mb-1">
            GALERI PERJALANAN
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 tracking-tight">
            Dokumentasi Perjalanan
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mt-2 leading-relaxed">
            Suasana perjalanan, titik singgah, dan destinasi yang terkait dengan layanan kami.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 shadow-2xs group">
            <img
              src="/images/image_galeri_1.webp"
              alt="Galeri Perjalanan Misykat 1"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          </div>
          <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 shadow-2xs group">
            <img
              src="/images/image_galeri_2.webp"
              alt="Galeri Perjalanan Misykat 2"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          </div>
          <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 shadow-2xs group">
            <img
              src="/images/image_galeri_3.webp"
              alt="Galeri Perjalanan Misykat 3"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          </div>
          <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-100 shadow-2xs group">
            <img
              src="/images/image_galeri_4.webp"
              alt="Galeri Perjalanan Misykat 4"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* ─── 7. CALL TO ACTION SECTION (KONSISTEN DENGAN BRAND) ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="relative rounded-2xl sm:rounded-3xl bg-brand-primary p-8 sm:p-12 lg:p-14 text-center text-white overflow-hidden shadow-xl border border-white/10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#730031_0%,transparent_75%)] opacity-80 pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-bold mb-4 backdrop-blur-xs border border-white/15">
              <MessageCircle size={13} className="text-brand-gold" />
              <span>Konsultasi &amp; Reservasi Cepat</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight leading-snug mb-3">
              Siap Merencanakan Perjalanan Bersama Kami?
            </h2>

            <p className="text-xs sm:text-sm text-white/85 font-normal leading-relaxed mb-7 sm:mb-8 max-w-xl mx-auto">
              Lihat jadwal dan paket yang tersedia, atau hubungi tim kami untuk menanyakan layanan yang sesuai dengan kebutuhan Anda.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <Link
                to="/jadwal-bus"
                className="w-full sm:w-auto px-6 py-3.5 !bg-brand-gold hover:brightness-110 active:scale-95 !text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bus size={16} />
                <span>Pilih Jadwal Keberangkatan</span>
              </Link>

              <Link
                to="/kontak"
                className="w-full sm:w-auto px-6 py-3.5 !bg-white/10 hover:!bg-white/20 active:scale-95 !text-white font-bold text-xs sm:text-sm rounded-xl transition-all border border-white/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle size={16} />
                <span>Hubungi Kami</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default TentangKami;
