import React from "react";
import {
  Bot,
  Send,
  PhoneCall,
  Mail
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import useStaffContactStore from "../../stores/staffContactStore";
import type { StaffContact } from "../../types/staffContact";
import { company } from "../../config/company";

const BACKEND_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api").replace(/\/api\/?$/, "");

const getPhoto = (contact: StaffContact) => {
  if (contact.photo) {
    if (contact.photo.startsWith("http")) return contact.photo;
    return `${BACKEND_BASE}${contact.photo.startsWith("/") ? "" : "/"}${contact.photo}`;
  }
  const name = contact.name.toLowerCase();
  if (name.includes("alya")) return "/assets/alya.jpeg";
  if (name.includes("desi")) return "/assets/desi.jpeg";
  if (name.includes("masyithah") || name.includes("nurmasyithah")) return "/assets/Masyithah.jpeg";
  return "";
};

const defaultContacts: StaffContact[] = [
  {
    id: -1,
    name: "Lalu Dhika Ido Sukmajati",
    title: "Direktur Operasional",
    phone: company.whatsappNumber,
    is_urgent: true,
    description: "Melayani kebutuhan yang bersifat urgent dan memerlukan keputusan cepat.",
    saudi_shift: "",
    egypt_shift: "",
    wib_shift: "",
    photo: null,
    is_active: true,
    is_complaint_recipient: false,
    order: 0,
    created_at: "",
    updated_at: ""
  },
  {
    id: -2,
    name: "Alya Fathiah Lestari",
    title: "Admin Operasional Visa dan Sistem",
    phone: "6282148578305",
    is_urgent: false,
    description: "",
    saudi_shift: "Saudi : 08.00 – 16.00",
    egypt_shift: "Mesir : 08.00 – 16.00",
    wib_shift: "WIB (Jakarta) : 12.00 – 20.00",
    photo: null,
    is_active: true,
    is_complaint_recipient: true,
    order: 1,
    created_at: "",
    updated_at: ""
  },
  {
    id: -3,
    name: "Desi Nurbaeni",
    title: "Admin Hotel dan Akomodasi",
    phone: "201508929659",
    is_urgent: false,
    description: "",
    saudi_shift: "Saudi : 16.00 – 00.00",
    egypt_shift: "Mesir : 16.00 – 00.00",
    wib_shift: "WIB (Jakarta) : 20.00 – 04.00",
    photo: null,
    is_active: true,
    is_complaint_recipient: false,
    order: 2,
    created_at: "",
    updated_at: ""
  },
  {
    id: -4,
    name: "Nurmasyithah",
    title: "Admin Tiketing, Siskopatuh & Vaksin.",
    phone: "6281909672020",
    is_urgent: false,
    description: "",
    saudi_shift: "Saudi : 00.00 – 08.00",
    egypt_shift: "Mesir : 00.00 – 08.00",
    wib_shift: "WIB (Jakarta) : 04.00 – 12.00",
    photo: null,
    is_active: true,
    is_complaint_recipient: false,
    order: 3,
    created_at: "",
    updated_at: ""
  }
];

const Kontak: React.FC = () => {
  const { contacts, getAllContacts } = useStaffContactStore();

  React.useEffect(() => {
    getAllContacts();
  }, []);

  const displayList = contacts.length > 0 ? contacts : defaultContacts;
  const activeContacts = displayList.filter((c) => c.is_active);
  const urgentContacts = activeContacts.filter((c) => c.is_urgent);
  const standardContacts = activeContacts.filter((c) => !c.is_urgent);
  const complaintRecipient = activeContacts.find((c) => c.is_complaint_recipient) || standardContacts[0] || defaultContacts[1];

  const formatPhone = (phone: string) => {
    if (phone.startsWith("62")) {
      const remaining = phone.substring(2);
      return `0${remaining.substring(0, 3)}-${remaining.substring(3, 7)}-${remaining.substring(7)}`;
    }
    return phone;
  };

  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA] font-sans flex flex-col pb-32 lg:pb-0 selection:bg-[#8A1538] selection:text-white">
      <Navbar activeKey="kontak" />

      {/* --- HEADER SECTION --- */}
      <section className="relative w-full pt-24 pb-24 lg:pt-40 lg:pb-36 bg-[#8A1538] rounded-b-[40px] lg:rounded-b-[80px] overflow-hidden shadow-xl shadow-[#8A1538]/10 shrink-0">
        <div className="absolute inset-0 z-0 flex items-center justify-center opacity-10">
          <img
            src="/images/logo_exit_by_misykat.png"
            alt="Logo Watermark"
            className="w-auto h-[80%] object-contain pointer-events-none"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#8A1538] to-transparent z-0"></div>

        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-[#D4AF37] font-bold tracking-widest text-[12px] lg:text-[14px] uppercase mb-2 drop-shadow-md">Layanan Pelanggan</h2>
          <h1 className="text-[32px] lg:text-[56px] font-black text-white leading-[1.1] mb-6">Pusat Bantuan &<br className="hidden lg:block" /> Chat Support</h1>
          <p className="text-white/80 text-[15px] lg:text-[18px] leading-relaxed max-w-xl mx-auto">
            Butuh bantuan terkait visa, bagasi, atau jadwal keberangkatan? Tim kami memonitor pertanyaan Anda <span className="font-bold text-white">24/7.</span>
          </p>
        </div>
      </section>

      {/* --- CONTENT SECTION --- */}
      <div className="flex-1 max-w-[1280px] w-full mx-auto px-6 lg:px-8 -mt-16 lg:-mt-24 relative z-20 pb-20">
        <section className="mb-8 rounded-[28px] border border-gray-100 bg-white p-6 shadow-lg shadow-black/5 lg:p-8" aria-labelledby="company-contact-title">
          <h2 id="company-contact-title" className="mb-2 text-xl font-bold text-[#8A1538]">Kontak Resmi {company.brand}</h2>
          <p className="mb-4 text-sm text-gray-600">{company.brand} adalah brand perjalanan yang dikelola oleh {company.legalName}.</p>
          <address className="grid gap-3 not-italic text-sm text-gray-700 lg:grid-cols-2">
            <p className="m-0"><strong>Alamat Kantor:</strong><br />{company.address}</p>
            <div className="space-y-2">
              <p className="m-0"><strong>Email:</strong> <a href={`mailto:${company.email}`} className="break-all font-semibold text-[#8A1538] underline">{company.email}</a></p>
              <p className="m-0"><strong>WhatsApp:</strong> <a href={company.whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#8A1538] underline">{company.whatsappDisplay}</a></p>
            </div>
          </address>
        </section>
        <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-10">

          {/* --- LEFT COL: AI ASSISTANT CHAT WIDGET --- */}
          <div className="lg:col-span-7 mb-10 lg:mb-0">
            <div className="bg-white rounded-[32px] overflow-hidden shadow-[0_20px_50px_-15px_rgba(0,0,0,0.1)] border border-gray-100 flex flex-col h-full lg:h-[650px]">
              {/* Widget Header */}
              <div className="bg-[#111] px-6 lg:px-8 py-5 lg:py-6 flex items-center justify-between border-b border-gray-800">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-[16px] bg-[#8A1538] flex items-center justify-center shrink-0 shadow-lg">
                    <Bot size={24} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[18px] lg:text-[20px] leading-tight text-white mb-0.5">
                      Misykat AI Bot
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                      <span className="text-[12px] lg:text-[13px] text-gray-400 font-medium tracking-wide">Mengetik...</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 bg-[#FDFBF7] p-6 lg:p-8 space-y-6 overflow-y-auto">
                {/* Bot Msg 1 */}
                <div className="flex justify-start">
                  <div className="bg-white text-[#333] shadow-sm border border-gray-100 rounded-[20px] rounded-tl-sm px-5 py-4 max-w-[85%] text-[15px] leading-relaxed font-medium">
                    Ahlan wa Sahlan! Ada yang bisa saya bantu hari ini? Anda bisa tanya tentang jadwal bus, visa, paket liburan di Qatar, atau lainnya.
                  </div>
                </div>

                {/* User Msg 1 */}
                <div className="flex justify-end">
                  <div className="bg-[#8A1538] text-white shadow-md rounded-[20px] rounded-tr-sm px-5 py-4 max-w-[85%] text-[15px] leading-relaxed font-medium">
                    Harga tiket Qatar bulan Agustus?
                  </div>
                </div>

                {/* Bot Msg 2 */}
                <div className="flex justify-start items-end gap-3 max-w-[85%]">
                  <div className="w-8 h-8 rounded-full bg-[#111] flex items-center justify-center shrink-0 shadow-sm mb-1">
                    <Bot size={16} className="text-[#D4AF37]" />
                  </div>
                  <div className="bg-white text-[#333] shadow-sm border border-gray-100 rounded-[20px] rounded-tl-sm px-5 py-4 w-full text-[15px] leading-relaxed font-medium">
                    Untuk pemberangkatan bulan Agustus 2026, kami merekomendasikan layanan premium mulai dari Rp 8.500.000 sudah termasuk bebas klaim Visa selama 30 Hari. <br /><br />Mau saya tampilkan slot harinya?
                  </div>
                </div>
              </div>

              {/* Input Area */}
              <div className="bg-white p-4 lg:p-6 border-t border-gray-100 flex items-center gap-3">
                <div className="flex-1 bg-[#FAFAFA] border border-gray-100 rounded-full px-6 py-4">
                  <p className="text-gray-400 text-[15px] font-medium m-0 flex items-center">
                    Tulis pertanyaan Anda di sini...
                  </p>
                </div>
                <button className="w-14 h-14 rounded-full bg-[#D4AF37] flex items-center justify-center shrink-0 hover:bg-[#c49f30] active:scale-95 transition-all shadow-lg shadow-yellow-600/20">
                  <Send size={20} className="text-white ml-[-2px]" />
                </button>
              </div>
            </div>
          </div>

          {/* --- RIGHT COL: HUMAN CONTACTS --- */}
          <div className="lg:col-span-5 flex flex-col gap-6">

            {/* Agen Resmi & Staff Box */}
            <div className="bg-white border border-gray-100 rounded-[32px] p-8 shadow-[0_15px_40px_-20px_rgba(0,0,0,0.05)] space-y-6">
              <div>
                <h3 className="text-[#D4AF37] font-bold tracking-widest text-[12px] uppercase mb-1">Hubungi Tim Kami</h3>
                <h2 className="text-[28px] font-black text-[#111] leading-tight">Kontak Admin</h2>
                <p className="text-gray-500 font-medium text-[14px] mt-1 mb-4">Hubungi admin resmi kami sesuai dengan bidang kebutuhan Anda.</p>

                <div className="bg-[#8A1538]/5 border border-[#8A1538]/10 rounded-[16px] p-4 flex items-start gap-3">
                  <span className="text-[18px] leading-none mt-0.5">💡</span>
                  <p className="text-[13px] text-[#8A1538] font-medium leading-relaxed">
                    Silakan hubungi masing-masing admin pada <span className="font-bold">jam kerjanya</span> agar pesan Anda dapat direspons dengan lebih cepat.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {standardContacts.map((item) => (
                  <a
                    key={item.id}
                    href={`https://wa.me/${item.phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-5 rounded-3xl bg-slate-50 hover:bg-slate-100/80 transition-colors group cursor-pointer border border-slate-100"
                    style={{ textDecoration: 'none' }}
                  >
                    <div className="flex items-start gap-4">
                      {getPhoto(item) ? (
                        <img
                          src={getPhoto(item)}
                          alt={item.name}
                          className="w-14 h-14 rounded-full object-cover border border-gray-200 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-[#8A1538]/5 text-[#8A1538] flex items-center justify-center font-bold text-lg uppercase shrink-0">
                          {item.name.charAt(0)}
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-[#111] font-bold text-[16px]">{item.name}</h4>
                          <span className="w-7 h-7 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0 group-hover:bg-[#25D366] transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#25D366] group-hover:text-white transition-colors"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                          </span>
                        </div>
                        <p className="text-[11px] font-black text-[#8A1538] uppercase tracking-wider mt-0.5">{item.title}</p>
                        <div className="flex flex-col gap-1.5 text-[12px] text-gray-500 mt-3 font-medium">
                          {item.saudi_shift && <div className="flex items-center gap-2"><span className="text-[16px]">🇸🇦</span> {item.saudi_shift}</div>}
                          {item.egypt_shift && <div className="flex items-center gap-2"><span className="text-[16px]">🇪🇬</span> {item.egypt_shift}</div>}
                          {item.wib_shift && <div className="flex items-center gap-2"><span className="text-[16px]">🇮🇩</span> {item.wib_shift}</div>}
                        </div>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            {/* Direktur Operasional (Urgent) & Email */}
            <div className="flex flex-col gap-6">
              {urgentContacts.map((item) => (
                <a
                  key={item.id}
                  href={`https://wa.me/${item.phone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-[#8A1538] text-white rounded-[32px] p-8 flex flex-col relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300 shadow-xl shadow-[#8A1538]/20 cursor-pointer"
                  style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', textDecoration: 'none' }}
                >
                  <div className="absolute -top-12 -right-12 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                  <div
                    className="mb-4 relative z-10"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
                  >
                    <PhoneCall size={28} className="text-[#D4AF37]" />
                    <span className="text-[10px] font-black text-[#D4AF37] border border-[#D4AF37] px-3 py-1 rounded-full uppercase tracking-widest">Urgent / Darurat</span>
                  </div>
                  <h4 className="text-[20px] font-black relative z-10 text-white mb-0.5">{item.name}</h4>
                  <p className="text-[#D4AF37] font-black text-[12px] relative z-10 uppercase tracking-wider mb-3">{item.title}</p>
                  {item.description && (
                    <p className="text-white/80 text-[13px] relative z-10 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                  <div
                    className="mt-6 pt-4 border-t border-white/10 relative z-10 flex items-center justify-between w-full flex-wrap gap-[10px]"
                  >
                    <span className="text-white font-bold font-mono text-base">{formatPhone(item.phone)}</span>
                    <span
                      className="bg-[#D4AF37] text-[#111] px-4 py-2 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-[6px] transition-colors"
                    >
                      Hubungi Sekarang &rarr;
                    </span>
                  </div>
                </a>
              ))}

              {/* Email Line / WhatsApp Complaint */}
              {complaintRecipient && (
                <a
                  href={`https://wa.me/${complaintRecipient.phone}?text=Halo%20Admin%20Exit%20to%20Qatar,%20saya%20ingin%20mengajukan%20pengaduan%2Fsaran%20mengenai%20layanan...`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white border border-gray-100 rounded-[32px] p-8 flex flex-col justify-center group hover:border-[#8A1538]/30 hover:shadow-md transition-all shadow-sm cursor-pointer"
                  style={{ textDecoration: 'none' }}
                >
                  <div className="w-12 h-12 rounded-[16px] bg-[#FAFAFA] group-hover:bg-[#8A1538]/5 flex items-center justify-center mb-4 transition-colors">
                    <Mail size={24} className="text-[#111] group-hover:text-[#8A1538] transition-colors" />
                  </div>
                  <h3 className="text-[18px] font-bold text-[#111] mb-1">Pengaduan & Kotak Saran</h3>
                  <p className="text-gray-400 font-bold text-[12px] uppercase tracking-wider">Hubungi Admin ({complaintRecipient.name}) Via WhatsApp</p>
                </a>
              )}
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default Kontak;
