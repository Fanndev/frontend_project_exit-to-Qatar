import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Home,
  ArrowLeft,
  Compass,
  Bus,
  Ticket,
  MessageCircle
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white flex flex-col justify-between">
      {/* Global Shared Navbar with Solid Mode (agar logo & menu gelap terlihat kontras di background krem) */}
      <Navbar activeKey="beranda" forceSolid={true} />

      {/* ─── MAIN 404 CONTENT CONTAINER ─── */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 md:pt-36 pb-12 sm:pb-16 flex items-center justify-center">
        <div className="max-w-xl w-full text-center space-y-6 sm:space-y-8 animate-in fade-in duration-300">
          
          {/* Eyebrow Badge Pill */}
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-[10px] sm:text-xs font-bold tracking-wider uppercase">
              <Compass size={13} className="text-brand-primary" />
              <span>ERROR 404 · HALAMAN TIDAK DITEMUKAN</span>
            </div>
          </div>

          {/* 404 Visual Compact Typography */}
          <div className="relative inline-block select-none my-1">
            <span className="font-serif font-black text-7xl sm:text-8xl md:text-9xl text-slate-200/90 leading-none tracking-tight block">
              404
            </span>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center text-brand-primary">
                <Compass size={24} className="text-brand-primary sm:w-8 sm:h-8 animate-spin [animation-duration:14s]" />
              </div>
            </div>
          </div>

          {/* Headline & Description */}
          <div className="space-y-2.5 max-w-md mx-auto">
            <h1 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
              Tersesat di Luar Rute Perjalanan?
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed">
              Halaman atau tautan yang Anda tuju tidak tersedia di domain <strong>ExitByMisykat</strong>. Tautan mungkin telah diperbarui, dipindahkan, atau terdapat salah ketik pada URL.
            </p>
          </div>

          {/* Primary Action Buttons (2-Kolom Berdampingan di Mobile agar Muat Pas dalam Layar) */}
          <div className="grid grid-cols-2 gap-2.5 max-w-sm mx-auto pt-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full py-3 px-3 sm:px-5 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <ArrowLeft size={15} />
              <span>Sebelumnya</span>
            </button>

            <Link
              to="/"
              className="w-full py-3 px-3 sm:px-5 !bg-brand-primary hover:!bg-[#72112e] !text-white text-xs sm:text-sm font-bold rounded-xl shadow-2xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <Home size={15} />
              <span>Ke Beranda</span>
            </Link>
          </div>

          {/* Rute Populer / Quick Jump Cards */}
          <div className="pt-6 border-t border-slate-200/70 text-left">
            <p className="text-center text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">
              Atau kunjungi layanan utama berikut:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-lg mx-auto">
              <Link
                to="/jadwal-bus"
                className="p-3 rounded-xl bg-white border border-slate-200/80 hover:border-brand-primary/40 shadow-2xs transition-all group flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Bus size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-brand-primary transition-colors">
                    Jadwal Bus
                  </h4>
                  <span className="text-[10px] text-slate-500 block">Cek kuota kursi</span>
                </div>
              </Link>

              <Link
                to="/calculator"
                className="p-3 rounded-xl bg-white border border-slate-200/80 hover:border-brand-primary/40 shadow-2xs transition-all group flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Ticket size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-brand-primary transition-colors">
                    Lacak Visa
                  </h4>
                  <span className="text-[10px] text-slate-500 block">Status nomor paspor</span>
                </div>
              </Link>

              <Link
                to="/kontak"
                className="p-3 rounded-xl bg-white border border-slate-200/80 hover:border-brand-primary/40 shadow-2xs transition-all group flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <MessageCircle size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-brand-primary transition-colors">
                    Pusat Bantuan
                  </h4>
                  <span className="text-[10px] text-slate-500 block">Hubungi WhatsApp</span>
                </div>
              </Link>
            </div>
          </div>

        </div>
      </main>

      {/* Global Shared Footer */}
      <Footer />
    </div>
  );
}
