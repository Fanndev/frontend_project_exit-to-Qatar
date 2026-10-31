import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  MessageCircleHeart,
  Star,
  ShieldCheck,
  CheckCircle2,
  MessageCircle,
  Building2,
  Heart,
  Sparkles,
  ArrowRight,
  HelpCircle
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import { GuestFeedbackForm } from "../../features/feedback/GuestFeedbackForm";
import { readFeedbackToken } from "../../features/feedback/feedbackPublicData";
import { useSettingsStore } from "../../stores/settingsStore";

interface TestimonialHighlight {
  name: string;
  role: string;
  service: string;
  rating: number;
  message: string;
  date: string;
}

const TESTIMONIALS: TestimonialHighlight[] = [
  {
    name: "H. Ahmad Rozikin",
    role: "Mukimin Jeddah",
    service: "Exit To Qatar (Bus & Visa)",
    rating: 5,
    message:
      "Alhamdulillah perjalanan exit ke Qatar berjalan sangat tertib dan nyaman. Armada bus eksekutif luas, fasilitas hotel di Doha bersih, dan pendampingan di perbatasan Abu Samra sangat profesional.",
    date: "Oktober 2026"
  },
  {
    name: "Ibu Siti Rahmawati",
    role: "Jamaah Umrah",
    service: "Visa Umrah Only (Long Stay)",
    rating: 5,
    message:
      "Pengurusan visa sangat cepat dan transparan. Bisa dipantau langsung lewat website tanpa rasa was-was. Tim Misykat juga sangat responsif saat ditanya via WhatsApp.",
    date: "September 2026"
  },
  {
    name: "Ust. Fathurrahman",
    role: "Koordinator Rombongan",
    service: "Paket LA Group Organizer",
    rating: 5,
    message:
      "Koordinasi manifes rombongan kami terkelola dengan rapi. Muthawwif sangat ramah dan menguasai rute lintas batas. Makanan cita rasa Nusantara di perjalanan sangat mengobati rindu.",
    date: "Agustus 2026"
  }
];

export default function FeedbackPage() {
  const location = useLocation();
  const { settings, fetchSettings } = useSettingsStore();

  // Cek apakah ada token undangan di URL hash (#token=...)
  const token = readFeedbackToken(location.hash);
  const hasToken = Boolean(token);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const adminWhatsAppNumber = (
    settings?.ADMIN_WA ||
    settings?.COMPANY_WA ||
    "628131937564"
  ).replace(/\D/g, "");

  const directFeedbackWhatsAppUrl = `https://wa.me/${adminWhatsAppNumber}?text=${encodeURIComponent(
    "Halo Manajemen MisyKat Group, saya ingin menyampaikan pesan, saran, atau apresiasi terkait pengalaman layanan perjalanan saya..."
  )}`;

  return (
    <div className="min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white pb-24 lg:pb-16 flex flex-col justify-between">
      {/* Global Navbar */}
      <Navbar activeKey="beranda" />

      {/* ─── 1. HERO SECTION ─── */}
      <section className="relative w-full min-h-[460px] sm:min-h-[520px] lg:min-h-[580px] flex items-center justify-center overflow-hidden pt-24 sm:pt-28 lg:pt-32 pb-16 sm:pb-20 lg:pb-24">
        {/* Background Image Doha Skyline Architecture */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/Background_SectionHero_MenuLayanan.jpeg"
            alt="Doha Skyline Qatar Architecture"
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

          {/* Brand Overlays */}
          <div className="absolute inset-0 bg-black/45 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/30 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade to bg-brand-bg */}
          <div className="absolute bottom-0 left-0 right-0 h-32 sm:h-44 md:h-52 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-45% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 text-center text-white">
          <div className="max-w-3xl mx-auto space-y-4">
            {/* Eyebrow Badge Pill */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#5A2C17]/80 backdrop-blur-md border border-[#C68D37]/50 text-[#F5DE98] text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-xs">
              <MessageCircleHeart size={14} className="text-[#F5DE98]" />
              <span>SUARA &amp; EVALUASI MUTU LAYANAN</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[50px] font-serif font-bold text-white tracking-tight leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
              Pesan &amp; Kesan Jamaah<br className="hidden sm:inline" /> MisyKat Group
            </h1>

            {/* Subtitle */}
            <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
              Setiap cerita, masukan konstruktif, dan pengalaman perjalanan Anda adalah inspirasi utama kami untuk terus menghadirkan layanan exit dan visa yang lebih aman, nyaman, dan terpercaya.
            </p>
          </div>
        </div>
      </section>

      {/* ─── 2. MAIN CONTENT AREA ─── */}
      <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-20 -mt-6 sm:-mt-8 mb-16 lg:mb-20">
        
        {/* JIKA MEMILIKI TOKEN UNDANGAN RESMI: TAMPILKAN FORM EVALUASI */}
        {hasToken ? (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-10 shadow-xs text-left space-y-6">
              <div className="border-b border-slate-100 pb-5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary bg-brand-primary/10 px-2.5 py-0.5 rounded-md inline-block mb-1.5">
                  FORMULIR RESMI JAMAAH
                </span>
                <h2 className="font-serif text-2xl font-bold text-slate-900">
                  Formulir Masukan &amp; Evaluasi Perjalanan
                </h2>
                <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
                  Terima kasih atas kesediaan Anda mengisi formulir ini. Jawaban Anda dijaga kerahasiaannya dan digunakan untuk audit mutu pelayanan.
                </p>
              </div>

              {/* Komponen Form Evaluasi */}
              <GuestFeedbackForm />
            </div>
          </div>
        ) : (
          /* JIKA TIDAK MEMILIKI TOKEN: TAMPILKAN PANDUAN UNDANGAN & KARTU TESTIMONI */
          <div className="space-y-12">
            
            {/* Banner Informasi Cara Pengisian Form Evaluasi */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 lg:p-10 shadow-xs text-left">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-3.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
                    <span>INFORMASI AKSES FORMULIR</span>
                  </div>

                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                    Bagaimana Cara Mengisi Formulir Evaluasi?
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                    Formulir evaluasi berkala dikirimkan secara otomatis melalui tautan WhatsApp resmi kepada nomor jemaah pasca kepulangan dari perjalanan Exit Qatar. Jika Anda belum menerima link atau ingin menyampaikan masukan langsung, tim manajemen MisyKat siap menyambut Anda.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/70 font-medium">
                      <ShieldCheck size={14} className="text-emerald-600" /> Kerahasiaan Terjamin
                    </span>
                    <span className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/70 font-medium">
                      <CheckCircle2 size={14} className="text-emerald-600" /> Evaluasi Langsung Pimpinan
                    </span>
                    <span className="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/70 font-medium">
                      <Heart size={14} className="text-brand-primary" /> Apresiasi untuk Tim Lapangan
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col gap-3">
                  <a
                    href={directFeedbackWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full px-6 py-3.5 !bg-brand-primary hover:!bg-[#72112e] active:scale-[0.98] !text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer text-center"
                  >
                    <MessageCircle size={16} />
                    <span>Sampaikan Masukan via WhatsApp</span>
                  </a>

                  <Link
                    to="/kontak"
                    className="w-full px-6 py-3.5 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-800 text-xs sm:text-sm font-bold rounded-xl border border-slate-200/80 flex items-center justify-center gap-2 transition-all cursor-pointer text-center"
                  >
                    <HelpCircle size={16} />
                    <span>Hubungi Helpdesk Layanan</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* 3 Pillar of Quality Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center mb-4">
                    <ShieldCheck size={20} />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-2">
                    Kerahasiaan Terjaga 100%
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    Seluruh penilaian dan kritik yang Anda masukkan hanya digunakan untuk evaluasi internal dan tidak akan disebarluaskan tanpa persetujuan Anda.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/60 flex items-center justify-center mb-4">
                    <Sparkles size={20} />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-2">
                    Tindak Lanjut Nyata
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    Setiap saran perbaikan fasilitas bus, hotel, maupun asistensi perbatasan ditinjau langsung oleh tim direksi dan pimpinan operasional.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center mb-4">
                    <Heart size={20} />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-2">
                    Apresiasi Kru &amp; Muthawwif
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    Penilaian bintang kepuasan Anda menjadi tolak ukur penghargaan bagi kru armada, sopir, dan pembimbing lapangan yang bertugas.
                  </p>
                </div>
              </div>
            </div>

            {/* Testimoni Pengalaman Jamaah */}
            <div className="space-y-6 text-left">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gold block mb-1">
                    TESTIMONI TERPILIH
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    Cerita Perjalanan Bersama Misykat Group
                  </h3>
                </div>
                <Link
                  to="/tentang-kami"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline shrink-0"
                >
                  <span>Mengenal Profil Misykat</span>
                  <ArrowRight size={14} />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {TESTIMONIALS.map((testi, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow"
                  >
                    <div className="space-y-3">
                      {/* Rating Stars */}
                      <div className="flex items-center gap-1 text-amber-500">
                        {Array.from({ length: testi.rating }).map((_, i) => (
                          <Star key={i} size={15} fill="currentColor" />
                        ))}
                      </div>

                      {/* Quote */}
                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed italic font-normal">
                        “{testi.message}”
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <h4 className="font-bold text-slate-900">{testi.name}</h4>
                        <span className="text-[11px] text-slate-500">{testi.service}</span>
                      </div>
                      <span className="text-[10px] font-medium text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200/60">
                        {testi.date}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </main>

      {/* ─── 3. BOTTOM CALL TO ACTION CONTAINER ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="relative rounded-2xl sm:rounded-3xl bg-brand-primary p-8 sm:p-12 lg:p-14 text-center text-white overflow-hidden shadow-xl border border-white/10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#730031_0%,transparent_75%)] opacity-80 pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-bold mb-4 backdrop-blur-xs border border-white/15">
              <MessageCircleHeart size={14} className="text-brand-gold" />
              <span>Komitmen Pelayanan Jamaah Sepenuh Hati</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight leading-snug mb-3">
              Ingin Merasakan Perjalanan Nyaman ke Qatar?
            </h2>

            <p className="text-xs sm:text-sm text-white/85 font-normal leading-relaxed mb-7 sm:mb-8 max-w-xl mx-auto">
              Daftarkan diri Anda untuk jadwal bus keberangkatan berikutnya atau konsultasikan kebutuhan visa Anda bersama tim Misykat Group.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <Link
                to="/jadwal-bus"
                className="w-full sm:w-auto px-6 py-3.5 !bg-brand-gold hover:brightness-110 active:scale-95 !text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Pilih Jadwal Keberangkatan</span>
                <ArrowRight size={16} />
              </Link>

              <Link
                to="/kontak"
                className="w-full sm:w-auto px-6 py-3.5 !bg-white/10 hover:!bg-white/20 active:scale-95 !text-white font-bold text-xs sm:text-sm rounded-xl transition-all border border-white/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle size={16} />
                <span>Konsultasi Layanan</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
