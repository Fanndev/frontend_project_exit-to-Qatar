import React from "react";
import { Link } from "react-router-dom";
import { Instagram, Building2 } from "lucide-react";

interface FooterProps {
  className?: string;
}

const Footer: React.FC<FooterProps> = ({ className = "" }) => {
  return (
    <footer className={`bg-brand-primary text-white pt-14 pb-8 sm:pb-10 relative overflow-hidden ${className}`}>
      <div className="max-w-[1280px] mx-auto px-6 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Kolom 1: Brand & Info */}
          <div className="md:col-span-5 lg:col-span-5 space-y-4">
            <Link to="/" className="inline-block p-0 m-0">
              <img
                src="/images/Logo_Website-ExitByMisykat-Light.png"
                alt="ExitByMisykat"
                className="h-9 sm:h-10 w-auto object-contain"
                loading="lazy"
                decoding="async"
              />
            </Link>
            <p className="text-white/85 text-xs sm:text-[13px] leading-relaxed max-w-sm font-sans pt-1 m-0">
              Misykat Group menghadirkan layanan pendukung perjalanan yang personal, terpercaya, dan terintegrasi untuk memastikan keberangkatan Anda dari Qatar berjalan lebih tenang dan aman.
            </p>
            {/* Social Icons */}
            <div className="flex items-center gap-3 pt-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram ExitByMisykat"
                className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-brand-primary hover:opacity-90 active:scale-95 transition-all shadow-sm"
              >
                <Instagram className="w-5 h-5 stroke-[2]" />
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok ExitByMisykat"
                className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-brand-primary hover:opacity-90 active:scale-95 transition-all shadow-sm"
              >
                <svg
                  className="w-5 h-5 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.52a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V7.81a8.16 8.16 0 0 0 4.76 1.52v-3.45a4.85 4.85 0 0 1-1-.19z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Kolom 2: Layanan (4 Layanan, no left margin/padding) */}
          <div className="md:col-span-4 lg:col-span-4">
            <h3 className="text-white text-base sm:text-lg font-medium tracking-normal mb-4 sm:mb-5 p-0 m-0">
              Layanan
            </h3>
            <ul className="m-0 p-0 list-none space-y-3 font-sans">
              <li>
                <Link
                  to="/jadwal-bus"
                  className="text-white/70 hover:text-white text-xs sm:text-[13px] font-medium transition-colors block p-0 m-0"
                >
                  Exit To Qatar ( Bus &amp; Visa )
                </Link>
              </li>
              <li>
                <Link
                  to="/jadwal-bus?tab=visa_only"
                  className="text-white/70 hover:text-white text-xs sm:text-[13px] font-medium transition-colors block p-0 m-0"
                >
                  Visa Umrah Only (Long Stay)
                </Link>
              </li>
              <li>
                <Link
                  to="/kontak"
                  className="text-white/70 hover:text-white text-xs sm:text-[13px] font-medium transition-colors block p-0 m-0"
                >
                  Re-Activation Visa
                </Link>
              </li>
              <li>
                <Link
                  to="/kontak"
                  className="text-white/70 hover:text-white text-xs sm:text-[13px] font-medium transition-colors block p-0 m-0"
                >
                  Paket LA Group
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Informasi Lokasi (No left margin/padding) */}
          <div className="md:col-span-3 lg:col-span-3">
            <h3 className="text-white text-base sm:text-lg font-medium tracking-normal mb-4 sm:mb-5 p-0 m-0">
              Informasi Lokasi
            </h3>
            <ul className="m-0 p-0 list-none space-y-3.5 font-sans">
              <li className="m-0 p-0">
                <Link
                  to="/kontak"
                  className="inline-flex items-center gap-3 text-white/70 hover:text-white text-xs sm:text-[13px] font-medium transition-colors group p-0 m-0"
                >
                  {/* Icon Map in Rounded Rect sesuai referensi footer.png */}
                  <svg
                    className="w-5 h-5 text-white shrink-0 stroke-[1.8]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="18" height="18" x="3" y="3" rx="4" />
                    <path d="M3 11 12 20" />
                    <circle cx="14" cy="8.5" r="2.5" />
                    <path d="M14 11v3" />
                  </svg>
                  <span className="font-bold">Titik Kumpul</span>
                </Link>
              </li>
              <li className="m-0 p-0">
                <Link
                  to="/kontak"
                  className="inline-flex items-center gap-3 text-white/70 hover:text-white text-xs sm:text-[13px] font-medium transition-colors group p-0 m-0"
                >
                  <Building2 className="w-5 h-5 text-white shrink-0 stroke-[1.8]" />
                  <span className="font-bold">Basecamp Misykat</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Separator Line & Copyright */}
        <div className="border-t border-white/20 mt-12 sm:mt-14 pt-6 sm:pt-7 text-center">
          <p className="text-white/70 text-xs sm:text-[13px] font-normal tracking-wide m-0">
            &copy; 2026 Misykat Group
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
