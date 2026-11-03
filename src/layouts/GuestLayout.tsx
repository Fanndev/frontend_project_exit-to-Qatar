import { Outlet, useLocation } from "react-router-dom";
import Footer from "../components/guest/Footer";

const mobileNavigationPaths = ["/", "/jadwal-bus", "/infoterkini", "/calculator", "/lacak-visa", "/kontak", "/refund", "/tentang-kami", "/syarat-ketentuan", "/kebijakan-privasi", "/kebijakan-pembatalan"];

export default function GuestLayout() {
  const { pathname } = useLocation();
  const mobileNavigation = mobileNavigationPaths.includes(pathname) || pathname.startsWith("/infoterkini/");

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="min-w-0 flex-1"><Outlet /></div>
      <Footer mobileNavigation={mobileNavigation} />
    </div>
  );
}
