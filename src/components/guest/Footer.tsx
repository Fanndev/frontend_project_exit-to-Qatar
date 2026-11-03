import { Link } from "react-router-dom";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { company } from "../../config/company";

interface FooterProps {
  mobileNavigation?: boolean;
}

const informationLinks = [
  { to: "/tentang-kami", label: "Tentang Kami" },
  { to: "/kontak", label: "Kontak" },
  { to: "/syarat-ketentuan", label: "Syarat & Ketentuan" },
  { to: "/kebijakan-privasi", label: "Kebijakan Privasi" },
  { to: "/kebijakan-pembatalan", label: "Kebijakan Pembatalan & Pengembalian Dana" },
];

export default function Footer({ mobileNavigation = false }: FooterProps) {
  return (
    <footer className={`guest-footer relative overflow-hidden bg-[#4D0021] pt-14 text-white ${mobileNavigation ? "pb-28 lg:pb-10" : "pb-8 sm:pb-10"}`}>
      <div className="mx-auto max-w-[1280px] px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-12 lg:gap-14">
          <div className="space-y-4 md:col-span-5">
            <Link to="/" aria-label={company.brand} className="inline-block">
              <img src="/images/Logo_Website-ExitByMisykat-Light.png" alt={company.brand} className="h-9 w-auto object-contain sm:h-10" loading="lazy" decoding="async" />
            </Link>
            <p className="m-0 max-w-sm text-xs leading-relaxed text-white/85 sm:text-[13px]">
              {company.brand} adalah brand perjalanan yang dikelola oleh {company.legalName}.
            </p>
          </div>

          <nav aria-label="Informasi perusahaan" className="md:col-span-3">
            <h2 className="mb-4 font-sans text-base font-medium text-white sm:text-lg">Informasi</h2>
            <ul className="m-0 list-none space-y-3 p-0">
              {informationLinks.map(({ to, label }) => (
                <li key={to}><Link to={to} className="text-xs leading-relaxed text-white/80 transition-colors hover:text-white sm:text-[13px]">{label}</Link></li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-5 md:col-span-4">
            <h2 className="font-sans text-base font-medium text-white sm:text-lg">Alamat & Kontak</h2>
            <div className="flex items-start gap-3 text-xs leading-relaxed text-white/80 sm:text-[13px]">
              <MapPin className="mt-0.5 size-5 shrink-0 text-white" aria-hidden="true" />
              <p className="m-0 text-white/80"><strong className="text-white">Alamat Kantor:</strong><br />{company.address}</p>
            </div>
            <div className="flex items-start gap-3 text-xs sm:text-[13px]">
              <Mail className="size-5 shrink-0 text-white" aria-hidden="true" />
              <a className="break-all text-white/80 hover:text-white" href={`mailto:${company.email}`}>Email: {company.email}</a>
            </div>
            <div className="flex items-start gap-3 text-xs sm:text-[13px]">
              <MessageCircle className="size-5 shrink-0 text-white" aria-hidden="true" />
              <a className="text-white/80 hover:text-white" href={company.whatsappUrl} target="_blank" rel="noopener noreferrer">WhatsApp: {company.whatsappDisplay}</a>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/20 pt-6 text-center sm:mt-14 sm:pt-7">
          <p className="m-0 text-xs text-white/70 sm:text-[13px]">© {new Date().getFullYear()} {company.legalName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
