import type { ComponentProps, ReactNode } from "react";
import { Link } from "react-router-dom";
import Navbar from "./Navbar";

interface GuestPageHeroProps {
  title: ReactNode;
  description: string;
  eyebrow?: string;
  activeKey?: ComponentProps<typeof Navbar>["activeKey"];
  backTo?: string;
  backLabel?: string;
}

/** The public-page header from dev, independent of registration/payment data. */
export default function GuestPageHero({
  title,
  description,
  eyebrow = "Exit By Misykat",
  activeKey = "beranda",
  backTo,
  backLabel = "Kembali ke layanan",
}: GuestPageHeroProps) {
  return (
    <>
      <Navbar activeKey={activeKey} />
      <header className="relative flex min-h-[440px] w-full items-center justify-center overflow-hidden px-4 pb-20 pt-28 text-center text-white sm:min-h-[500px] sm:px-6 lg:min-h-[560px] lg:px-8 lg:pb-24 lg:pt-36">
        <div className="absolute inset-0" aria-hidden="true">
          <img src="/assets/Background_SectionHero_MenuLayanan.jpeg" alt="" className="h-full w-full object-cover object-[center_35%]" fetchPriority="high" />
          <img src="/assets/TopBackgroundNavbar_heroSection.png" alt="" className="absolute inset-x-0 top-0 h-40 w-full object-fill opacity-85 mix-blend-multiply lg:h-60" />
          <div className="absolute inset-0 bg-black/40" />
          <div className="absolute inset-0 bg-brand-primary/25 mix-blend-multiply" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-brand-bg via-brand-bg/85 to-transparent sm:h-40" />
        </div>
        <div className="relative z-10 mx-auto max-w-3xl space-y-4">
          <p className="m-0 inline-flex rounded-full border border-[#C68D37]/50 bg-[#5A2C17]/85 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#F5DE98] shadow-xs backdrop-blur-md">{eyebrow}</p>
          <h1 className="font-serif text-3xl font-bold leading-[1.14] tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)] sm:text-4xl md:text-5xl lg:text-[54px]">{title}</h1>
          <p className="mx-auto max-w-xl text-sm font-normal leading-relaxed text-white/90 drop-shadow-sm sm:text-base">{description}</p>
          {backTo && <Link to={backTo} className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10">← {backLabel}</Link>}
        </div>
      </header>
    </>
  );
}
