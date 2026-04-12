import React from "react";
import { useNavigate } from "react-router-dom";
import { Home, ArrowLeft, Search, Map } from "lucide-react";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAF9F6] font-sans antialiased flex items-center justify-center px-4">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Playfair+Display:wght@700;900&display=swap');
        :root { 
          --brand-maroon: #8D1B3D; 
          --brand-gold: #C49A3C; 
        }
        .font-serif { font-family: 'Playfair Display', serif; }
        .font-sans { font-family: 'Plus Jakarta Sans', sans-serif; }
      `}</style>

      <div className="max-w-xl w-full text-center">
        {/* Visual 404 Besar */}
        <div className="relative inline-block mb-8">
          <h1 className="text-[120px] md:text-[180px] font-serif font-black text-[#F3F1ED] leading-none select-none">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-20 h-20 md:w-32 md:h-32 bg-white rounded-3xl shadow-2xl flex items-center justify-center rotate-12 border border-slate-50">
              <Map
                size={48}
                className="text-[var(--brand-maroon)] md:w-16 md:h-16"
              />
            </div>
          </div>
        </div>

        {/* Teks Deskripsi */}
        <div className="space-y-4 mb-10">
          <h2 className="text-3xl md:text-4xl font-serif text-slate-800">
            Halaman Tidak Ditemukan
          </h2>
          <p className="text-slate-500 max-w-sm mx-auto leading-relaxed">
            Sepertinya Anda tersesat di gurun digital. Halaman yang Anda cari
            tidak ada atau telah dipindahkan.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-white text-slate-700 font-bold rounded-2xl border border-slate-200 shadow-sm hover:bg-slate-50 transition-all active:scale-95"
          >
            <ArrowLeft size={18} />
            Kembali
          </button>

          <button
            onClick={() => navigate("/")}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-[var(--brand-maroon)] text-white font-bold rounded-2xl shadow-[0_10px_20px_rgba(141,27,61,0.2)] hover:bg-[#751632] transition-all active:scale-95"
          >
            <Home size={18} />
            Ke Dashboard
          </button>
        </div>

        {/* Footer Kecil */}
        <div className="mt-16 pt-8 border-t border-slate-200/60">
          <div className="flex items-center justify-center gap-2 text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase">
            <Search size={12} />
            <span>Verifikasi URL Anda atau hubungi admin</span>
          </div>
        </div>
      </div>
    </div>
  );
}
