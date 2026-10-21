import React, { useEffect } from "react";
import { MessageCircle, FileText, Coins, AlertCircle, HelpCircle } from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import { useSettingsStore } from "../../stores/settingsStore";

const RefundPage: React.FC = () => {
  const { settings, fetchSettings } = useSettingsStore();

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const adminWhatsAppNumber = (settings?.ADMIN_WA || settings?.COMPANY_WA || "628131937564").replace(/\D/g, "");
  
  const messageTemplate = encodeURIComponent(
    "Halo Admin Misykat, saya ingin mengajukan refund untuk pendaftaran Exit to Qatar. Berikut data saya..."
  );

  const whatsappUrl = `https://wa.me/${adminWhatsAppNumber}?text=${messageTemplate}`;

  return (
    <div className="min-h-screen bg-[#FDFDFD] font-sans selection:bg-[#8B1E3F] selection:text-white pb-0 flex flex-col justify-between">
      {/* Navbar global */}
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
            Pengajuan Pengembalian Dana (Refund)
          </h1>
          <p className="text-white/70 text-sm lg:text-base max-w-lg mx-auto font-medium">
            Sesuai kebijakan terbaru, proses pembatalan dan refund dilakukan secara manual melalui koordinasi langsung via WhatsApp demi keamanan dan kecepatan pencairan.
          </p>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-6 mt-12 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Kebijakan Alert */}
        <div className="bg-amber-50 border border-amber-100 rounded-[28px] p-6 flex gap-4">
          <AlertCircle size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-black text-amber-900 uppercase tracking-widest">Catatan Kebijakan</h4>
            <p className="text-xs text-amber-700 leading-relaxed font-semibold">
              Refund hanya diproses untuk transaksi sah yang terdaftar dalam sistem. Proses peninjauan berkas hingga transfer dana membutuhkan waktu 3-5 hari kerja.
            </p>
          </div>
        </div>

        {/* 3-Step Timeline Guide */}
        <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm space-y-6">
          <h3 className="text-base font-black text-gray-900 border-b border-gray-50 pb-4">
            Alur Pengajuan Refund
          </h3>
          
          <div className="space-y-6 relative before:absolute before:left-6 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100">
            {/* Step 1 */}
            <div className="flex gap-4 relative z-10">
              <div className="w-12 h-12 rounded-full bg-[#8B1E3F]/10 flex items-center justify-center shrink-0 text-[#8B1E3F]">
                <FileText size={20} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-gray-800">1. Siapkan Dokumen</h4>
                <p className="text-xs text-gray-400 font-semibold leading-relaxed">
                  Siapkan Nomor Invoice pendaftaran Anda, serta foto identitas resmi (KTP atau halaman depan Paspor) untuk proses validasi data.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-4 relative z-10">
              <div className="w-12 h-12 rounded-full bg-[#8B1E3F]/10 flex items-center justify-center shrink-0 text-[#8B1E3F]">
                <MessageCircle size={20} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-gray-800">2. Hubungi Admin Misykat</h4>
                <p className="text-xs text-gray-400 font-semibold leading-relaxed">
                  Klik tombol ajukan refund di bawah untuk terhubung langsung secara resmi dengan bagian keuangan kami via WhatsApp.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-4 relative z-10">
              <div className="w-12 h-12 rounded-full bg-[#8B1E3F]/10 flex items-center justify-center shrink-0 text-[#8B1E3F]">
                <Coins size={20} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-gray-800">3. Proses Verifikasi & Pencairan</h4>
                <p className="text-xs text-gray-400 font-semibold leading-relaxed">
                  Tim admin akan memverifikasi dokumen Anda dan segera mencairkan dana refund ke rekening bank tujuan Anda dalam beberapa hari kerja.
                </p>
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
            className="w-full bg-[#8B1E3F] hover:bg-opacity-90 active:scale-95 text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-xl shadow-rose-950/20 text-center"
          >
            <MessageCircle size={20} />
            Ajukan Refund via WhatsApp Admin
          </a>
        </div>

        {/* FAQ Helper Panel */}
        <div className="bg-gray-50 rounded-[28px] p-6 space-y-3 border border-gray-100">
          <div className="flex items-center gap-2 text-xs font-black text-gray-500 uppercase tracking-widest">
            <HelpCircle size={16} /> Butuh Info Tambahan?
          </div>
          <p className="text-xs text-gray-400 leading-relaxed font-medium">
            Jika Anda memiliki pertanyaan tentang status pemotongan, reschedule perjalanan, atau masalah administrasi lainnya, silakan tanyakan kepada admin pendamping Anda.
          </p>
        </div>
      </div>

      {/* --- FOOTER --- */}
      <Footer className="mt-16" />
    </div>
  );
};

export default RefundPage;
