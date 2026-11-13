import { Link } from "react-router-dom";
import { Calendar, FileText, Headset, Building2 } from "lucide-react";

const links = [
  { to: "/jadwal-bus", label: "Pilih jadwal", detail: "Lihat layanan tersedia", icon: Calendar },
  { to: "/syarat-ketentuan", label: "Ketentuan layanan", detail: "Baca sebelum mendaftar", icon: FileText },
  { to: "/tentang-kami", label: "Tentang kami", detail: "Kenali pengelola layanan", icon: Building2 },
  { to: "/kontak", label: "Layanan pelanggan", detail: "Hubungi kontak resmi", icon: Headset },
];

export default function FloatingTrust() {
  return <section aria-label="Informasi layanan" className="relative z-20 -mt-8 bg-brand-bg pb-8 sm:-mt-14 lg:-mt-20 lg:pb-10">
    <div className="mx-auto max-w-[1280px] px-3.5 sm:px-6 lg:px-8">
      <div className="grid grid-cols-2 gap-4 rounded-2xl border border-brand-primary/10 bg-white p-4 shadow-[0_16px_40px_rgba(77,0,33,0.08)] sm:p-6 lg:grid-cols-4 lg:rounded-3xl lg:p-8">
        {links.map(({ to, label, detail, icon: Icon }) => <Link key={to} to={to} className="flex min-w-0 items-center gap-3 rounded-xl p-1 hover:bg-brand-bg focus-visible:outline-2 focus-visible:outline-brand-primary">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-brand-primary bg-brand-primary/5 text-brand-primary"><Icon size={20} /></span>
          <span className="min-w-0"><strong className="block text-xs text-gray-900 sm:text-sm">{label}</strong><span className="mt-1 block text-[10px] text-gray-600 sm:text-xs">{detail}</span></span>
        </Link>)}
      </div>
    </div>
  </section>;
}
