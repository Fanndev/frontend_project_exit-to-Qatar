import React from "react";
import { MessageCircle, ShieldCheck, AlertCircle, HelpCircle } from "lucide-react";
import Navbar from "../../components/guest/Navbar";

const RefundPage: React.FC = () => {
  const adminWhatsAppNumber = "6282339543018";
  
  // Format pesan template WhatsApp agar rapi dan user tinggal isi detail
  const messageTemplate = encodeURIComponent(
    "Halo Admin ExitByMisykat,\n\nSaya ingin mengajukan permohonan pembatalan/refund untuk keberangkatan saya. Berikut data pendaftaran saya:\n\n- Nomor Invoice: [Isi Nomor Invoice]\n- Nama Lengkap: [Isi Nama Anda]\n- Alasan Pengajuan: [Isi Alasan Refund]\n\nMohon bantuannya untuk memproses pengajuan ini. Terima kasih."
  );

  const whatsappUrl = `https://wa.me/${adminWhatsAppNumber}?text=${messageTemplate}`;

  return (
    <div className="min-h-screen bg-[#FDFDFD] font-sans selection:bg-[#8B1E3F] selection:text-white pb-32">
      {/* Gunakan Navbar global terpadu */}
      <Navbar activeKey="beranda" />

      {/* Hero Header Section */}
      <div className="bg-[#8B1E3F] text-white pt-28 pb-16 px-6 lg:px-8 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -ml-32 -mt-32" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-white/5 rounded-full -mr-40 -mb-40" />
        
        <div className="max-w-2xl mx-auto space-y-4 relative z-10">
          <span className="text-[10px] bg-white/20 text-white font-extrabold uppercase px-3 py-1 rounded-full border border-white/10 tracking-widest">
            Customer Care
          </span>
          <h1 className="text-3xl lg:text-5xl font-black tracking-tight leading-none">
            Pusat Pembatalan & Refund
          </h1>
          <p className="text-white/70 text-sm lg:text-base max-w-lg mx-auto font-medium">
            Prosedur pembatalan, rescheduling, dan pengembalian dana dilakukan langsung melalui Layanan Pelanggan via WhatsApp demi keamanan data Anda.
          </p>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-6 mt-12 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Warning/Important Alert */}
        <div className="bg-amber-50 border border-amber-100 rounded-[28px] p-6 flex gap-4">
          <AlertCircle size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-black text-amber-900 uppercase tracking-widest">Kebijakan Pembatalan</h4>
            <p className="text-xs text-amber-700 leading-relaxed font-semibold">
              Refund hanya dapat diajukan untuk transaksi dengan status pembayaran <span className="underline">DP Paid</span> atau <span className="underline">Fully Paid</span>. Proses verifikasi dan persetujuan memakan waktu maksimal 3x24 jam kerja setelah dokumen lengkap diterima.
            </p>
          </div>
        </div>

        {/* Steps Checklist Card */}
        <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm space-y-6">
          <h3 className="text-base font-black text-gray-900 border-b border-gray-50 pb-4">
            Dokumen & Informasi yang Wajib Disiapkan
          </h3>
          
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#8B1E3F]/10 flex items-center justify-center shrink-0 text-[#8B1E3F] font-black text-xs">
                1
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800">Nomor Invoice Resmi</h4>
                <p className="text-xs text-gray-400 font-medium">Contoh: INV-YYYYMMDD-XXXXXX</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#8B1E3F]/10 flex items-center justify-center shrink-0 text-[#8B1E3F] font-black text-xs">
                2
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800">Identitas Diri (KTP / Paspor)</h4>
                <p className="text-xs text-gray-400 font-medium">Foto identitas jamaah yang ingin dibatalkan</p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#8B1E3F]/10 flex items-center justify-center shrink-0 text-[#8B1E3F] font-black text-xs">
                3
              </div>
              <div>
                <h4 className="text-sm font-bold text-gray-800">Alasan & Rekening Refund</h4>
                <p className="text-xs text-gray-400 font-medium">Alasan detail pembatalan beserta rekening bank tujuan transfer refund</p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Button */}
        <div className="space-y-4">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-[#8B1E3F] hover:bg-[#781835] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-950/20"
          >
            <MessageCircle size={20} />
            Hubungi Customer Care via WA
          </a>
          
          <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
            <ShieldCheck size={14} className="text-emerald-500" />
            Layanan Resmi & Aman Terenkripsi
          </div>
        </div>

        {/* FAQ Quick Links */}
        <div className="bg-gray-50 rounded-[28px] p-6 space-y-3 border border-gray-100">
          <div className="flex items-center gap-2 text-xs font-black text-gray-500 uppercase tracking-widest">
            <HelpCircle size={16} /> FAQ & Bantuan
          </div>
          <p className="text-xs text-gray-400 leading-relaxed font-medium">
            Butuh bantuan lain terkait pemindahan paket (reschedule) atau status deposit? Silakan tanyakan langsung ke admin kami melalui tombol WhatsApp di atas.
          </p>
        </div>
      </div>
    </div>
  );
};

export default RefundPage;
