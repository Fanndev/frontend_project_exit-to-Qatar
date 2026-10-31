import {askGuestSupport} from "../../services/guestSupport";
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bot,
  Send,
  Phone,
  Mail,
  Clock,
  Info,
  RotateCcw,
  MapPin,
  Luggage,
  Compass,
  MessageSquare,
  ChevronRight,
  ShieldAlert,
  Headphones,
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import useStaffContactStore from "../../stores/staffContactStore";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  timestamp: string;
}

// ── PERTANYAAN POPULER & JAWABAN OTOMATIS (BRAND COHESIVE & NON-SLOP) ────────
const POPULAR_QUESTIONS = [
  {
    id: "bagasi",
    icon: <Luggage size={13} className="text-brand-primary shrink-0" />,
    label: "Kapasitas Bagasi Bus",
    query: "Berapa kapasitas bagasi yang diperbolehkan untuk keberangkatan bus ke Qatar?",
    answer: `Untuk setiap jamaah paket Exit To Qatar, diperbolehkan membawa:

• 1 koper bagasi utama (maksimal 25 kg di kompartemen bagasi bus)
• 1 tas ransel / jinjing kabin (maksimal 7 kg di dalam kabin bus)
• 1 tas paspor / barang berharga pribadi

Mohon pastikan tidak membawa barang terlarang atau cairan melebihi regulasi imigrasi perbatasan.`,
  },
  {
    id: "reentry",
    icon: <Compass size={13} className="text-brand-primary shrink-0" />,
    label: "Syarat Re-Entry Visa",
    query: "Apa saja syarat utama untuk proses re-entry visa Qatar?",
    answer: `Ketentuan utama permohonan e-Visa Transit & Re-entry Qatar bersama MisyKat:

1. Paspor RI asli dengan masa berlaku aktif minimal 6 bulan saat hari keberangkatan.
2. Pengajuan data paling lambat 120 jam sebelum jam penerbangan atau jadwal bus.
3. Melunasi tarif resmi all-in sesuai varian durasi visa yang dipilih.
4. Mematuhi batas izin tinggal (Stay Duration) yang tertera pada visa resmi.`,
  },
  {
    id: "basecamp",
    icon: <MapPin size={13} className="text-brand-primary shrink-0" />,
    label: "Lokasi Basecamp Mekkah",
    query: "Di mana titik kumpul atau basecamp keberangkatan di Mekkah?",
    answer: `Titik kumpul resmi MisyKat Group di Mekkah berada di:

📍 Kawasan Aziziyah, Mekkah Mukarramah (Dekat Akses Jamarat & Halte Bus Transit)

Petugas lapangan kami akan stand by di lokasi mulai 3 jam sebelum jadwal keberangkatan untuk verifikasi dokumen, absensi barcode e-ticket, dan penempatan nomor kursi bus.`,
  },
  {
    id: "estimasi",
    icon: <Clock size={13} className="text-brand-primary shrink-0" />,
    label: "Estimasi Waktu Perjalanan",
    query: "Berapa lama estimasi perjalanan bus dari Saudi ke Doha Qatar?",
    answer: `Perjalanan darat terbagi dalam beberapa tahapan:

• Makkah / Riyadh ke Perbatasan Abu Samra / Salwa: ± 5 – 6 jam
• Pemeriksaan Imigrasi & Bea Cukai Perbatasan: ± 2 – 3 jam (bergantung antrean perbatasan)
• Abu Samra ke Kota Doha: ± 1 – 1.5 jam

Total waktu tempuh berkisar 8 – 10 jam (dari Riyadh) atau 14 – 18 jam (dari Makkah) dengan waktu istirahat dan makan yang telah terjadwal rapi.`,
  },
];


// Helper to filter out test/demo contacts from display
const isDemoContact = (c: { name: string; phone?: string; title?: string }) => {
  const n = (c.name || "").toLowerCase();
  const t = (c.title || "").toLowerCase();
  const p = (c.phone || "").replace(/[^0-9]/g, "");
  return (
    n.includes("demo") ||
    t.includes("demo") ||
    p === "0000000000" ||
    p.startsWith("0000") ||
    p.length < 6
  );
};

const INITIAL_MESSAGES: ChatMessage[] = [{
  id: 'welcome', sender: 'bot',
  text: 'Halo! Silakan tanyakan informasi layanan, paket, atau jadwal perjalanan Anda.',
  timestamp: 'Asisten layanan MisyKat',
}];
const Kontak: React.FC = () => {
  const navigate = useNavigate();
  const { contacts, getAllContacts } = useStaffContactStore();

  useEffect(() => {
    getAllContacts();
  }, []);

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const chatRequest = useRef<AbortController | null>(null);
  useEffect(() => () => chatRequest.current?.abort(), []);

  useEffect(() => {
    const container = chatBottomRef.current?.parentElement;
    container?.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || chatRequest.current) return;

    const timeStr = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      timestamp: `${timeStr} • Anda`,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputValue("");
    setIsTyping(true);

    const controller = new AbortController();
    chatRequest.current = controller;
    try {
      const answer = await askGuestSupport(text, controller.signal);
      if (!controller.signal.aborted) setMessages(prev => [...prev, {id: `reply-${Date.now()}`,sender:'bot',text:answer,timestamp:`${timeStr} • Asisten MisyKat`}]);
    } catch {
      if (!controller.signal.aborted) setMessages(prev => [...prev, {id: `error-${Date.now()}`,sender:'bot',text:'Jawaban belum dapat dimuat. Pertanyaan Anda tetap tercatat di percakapan ini. Coba kirim lagi atau hubungi petugas pada daftar kontak.',timestamp:`${timeStr} • Asisten MisyKat`}]);
    } finally {
      if (!controller.signal.aborted) setIsTyping(false);
      if (chatRequest.current === controller) chatRequest.current = null;
    }
  };

  const handleResetChat = () => {
    chatRequest.current?.abort();
    chatRequest.current = null;
    setMessages(INITIAL_MESSAGES);
    setInputValue("");
    setIsTyping(false);
  };

  return (
    <div className="min-h-[100dvh] bg-brand-bg font-sans flex flex-col overflow-x-hidden selection:bg-brand-primary selection:text-white">
      {/* ── 1. NAVBAR RESMI ── */}
      <Navbar activeKey="kontak" />

      {/* ── 2. HERO SECTION ELEGAN (RESPONSIVE & ANTI-SLOP TYPOGRAPHY) ── */}
      <section className="relative w-full min-h-[440px] sm:min-h-[500px] lg:min-h-[560px] flex items-center justify-center overflow-hidden pt-24 sm:pt-28 lg:pt-32 pb-16 sm:pb-20 lg:pb-24 text-center text-white">
        {/* Background Image & Atmospheric Warm Sunset Layers */}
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
              className="w-full h-28 sm:h-40 md:h-52 lg:h-60 object-fill object-top select-none pointer-events-none opacity-85 mix-blend-multiply"
            />
          </div>

          {/* Brand Overlays: Darkening for text contrast + Brand Maroon Tint */}
          <div className="absolute inset-0 bg-black/40 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/25 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade ke bg-brand-bg */}
          <div className="absolute bottom-0 left-0 right-0 h-28 sm:h-40 md:h-48 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-45% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Content Container (Standard width 1280px) */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          <div className="max-w-2xl mx-auto space-y-3.5 sm:space-y-4">
            {/* Eyebrow Badge Pill */}
            <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#5A2C17]/85 backdrop-blur-md border border-[#C68D37]/50 text-[#F5DE98] text-[10px] sm:text-[11px] font-semibold tracking-widest uppercase shadow-xs">
              <span>LAYANAN PELANGGAN</span>
            </div>

            {/* Main Headline (2 Baris Berimbang) */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-serif font-bold text-white tracking-tight leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
              Pusat Bantuan &amp; Chat <br className="hidden sm:inline" />
              Support
            </h1>

            {/* Subtitle */}
            <p className="text-white/90 text-xs sm:text-sm md:text-base leading-relaxed max-w-lg mx-auto font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
              Butuh bantuan terkait visa, bagasi, atau jadwal keberangkatan? Tim kami memonitor pertanyaan Anda 24/7.
            </p>
          </div>
        </div>
      </section>

      {/* ── 3. SUB-HEADER / BREADCRUMB & STATUS BAR ── */}
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-2 sm:-mt-4 relative z-20 mb-5 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-[13px]">
          {/* Breadcrumb Links */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-medium text-slate-500">
            <Link to="/" className="hover:text-brand-primary transition-colors">
              Beranda
            </Link>
            <span className="text-slate-300">/</span>
            <span className="text-slate-900 font-semibold">Pusat Bantuan &amp; Kontak</span>
          </nav>

          {/* System Status Pill Indicator */}
          <div className="flex items-center gap-2 self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-2xs">
            <span className="text-xs text-slate-700 font-medium">
              Semua Kanal Dukungan Beroperasi Normal
            </span>
          </div>
        </div>
      </div>

      {/* ── 4. MAIN CONTENT CONTAINER (2 COLUMNS: LIST ADMIN KIRI, CHATBOT KANAN) ── */}
      <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-20 pb-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

          {/* ── LEFT COLUMN: OFFICIAL CONTACT DIRECTORY (5 COLS) ── */}
          <div className="lg:col-span-5 space-y-5">
            {/* ── CARD 1: HOTLINE PETUGAS LAPANGAN (DARURAT & 24 JAM) ── */}
            <div className="bg-white border border-amber-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200/80 text-amber-900 text-[10px] font-bold tracking-wider uppercase">
                  <span>DARURAT &amp; 24 JAM</span>
                </div>
                <span className="text-[11px] font-semibold text-amber-800">Prioritas Perbatasan</span>
              </div>

              <div>
                <h3 className="font-serif font-bold text-lg text-slate-900">
                  Hotline Petugas Lapangan
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Jalur cepat khusus kendala paspor/visa di perbatasan Abu Samra atau tertinggal rombongan bus.
                </p>
              </div>

              {/* Contacts List */}
              <div className="space-y-2.5 pt-1">
                {/* Petugas Doha */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 hover:border-brand-primary/30 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Phone size={16} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        PETUGAS DOHA, QATAR
                      </p>
                      <span className="font-bold text-slate-900 text-xs sm:text-sm font-mono block">
                        +974 5512 8901
                      </span>
                    </div>
                  </div>
                  <a
                    href="https://wa.me/97455128901?text=Halo%20Petugas%20Doha%20Exit%20to%20Qatar,%20saya%20membutuhkan%20bantuan%20lapangan%20segera..."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-2xs active:scale-95 transition-all"
                  >
                    <span>Hubungi</span>
                  </a>
                </div>

                {/* Koordinator Saudi */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/80 border border-slate-200/70 hover:border-brand-primary/30 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Phone size={16} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        KOORDINATOR SAUDI ARABIA
                      </p>
                      <span className="font-bold text-slate-900 text-xs sm:text-sm font-mono block">
                        +966 54 812 3904
                      </span>
                    </div>
                  </div>
                  <a
                    href="https://wa.me/966548123904?text=Halo%20Koordinator%20Saudi%20Exit%20to%20Qatar,%20saya%20membutuhkan%20bantuan%20lapangan%20segera..."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-2xs active:scale-95 transition-all"
                  >
                    <span>Hubungi</span>
                  </a>
                </div>
              </div>
            </div>

            {/* ── CARD 2: TIM ADMIN MISYKAT (WHATSAPP RESMI) ── */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-serif font-bold text-lg sm:text-xl text-slate-900">
                    Tim Admin MisyKat
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Konsultasi layanan, verifikasi dokumen, dan jadwal keberangkatan.
                  </p>
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-brand-primary/10 text-brand-primary font-bold text-[11px] shrink-0">
                  WhatsApp Resmi
                </span>
              </div>

              {/* Staff List */}
              <div className="space-y-3">
                {/* Staff 1: Mas Gema */}
                <div className="p-3.5 rounded-xl bg-slate-50/60 border border-slate-200/80 hover:border-brand-primary/30 transition-all space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-primary to-[#730031] text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                        G
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 font-serif leading-tight">Mas Gema</h4>
                        <p className="text-[11px] text-slate-500 font-normal">
                          Koordinator Lapangan &amp; Armada Bus
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 shrink-0">
                      08.00 - 22.00 WAS
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                    <span className="text-xs font-mono font-semibold text-slate-700">
                      WA: 0812-3779-3902
                    </span>
                    <a
                      href="https://wa.me/6281237793902?text=Halo%20Mas%20Gema,%20saya%20ingin%20konsultasi%20mengenai%20armada%20bus%20dan%20keberangkatan..."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00A884] hover:bg-[#008f70] text-white font-semibold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      <span>Chat WhatsApp</span>
                    </a>
                  </div>
                </div>

                {/* Staff 2: Mba Astria */}
                <div className="p-3.5 rounded-xl bg-slate-50/60 border border-slate-200/80 hover:border-brand-primary/30 transition-all space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-600 to-amber-700 text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                        A
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 font-serif leading-tight">Mba Astria</h4>
                        <p className="text-[11px] text-slate-500 font-normal">
                          Konsultasi Visa &amp; Administrasi
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 shrink-0">
                      09.00 - 20.00 WAS
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                    <span className="text-xs font-mono font-semibold text-slate-700">
                      WA Layanan Konsultasi
                    </span>
                    <a
                      href="https://wa.me/628131937564?text=Halo%20Mba%20Astria,%20saya%20ingin%20konsultasi%20mengenai%20pengurusan%20visa%20dan%20administrasi..."
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00A884] hover:bg-[#008f70] text-white font-semibold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      <span>Chat WhatsApp</span>
                    </a>
                  </div>
                </div>

                {/* Additional contacts from backend store (Strictly non-demo) */}
                {contacts
                  .filter(
                    (c) =>
                      c.is_active &&
                      !c.is_urgent &&
                      !isDemoContact(c) &&
                      !c.name.toLowerCase().includes("gema") &&
                      !c.name.toLowerCase().includes("astria")
                  )
                  .map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl bg-slate-50/60 border border-slate-200/80 hover:border-brand-primary/30 transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0">
                            {c.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-slate-900 font-serif leading-tight">{c.name}</h4>
                            <p className="text-[11px] text-slate-500 font-normal">
                              {c.title}
                            </p>
                          </div>
                        </div>
                        {c.saudi_shift && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 shrink-0">
                            {c.saudi_shift.replace("Saudi :", "").trim()}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                        <span className="text-xs font-mono font-semibold text-slate-700">
                          WA: {c.phone}
                        </span>
                        <a
                          href={`https://wa.me/${c.phone.replace(/[^0-9]/g, "")}?text=Halo%20Admin%20${encodeURIComponent(c.name)},%20saya%20ingin%20konsultasi%20layanan%20Exit%20to%20Qatar...`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00A884] hover:bg-[#008f70] text-white font-semibold text-xs shadow-2xs active:scale-95 transition-all cursor-pointer"
                        >
                          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                          </svg>
                          <span>Chat WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* ── CARD 3: PENGADUAN & KOTAK SARAN ── */}
            <div className="bg-gradient-to-br from-brand-primary/5 via-white to-brand-primary/5 border border-brand-primary/20 rounded-2xl p-5 sm:p-6 shadow-xs flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0 shadow-2xs">
                <Mail size={20} />
              </div>
              <div className="flex-1 space-y-1">
                <h3 className="font-serif font-bold text-base sm:text-lg text-slate-900">
                  Pengaduan &amp; Kotak Saran
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Kritik dan masukan Anda sangat berharga untuk meningkatkan kualitas armada bus dan pendampingan petugas kami.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigate("/pesan-dan-kesan")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-[#730031] text-white font-semibold text-xs shadow-2xs transition-all active:scale-95 cursor-pointer"
                  >
                    <MessageSquare size={13} />
                    <span>Kirim Masukan</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN: MISYKAT AI BOT CHAT WIDGET (7 COLS, STICKY ON DESKTOP) ── */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
              {/* Bot Widget Header */}
              <div className="p-4 sm:p-5 bg-white border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center font-bold text-brand-primary shadow-2xs">
                      <Bot size={22} />
                    </div>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-sm sm:text-base text-slate-900">
                        MisyKat AI Bot
                      </h3>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold text-[10px]">
                        AI V2.4
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 font-normal">
                      Asisten Virtual Operasional &amp; Keberangkatan
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[10px] sm:text-[11px] border border-emerald-200/60">
                    <span>Online 24/7</span>
                  </span>
                  <p className="text-[10px] text-slate-400 font-normal mt-0.5">
                    Respon instan real-time
                  </p>
                </div>
              </div>

              {/* Notice Banner */}
              <div className="bg-[#FAF8F5] border-b border-[#EFE9DF] px-4 sm:px-5 py-2.5 text-[11px] sm:text-xs text-slate-600 flex items-center gap-2 font-normal">
                <Info size={14} className="text-brand-gold shrink-0" />
                <span>Dukungan otomatis untuk rute bus Riyadh, Jeddah, Mekkah &amp; perbatasan Abu Samra.</span>
              </div>

              {/* Chat Messages Scroll Container */}
              <div className="h-[420px] sm:h-[480px] lg:h-[520px] p-4 sm:p-5 space-y-3.5 overflow-y-auto bg-slate-50/40">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`flex items-end gap-2 max-w-[92%] sm:max-w-[85%] ${
                        msg.sender === "user" ? "flex-row-reverse" : "flex-row"
                      }`}
                    >
                      {/* Avatar */}
                      {msg.sender === "bot" ? (
                        <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-2xs mb-0.5">
                          <Bot size={15} />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs mb-0.5">
                          U
                        </div>
                      )}

                      {/* Message Bubble */}
                      <div
                        className={`rounded-2xl p-3 sm:p-3.5 text-xs sm:text-[13px] leading-relaxed ${
                          msg.sender === "user"
                            ? "bg-brand-primary text-white rounded-tr-xs shadow-2xs font-normal"
                            : "bg-white text-slate-800 border border-slate-200/80 rounded-tl-xs shadow-2xs whitespace-pre-line font-normal"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>

                    {/* Timestamp */}
                    <span
                      className={`text-[10px] text-slate-400 font-normal mt-1 px-0.5 ${
                        msg.sender === "user" ? "text-right pr-1" : "text-left pl-10"
                      }`}
                    >
                      {msg.timestamp}
                    </span>
                  </div>
                ))}

                {/* Quick Suggestion Pills */}
                {messages.length <= 3 && (
                  <div className="pt-2 pl-10 space-y-2">
                    <p className="text-[11px] font-semibold text-slate-700">
                      Pertanyaan Populer:
                    </p>
                    <div className="flex flex-wrap gap-1.5 sm:gap-2">
                      {POPULAR_QUESTIONS.map((pq) => (
                        <button
                          key={pq.id}
                          type="button"
                          onClick={() => handleSendMessage(pq.query)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-brand-primary hover:border-brand-primary/40 text-xs font-medium shadow-2xs transition-colors cursor-pointer"
                        >
                          {pq.icon}
                          <span>{pq.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Typing Loader Indicator */}
                {isTyping && (
                  <div className="flex items-center gap-2 pl-10">
                    <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Bot size={15} />
                    </div>
                    <div className="bg-white border border-slate-200/80 rounded-xl rounded-tl-xs px-3.5 py-2.5 shadow-2xs">
                      <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce"></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-bounce [animation-delay:0.4s]"></span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={chatBottomRef} />
              </div>

              {/* Chat Input Area */}
              <div className="p-3 sm:p-4 border-t border-slate-100 bg-white space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="flex-1 bg-white rounded-xl border border-slate-300 focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/15 pl-4 pr-1.5 py-1.5 flex items-center shadow-2xs transition-all">
                    <input
                      type="text"
                      maxLength={1000}
                      placeholder="Tulis pertanyaan Anda seputar bus, visa, atau rute..."
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      className="w-full bg-transparent border-0 outline-none text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 font-normal p-0 shadow-none focus:ring-0"
                    />
                    <button
                      type="submit"
                      disabled={!inputValue.trim() || isTyping}
                      aria-label="Kirim Pesan"
                      className="w-9 h-9 rounded-lg bg-brand-primary hover:bg-[#730031] text-white flex items-center justify-center shrink-0 shadow-xs active:scale-95 transition-all disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer ml-1"
                    >
                      <Send size={15} className="ml-0.5" />
                    </button>
                  </div>
                </form>

                {/* Subtext & Reset History */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-normal px-1">
                  <span>Asisten menjawab pertanyaan umum. Gunakan Lacak Visa untuk status pendaftaran.</span>
                  <button
                    type="button"
                    onClick={handleResetChat}
                    className="inline-flex items-center gap-1.5 text-slate-500 hover:text-brand-primary font-normal underline transition-colors cursor-pointer"
                  >
                    <RotateCcw size={11} />
                    <span>Bersihkan riwayat</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* ── 5. FOOTER RESMI ── */}
      <Footer />
    </div>
  );
};

export default Kontak;
