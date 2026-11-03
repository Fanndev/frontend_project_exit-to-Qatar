import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Footer from "../components/guest/Footer";
import "../styles/guest.css";

export default function GuestLayout() {
  const { pathname, search, hash } = useLocation();

  useLayoutEffect(() => {
    document.body.classList.add("guest-page");
    return () => document.body.classList.remove("guest-page");
  }, []);

  useLayoutEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname, search, hash]);

  return (
    <div className="guest-site flex min-h-dvh flex-col">
      <div className="min-w-0 flex-1"><Outlet /></div>
      <Footer mobileNavigation />
    </div>
  );
}
