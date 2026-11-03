import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Footer from "../components/guest/Footer";

const mobileNavigationPaths = ["/", "/jadwal-bus", "/infoterkini", "/calculator", "/lacak-visa", "/kontak", "/refund", "/tentang-kami", "/syarat-ketentuan", "/kebijakan-privasi", "/kebijakan-pembatalan"];

export default function GuestLayout() {
  const { pathname, search, hash } = useLocation();
  const mobileNavigation = mobileNavigationPaths.includes(pathname) || pathname.startsWith("/infoterkini/");

  useLayoutEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname, search, hash]);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="min-w-0 flex-1"><Outlet /></div>
      <Footer mobileNavigation={mobileNavigation} />
    </div>
  );
}
