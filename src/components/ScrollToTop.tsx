import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * ScrollToTop Component
 * Otomatis mengembalikan posisi scroll ke paling atas (Hero Section)
 * setiap kali terjadi perpindahan rute/halaman.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const titles: Record<string, string> = {
      "/": "Layanan perjalanan", "/tentang-kami": "Tentang Kami", "/kontak": "Kontak",
      "/syarat-ketentuan": "Syarat & Ketentuan", "/kebijakan-privasi": "Kebijakan Privasi",
      "/kebijakan-pembatalan": "Kebijakan Pembatalan & Pengembalian Dana", "/refund": "Pengajuan Refund",
      "/jadwal-bus": "Jadwal & Layanan", "/register": "Pendaftaran", "/daftar-visa": "Pendaftaran Visa Only",
    };
    document.title = titles[pathname] ? `${titles[pathname]} | Exit By Misykat` : "Exit By Misykat";
  }, [pathname]);

  useEffect(() => {
    // Nonaktifkan automatic scroll restoration bawaan browser agar kontrol navigasi konsisten
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useEffect(() => {
    if (hash) {
      const scroll = () => {
        const element = document.getElementById(hash.slice(1));
        if (!element) return false;
        element.scrollIntoView({ behavior: "instant" });
        return true;
      };
      if (scroll()) return;
      const observer = new MutationObserver(() => { if (scroll()) observer.disconnect(); });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    }

    // Default: scroll ke puncak halaman secara instan tanpa forced synchronous reflow
    requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
    });
  }, [pathname, hash]);

  return null;
}
