import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * ScrollToTop Component
 * Otomatis mengembalikan posisi scroll ke paling atas (Hero Section)
 * setiap kali terjadi perpindahan rute/halaman.
 */
export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    // Nonaktifkan automatic scroll restoration bawaan browser agar kontrol navigasi konsisten
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useEffect(() => {
    // Jika terdapat hash (contoh: /#section-id), coba scroll ke elemen tersebut
    if (hash) {
      const element = document.getElementById(hash.replace("#", ""));
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        return;
      }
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
