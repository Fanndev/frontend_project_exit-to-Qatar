import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  MessageCircle,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Calendar,
  HelpCircle,
  ChevronDown,
  ArrowRight,
  Send,
  Building2,
  Copy,
  Check
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import { useSettingsStore } from "../../stores/settingsStore";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: "Berapa lama proses verifikasi hingga pencairan dana refund?",
    answer:
      "Proses verifikasi dokumen hingga pencairan dana ke rekening bank Anda membutuhkan waktu estimasi 3 hingga 5 hari kerja setelah data pengajuan dinyatakan lengkap dan terverifikasi oleh bagian keuangan Misykat Group."
  },
  {
    question: "Apakah komponen visa yang sudah terbit dapat di-refund?",
    answer:
      "Komponen e-visa Qatar resmi yang sudah diproses dan disetujui oleh sistem imigrasi negara tujuan bersifat non-refundable (tidak dapat ditarik kembali). Namun, biaya transportasi bus dan fasilitas hotel yang belum terpakai dapat dihitung pengembaliannya sesuai tenggat waktu pengajuan."
  },
  {
    question: "Bisakah saya mengajukan Reschedule (Pindah Tanggal) sebagai ganti Refund?",
    answer:
      "Tentu saja. Kami sangat menyarankan opsi Reschedule jika jadwal perjalanan Anda tertunda. Pengajuan pindah tanggal dapat dikoordinasikan langsung ke admin sebelum manifes armada ditutup, sehingga Anda terhindar dari pemotongan biaya pembatalan."
  },
  {
    question: "Dokumen apa saja yang wajib saya sertakan saat pengajuan?",
    answer:
      "Anda hanya perlu menyiapkan foto KTP atau halaman depan Paspor terdaftar, Nomor Invoice resmi pendaftaran Misykat, serta nomor rekening bank tujuan pencairan atas nama jemaah yang bersangkutan."
  }
];

const RefundPage: React.FC = () => {
  const { settings, fetchSettings } = useSettingsStore();

  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(0);
  const [copiedTemplate, setCopiedTemplate] = useState<boolean>(false);
  const [copyError, setCopyError] = useState('');

  // Form helper state untuk template WhatsApp interaktif
  const [namaJamaah, setNamaJamaah] = useState("");
  const [nomorInvoice, setNomorInvoice] = useState("");
  const [alasanRefund, setAlasanRefund] = useState("");
  const [rekeningTujuan, setRekeningTujuan] = useState("");

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const adminWhatsAppNumber = (
    settings?.ADMIN_WA ||
    settings?.COMPANY_WA ||
    "628131937564"
  ).replace(/\D/g, "");

  // Buat isi pesan WA terstruktur
  const generateMessage = () => {
    return (
      `Halo Bagian Keuangan MisyKat Group, saya ingin mengajukan proses Refund / Pembatalan tiket pendaftaran Exit to Qatar.\n\n` +
      `*DATA PENGAJUAN REFUND:*\n` +
      `• Nama Jamaah: ${namaJamaah.trim() || "-"}\n` +
      `• No. Invoice / Paspor: ${nomorInvoice.trim() || "-"}\n` +
      `• Alasan Pembatalan: ${alasanRefund.trim() || "-"}\n` +
      `• Rekening Tujuan: ${rekeningTujuan.trim() || "-"}\n\n` +
      `Mohon dibantu proses verifikasi berkas dan estimasi pencairan dananya. Terima kasih.`
    );
  };

  const whatsappUrl = `https://wa.me/${adminWhatsAppNumber}?text=${encodeURIComponent(
    generateMessage()
  )}`;

  const handleCopyTemplate = async () => {
    setCopyError('');
    try {
      await navigator.clipboard.writeText(generateMessage());
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 2500);
    } catch {
      setCopiedTemplate(false);
      setCopyError('Teks belum dapat disalin. Izinkan akses clipboard atau gunakan tombol WhatsApp untuk membuka format pesan.');
    }
  };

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
              <Building2 size={13} className="text-[#F5DE98]" />
              <span>LAYANAN KEUANGAN &amp; KEBIJAKAN REFUND</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[50px] font-serif font-bold text-white tracking-tight leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
              Pengajuan &amp; Kebijakan<br className="hidden sm:inline" /> Pengembalian Dana (Refund)
            </h1>

            {/* Subtitle */}
            <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
              Informasi resmi terkait prosedur pembatalan, validasi berkas identitas, perhitungan biaya, serta alur pencairan dana secara transparan melalui tim keuangan MisyKat Group.
            </p>
          </div>
        </div>
      </section>

      {/* ─── 2. MAIN CONTENT (2-COLUMN GRID) ─── */}
      <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-20 -mt-6 sm:-mt-8 mb-16 lg:mb-20">

        {/* Catatan Kebijakan Singkat */}
        <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-4 sm:p-5 mb-8 flex items-start gap-3.5 shadow-2xs">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-300/60 mt-0.5">
            <AlertCircle size={18} />
          </div>
          <div className="space-y-1 text-left">
            <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
              Ketentuan Pelayanan Pengembalian Dana
            </h4>
            <p className="text-xs sm:text-[13px] text-amber-900/90 leading-relaxed font-normal">
              Demi keamanan transaksi dan pencegahan fraud, pengajuan refund diproses secara resmi melalui verifikasi tim keuangan MisyKat Group. Pastikan rekening tujuan pencairan dana sama dengan nama jemaah yang terdaftar di invoice.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* ─── LEFT COLUMN: ALUR 3 LANGKAH & TEMPLATE FORM WA ─── */}
          <div className="lg:col-span-7 space-y-8 text-left">

            {/* Card 1: Alur 3 Langkah Resmi */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs">
              <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-primary bg-brand-primary/10 px-2.5 py-0.5 rounded-md inline-block mb-1.5">
                    PROSEDUR RESMI
                  </span>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    Alur 3 Langkah Pengajuan Refund
                  </h2>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                  <Clock size={14} className="text-slate-400" />
                  <span>Estimasi 3–5 Hari Kerja</span>
                </div>
              </div>

              <div className="space-y-6">
                {/* Step 1 */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-sm shrink-0 border border-brand-primary/20">
                    01
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      Siapkan Data Identitas &amp; Invoice
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed font-normal">
                      Siapkan Nomor Invoice resmi dari MisyKat (contoh: <code>INV-2026-XXXX</code>), foto KTP atau halaman depan Paspor asli yang digunakan saat pendaftaran.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm shrink-0 border border-amber-200">
                    02
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      Hubungi Admin Keuangan via WhatsApp
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed font-normal">
                      Kirimkan data permohonan melalui form template di bawah ini langsung ke WhatsApp Helpdesk Keuangan resmi MisyKat Group.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0 border border-emerald-200">
                    03
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      Verifikasi Data &amp; Pencairan Rekening
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed font-normal">
                      Bagian keuangan memverifikasi manifes armada dan mentransfer dana pengembalian ke rekening bank tujuan Anda dengan konfirmasi bukti transfer resmi.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Interactive WhatsApp Template Generator */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/80 inline-block mb-1.5">
                  FORM PENGIRIMAN DATA
                </span>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900">
                  Lengkapi Data Permohonan Refund
                </h3>
                <p className="text-xs text-slate-500 font-normal">
                  Isi informasi di bawah untuk menyusun format pesan WhatsApp otomatis yang siap dikirim ke admin.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Nama Lengkap Jamaah
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Muhammad Ihsan"
                    className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
                    value={namaJamaah}
                    onChange={(e) => setNamaJamaah(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    No. Invoice / Nomor Paspor
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: INV-2026-00123 / A1234567"
                    className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 uppercase outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
                    value={nomorInvoice}
                    onChange={(e) => setNomorInvoice(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Alasan Pembatalan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Perubahan jadwal dinas / kesehatan"
                    className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
                    value={alasanRefund}
                    onChange={(e) => setAlasanRefund(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Nama Bank &amp; No. Rekening Tujuan
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: BCA 1234567890 a/n M. Ihsan"
                    className="w-full bg-slate-50/50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 transition-all"
                    value={rekeningTujuan}
                    onChange={(e) => setRekeningTujuan(e.target.value)}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:flex-1 px-6 py-3.5 !bg-brand-primary hover:!bg-[#72112e] active:scale-[0.98] !text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <MessageCircle size={16} />
                  <span>Kirim Pengajuan via WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyTemplate}
                  className="w-full sm:w-auto px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200/80 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {copiedTemplate ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                  <span>{copiedTemplate ? "Teks Disalin!" : "Salin Format"}</span>
                  </button>
                  {copyError && <p role="alert" className="text-xs text-rose-700">{copyError}</p>}
              </div>
            </div>

          </div>

          {/* ─── RIGHT COLUMN: KEBIJAKAN WAKTU, RESCHEDULE & FAQ ─── */}
          <div className="lg:col-span-5 space-y-6 text-left">

            {/* Card 1: Kebijakan Waktu Pengajuan */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200/80 inline-block mb-1.5">
                  KETENTUAN WAKTU
                </span>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900">
                  Kebijakan Pembatalan Perjalanan
                </h3>
                <p className="text-xs text-slate-500 font-normal">
                  Besaran potongan ditentukan berdasarkan jeda waktu pengajuan sebelum tanggal keberangkatan bus:
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    &gt;7
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">
                      Lebih dari 7 Hari Sebelum Keberangkatan
                    </h5>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                      Potongan biaya administrasi minimal untuk pemrosesan tiket bus dan sistem.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    3-7
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">
                      3 hingga 7 Hari Sebelum Keberangkatan
                    </h5>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                      Potongan komponen biaya akomodasi dan reservasi kursi bus yang telah terkonfirmasi.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    &lt;3
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">
                      Kurang dari 3 Hari Sebelum Keberangkatan
                    </h5>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                      E-Visa Qatar dan manifes resmi telah diterbitkan ke perbatasan (non-refundable).
                    </p>
                  </div>
                </div>
              </div>

              {/* Opsi Reschedule Recommendation */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-[#FFF9EE] border border-amber-200/70 text-xs text-amber-950 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <Calendar size={15} />
                  <span>Lebih Hemat dengan Opsi Reschedule</span>
                </div>
                <p className="text-[11px] text-slate-700 leading-relaxed font-normal">
                  Jika Anda terkendala waktu, kami sarankan untuk mengajukan pergeseran tanggal keberangkatan tanpa pemotongan biaya tiket pokok.
                </p>
              </div>
            </div>

            {/* Card 2: FAQ Accordion */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200/80 inline-block mb-1.5">
                  BANTUAN &amp; FAQ
                </span>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900">
                  Pertanyaan Seputar Refund
                </h3>
              </div>

              <div className="space-y-2">
                {FAQS.map((faq, idx) => {
                  const isOpen = faqOpenIndex === idx;
                  return (
                    <div
                      key={idx}
                      className="border border-slate-200/70 rounded-xl overflow-hidden transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setFaqOpenIndex(isOpen ? null : idx)}
                        className="w-full p-3.5 text-left flex items-center justify-between gap-3 bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-bold text-slate-800 leading-snug">
                          {faq.question}
                        </span>
                        <ChevronDown
                          size={15}
                          className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="p-3.5 pt-0 text-xs text-slate-600 leading-relaxed font-normal bg-slate-50/50">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* ─── 3. BOTTOM CALL TO ACTION CONTAINER ─── */}
      <section className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="relative rounded-2xl sm:rounded-3xl bg-brand-primary p-8 sm:p-12 lg:p-14 text-center text-white overflow-hidden shadow-xl border border-white/10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#730031_0%,transparent_75%)] opacity-80 pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-bold mb-4 backdrop-blur-xs border border-white/15">
              <MessageCircle size={13} className="text-brand-gold" />
              <span>Helpdesk Finansial MisyKat Group</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight leading-snug mb-3">
              Ada Kendala Lain Terkait Pembayaran?
            </h2>

            <p className="text-xs sm:text-sm text-white/85 font-normal leading-relaxed mb-7 sm:mb-8 max-w-xl mx-auto">
              Customer service kami siap mendengarkan dan membantu mencari solusi terbaik untuk setiap perjalanan Anda.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3.5 !bg-brand-gold hover:brightness-110 active:scale-95 !text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle size={16} />
                <span>Chat Bagian Keuangan</span>
              </a>

              <Link
                to="/kontak"
                className="w-full sm:w-auto px-6 py-3.5 !bg-white/10 hover:!bg-white/20 active:scale-95 !text-white font-bold text-xs sm:text-sm rounded-xl transition-all border border-white/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <HelpCircle size={16} />
                <span>Pusat Bantuan Umum</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  );
};

export default RefundPage;
