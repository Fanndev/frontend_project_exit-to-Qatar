import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  MapPin,
  ImageIcon,
  Star,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Users,
  Bus,
  Headset,
  ShieldCheck,
  Utensils,
  Newspaper,
  FileText,
  Plus,
} from "lucide-react";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import FloatingTrust from "../../components/guest/FloatingTrust";
import useDestinationStore from "../../stores/destinationStore";
import { feedbackPreviewEnabled } from '../../features/feedback/feedbackTransport';
import { PublicTestimonials } from '../../features/feedback/PublicTestimonials';
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { publicApi } from "../../services/axios";
import { formatRupiah } from "../../utils/currency";

type LandingPackage = {
  package_type?: string;
  is_active?: boolean;
  is_archived?: boolean;
  is_open?: boolean;
  price_idr?: string | number | null;
  visa_price_idr?: string | number | null;
  variants?: { variant_type?: string; price_idr?: string | number | null }[];
};

function startingPrice(packages: LandingPackage[], type: "full_package" | "visa_only") {
  const prices = packages
    .filter((pkg) => pkg.package_type === type && pkg.is_active && !pkg.is_archived && pkg.is_open)
    .flatMap((pkg) => {
      const variants = pkg.variants?.filter((variant) => variant.variant_type === type) ?? [];
      return variants.length
        ? variants.map((variant) => Number(variant.price_idr))
        : [Number(type === "visa_only" ? pkg.visa_price_idr : pkg.price_idr)];
    })
    .filter((price) => Number.isFinite(price) && price > 0);
  return prices.length ? Math.min(...prices) : null;
}

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { destinations, getAllData, isLoading, isError } =
    useDestinationStore();

  const [passportQuery, setPassportQuery] = useState("");
  const [servicePrices, setServicePrices] = useState<{ full_package: number | null; visa_only: number | null }>({ full_package: null, visa_only: null });
  const infoSliderRef = useRef<HTMLDivElement>(null);
  const [infoCanScroll, setInfoCanScroll] = useState(false);
  const mainContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadServicePrices() {
      try {
        const packages: LandingPackage[] = [];
        for (let page = 1; page <= 20; page++) {
          const { data } = await publicApi.get("/v1/paket/", {
            signal: controller.signal,
            params: { page, page_size: 100 },
          });
          const rows = Array.isArray(data) ? data : data?.results ?? data?.data;
          if (!Array.isArray(rows)) break;
          packages.push(...rows);
          if (!(data?.pagination?.next ?? data?.next) || !rows.length) break;
        }
        if (!controller.signal.aborted) {
          setServicePrices({
            full_package: startingPrice(packages, "full_package"),
            visa_only: startingPrice(packages, "visa_only"),
          });
        }
      } catch {
        // The cards remain useful links while the public catalog is unavailable.
      }
    }
    void loadServicePrices();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia(mainContainerRef);

    // 1. DESKTOP (>= 768px): Full animations across all sections
    mm.add("(min-width: 768px)", () => {
      // Hero Entrance Animations (on mount)
      gsap.fromTo(
        ".gsap-hero-anim",
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power3.out" }
      );

      // Section Headers & Titles Reveal (Scroll Triggered - Fast & Snappy)
      gsap.utils.toArray<HTMLElement>(".gsap-header-reveal").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 94%",
              once: true,
            },
          }
        );
      });

      // Featured Images / Media Scale-In Effect (Snappy, No Delay)
      gsap.utils.toArray<HTMLElement>(".gsap-scale-img").forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 0.96, opacity: 0, y: 18 },
          {
            scale: 1,
            opacity: 1,
            y: 0,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          }
        );
      });

      // Staggered Grid Cards & Images (Fast entrance, responsive trigger)
      gsap.utils.toArray<HTMLElement>(".gsap-stagger-parent").forEach((parent) => {
        const items = parent.querySelectorAll(".gsap-stagger-child");
        if (items.length > 0) {
          gsap.fromTo(
            items,
            { y: 25, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.06,
              ease: "power2.out",
              scrollTrigger: {
                trigger: parent,
                start: "top 93%",
                once: true,
              },
            }
          );
        }
      });
    });

    // 2. MOBILE (< 768px): No scroll transition for text/images, KHUSUS Keunggulan Layanan Kami tetap ada animasi
    mm.add("(max-width: 767px)", () => {
      // Pastikan elemen lain langsung terlihat tanpa delay / hide
      gsap.set(
        ".gsap-hero-anim, .gsap-header-reveal, .gsap-scale-img, .gsap-stagger-child",
        { opacity: 1, y: 0, scale: 1, clearProps: "transform,opacity" }
      );

      // KHUSUS SECTION KEUNGGULAN LAYANAN KAMI: Tetap aktif animasinya saat di-scroll
      const keunggulanHeader = document.querySelector<HTMLElement>("#section-keunggulan .gsap-header-reveal");
      if (keunggulanHeader) {
        gsap.fromTo(
          keunggulanHeader,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: "power3.out",
            scrollTrigger: {
              trigger: keunggulanHeader,
              start: "top 90%",
              once: true,
            },
          }
        );
      }

      const keunggulanGrid = document.querySelector<HTMLElement>("#section-keunggulan .gsap-stagger-parent");
      if (keunggulanGrid) {
        const items = keunggulanGrid.querySelectorAll(".gsap-stagger-child");
        if (items.length > 0) {
          gsap.fromTo(
            items,
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.08,
              ease: "power2.out",
              scrollTrigger: {
                trigger: keunggulanGrid,
                start: "top 90%",
                once: true,
              },
            }
          );
        }
      }
    });

    // Refresh ScrollTrigger once DOM/Images finish settling
    const timer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);

    return () => {
      clearTimeout(timer);
      mm.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  useEffect(() => {
    const slider = infoSliderRef.current;
    if (!slider) return;

    const updateOverflow = () => setInfoCanScroll(slider.scrollWidth > slider.clientWidth + 1);
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(slider);
    updateOverflow();
    return () => observer.disconnect();
  }, [destinations, isLoading, isError]);

  const scrollInfoSlider = (direction: "left" | "right") => {
    const slider = infoSliderRef.current;
    const card = slider?.firstElementChild;
    if (!slider || !card) return;

    const gap = parseFloat(getComputedStyle(slider).columnGap) || 0;
    const scrollAmount = card.getBoundingClientRect().width + gap;
    slider.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const galleryItems = [
    { id: 1, image: "/images/image_galeri_1.webp", alt: "Galeri Layanan Misykat 1" },
    { id: 2, image: "/images/image_galeri_2.webp", alt: "Galeri Layanan Misykat 2" },
    { id: 3, image: "/images/image_galeri_3.webp", alt: "Galeri Layanan Misykat 3" },
    { id: 4, image: "/images/image_galeri_4.webp", alt: "Galeri Layanan Misykat 4" },
    { id: 5, image: "/images/image_galeri_5.webp", alt: "Galeri Layanan Misykat 5" },
    { id: 6, image: "/images/image_galeri_6.webp", alt: "Galeri Layanan Misykat 6" },
  ];

  const qatarInfoItems = destinations.filter(
    (item) => item.category === "qatar" && item.is_active,
  );

  useEffect(() => {
    getAllData();
  }, [getAllData]);

  const handleCheckPassport = (e: React.FormEvent) => {
    e.preventDefault();
    if (passportQuery.trim()) {
      navigate(`/calculator?passport=${encodeURIComponent(passportQuery.trim().toUpperCase())}`);
    } else {
      navigate('/calculator');
    }
  };

  const faqItems = [
    {
      question: "Berapa harga paket Exit Qatar?",
      answer: servicePrices.full_package
        ? `Tarif paket lengkap yang tersedia saat ini mulai dari ${formatRupiah(servicePrices.full_package)} per jamaah. Harga mengikuti jadwal, fasilitas, dan varian paket yang Anda pilih. Rincian biaya terbaru terlihat saat memilih paket, sedangkan jumlah yang harus dibayar mengikuti invoice resmi setelah pendaftaran.`
        : "Harga paket lengkap mengikuti jadwal, fasilitas, dan varian yang Anda pilih. Silakan lihat tarif terbaru pada daftar paket sebelum mendaftar. Rincian akhir yang harus dibayar akan tercantum pada invoice resmi setelah pendaftaran.",
    },
    {
      question: "Berapa lama perjalanan dari Makkah sampai kembali ke Makkah?",
      answer: "Rencana perjalanan yang diinformasikan berlangsung sekitar 3 hari 3 malam sejak keberangkatan dari Makkah hingga kembali lagi. Waktu sebenarnya dapat menyesuaikan jadwal bus, proses perbatasan, dan kondisi perjalanan. Periksa itinerary pada paket yang dipilih untuk tanggal serta titik kumpul yang pasti.",
    },
    {
      question: "Apa nama hotel tempat menginap di Qatar?",
      answer: "Hotel yang disebut dalam informasi perjalanan adalah Al Liwan Residence. Penempatan kamar dan hotel akhir mengikuti ketersediaan pada tanggal keberangkatan. Tim kami akan mengonfirmasi rincian akomodasi untuk paket Anda sebelum perjalanan.",
    },
    {
      question: "Apakah aman melakukan exit pada hari ke-85 masa tinggal?",
      answer: "Perjalanan pada hari ke-85 perlu diperiksa terhadap tanggal akhir izin tinggal yang tercantum pada dokumen Anda. Jangan menunda keberangkatan melewati batas yang berlaku, dan siapkan waktu cadangan untuk perubahan jadwal atau pemeriksaan imigrasi. Hubungi tim kami lebih awal agar jadwal serta dokumen dapat ditinjau; keputusan akhir tetap mengikuti otoritas terkait.",
    },
    {
      question: "Berapa biaya paket dengan tambahan penginapan 90 hari?",
      answer: "Informasi awal untuk pilihan paket dengan tambahan penginapan menyebut sekitar Rp 7.500.000 per jamaah. Harga dan fasilitas penginapan dapat berubah menurut paket serta ketersediaan. Pilih varian yang sesuai pada daftar layanan dan periksa rincian biaya sebelum mendaftar; total pada invoice resmi adalah jumlah akhir yang berlaku.",
    },
    {
      question: "Di mana hotel untuk menginap di Makkah?",
      answer: "Hotel di Makkah yang disebut dalam informasi paket adalah Zad Almajd. Lokasi, tanggal menginap, dan penempatan kamar akan dikonfirmasi sesuai jadwal serta ketersediaan paket yang Anda pilih. Pastikan rincian hotel tercantum pada informasi perjalanan dari tim sebelum keberangkatan.",
    },
  ];

  return (
    <div ref={mainContainerRef} className="bg-brand-bg font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white pb-24 lg:pb-0">
      <Navbar activeKey="beranda" />

      {/* Hero Section */}
      <section className="relative w-full min-h-screen lg:min-h-[816px] flex items-center justify-center overflow-hidden pt-24 sm:pt-28 lg:pt-36 pb-20 sm:pb-28 lg:pb-44">
        {/* Background Image & Warm Sunset Atmosphere */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/doha_hero_landscape.webp"
            alt="Doha Skyline Sunset"
            className="w-full h-full object-cover object-[25%] rounded-none"
            fetchPriority="high"
          />
          {/* Top Navbar Dark Gradient Transition from Design */}
          <div className="absolute top-0 left-0 right-0 w-full pointer-events-none select-none z-[1]">
            <img
              src="/assets/TopBackgroundNavbar_heroSection.png"
              alt="Top Navbar Shadow"
              className="w-full h-36 sm:h-48 md:h-60 lg:h-72 object-fill object-top select-none pointer-events-none"
            />
          </div>
          {/* Subtle dimming overlay to darken background slightly per user request */}
          <div className="absolute inset-0 bg-black/45 pointer-events-none z-[2]"></div>
          {/* Subtle brand tint */}
          <div className="absolute inset-0 bg-brand-primary/10 mix-blend-multiply pointer-events-none z-[3]"></div>
        </div>

        {/* Hero Content */}
        <div className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-10 flex flex-col lg:flex-row items-center justify-between gap-8 sm:gap-10 lg:gap-12">
          {/* Left Column: Headline and Call-to-actions */}
          <div className="w-full lg:w-[58%] text-center lg:text-left">
            <h1 className="font-sans font-bold text-white text-[32px] sm:text-[50px] lg:text-[70px] leading-[1.14] mb-3 sm:mb-4 gsap-hero-anim will-change-transform">
              <span className="block font-sans font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]">
                Exit Hemat,
              </span>
              <span className="block mt-1 sm:mt-2 hero-title-accent">Perjalanan Hebat</span>
            </h1>

            <p className="text-white/75 text-xs sm:text-base font-medium leading-relaxed max-w-xl mx-auto lg:mx-0 mb-6 sm:mb-8 drop-shadow gsap-hero-anim will-change-transform">
              Perjalanan Eksklusif Dengan Bus Premium, Itinerary Efisien, Dan Fasilitator Berpengalaman Untuk Re-Entry Visa. Pilih Jadwal Keberangkatan Informasi Terkini
            </p>

            <div className="flex flex-row flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4 gsap-hero-anim will-change-transform">
              <a
                href="#layanan"
                className="btn-gradient-primary text-white font-bold px-6 sm:px-8 py-3 sm:py-3.5 rounded-full text-sm sm:text-[15px] shadow-lg shadow-brand-gradient-down/40 border border-white/20 hover:scale-[1.03] active:scale-[0.98] transition-all duration-200"
              >
                Pilih Pelayanan
              </a>
              <Link
                to="/kontak"
                className="font-bold px-6 sm:px-8 py-3 sm:py-3.5 rounded-full text-sm sm:text-[15px] text-white bg-white/15 hover:bg-white/25 backdrop-blur-2xl border border-white/25 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-200 inline-flex items-center justify-center select-none"
              >
                Profile Admin
              </Link>
            </div>
          </div>

          {/* Right Column: Card Cek Masa Stay */}
          <div className="w-full max-w-[360px] sm:max-w-[390px] mx-auto lg:w-[40%] gsap-hero-anim will-change-transform">
            <div className="rounded-[20px] p-5 sm:p-7 relative bg-white/15 backdrop-blur-2xl border border-white/25 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]">
              <h2 className="text-white font-bold text-xl sm:text-2xl lg:text-[26px] text-center tracking-tight mb-1 drop-shadow-sm">
                Cek Masa Stay
              </h2>
              <p className="text-white/80 text-[11px] sm:text-[11.5px] text-center leading-relaxed mb-4 sm:mb-6 max-w-[270px] mx-auto drop-shadow-sm">
                Fitur Informasi Masa Stay Di Saudi Bagi Yang Pernah Membuat Visa Atau Exit Bersama Kami
              </p>

              <form onSubmit={handleCheckPassport} className="space-y-4 sm:space-y-5">
                <div>
                  <label className="text-white text-xs sm:text-[13px] font-semibold block mb-2 text-left drop-shadow-sm">
                    Masukan Nomer Paspor
                  </label>
                  <div className="bg-white/95 backdrop-blur-md rounded-xl sm:rounded-2xl px-2.5 py-2 flex items-center gap-3 shadow-md border border-white/60">
                    <FileText className="text-brand-primary shrink-0 stroke-[2]" size={20} />
                    <input
                      type="text"
                      value={passportQuery}
                      onChange={(e) => setPassportQuery(e.target.value)}
                      placeholder="NOMOR PASPOR (Contoh: A12345678)"
                      className="w-full bg-transparent border-none outline-none text-gray-800 placeholder:text-gray-400 font-normal text-xs sm:text-[13px] tracking-normal uppercase"
                    />
                  </div>
                </div>

                <div className="flex justify-center pt-1 sm:pt-2 mt-5 sm:mt-8 lg:mt-16">
                  <button
                    type="submit"
                    className="w-full sm:w-[82%] bg-brand-primary text-white font-bold py-2.5 sm:py-3 px-6 rounded-full text-xs sm:text-base shadow-xl shadow-brand-primary/30 border-b-2 border-white hover:bg-brand-primary/90 hover:scale-[1.03] active:scale-[0.98] transition-all duration-200 cursor-pointer text-center"
                  >
                    Cek Pendaftaran
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Section transition: soft shadow gradient overlay to brand-bg matching TransisiBottom_heroSection.png */}
        <div className="absolute -bottom-1 left-0 right-0 w-full pointer-events-none z-10 overflow-hidden leading-none select-none">
          <img
            src="/assets/TransisiBottom_heroSection.png"
            alt="Transisi Bottom Hero"
            className="w-full h-20 sm:h-32 md:h-44 lg:h-52 object-fill object-bottom select-none pointer-events-none"
          />
        </div>
      </section>

      {/* Floating Trust / Quick Stats Bar with GSAP ScrollTrigger Animations */}
      <FloatingTrust />

      {/* --- SECTION TENTANG KAMI (MISYKAT GROUP) --- */}
      <section className="bg-brand-bg pt-4 sm:pt-6 pb-16 lg:pb-20">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            {/* Left Column: Story / Copy */}
            <div className="text-left gsap-header-reveal will-change-transform">
              <span className="text-brand-gold font-bold text-sm sm:text-base mb-2.5 block tracking-wide">
                TENTANG KAMI
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-[46px] text-gray-950 leading-tight mb-5">
                <span className="font-serif font-bold">Misykat</span>{" "}
                <span className="font-serif italic font-bold">Group</span>
              </h2>
              <div className="space-y-3.5 text-gray-700/90 text-xs sm:text-[13.5px] leading-relaxed">
                <p className="text-justify sm:text-left">
                  <strong>MISYKAT GROUP</strong> hadir memberikan solusi terpadu perjalanan lintas batas dan pengurusan visa yang profesional, terorganisir, dan terpercaya. Melalui layanan utama <strong>Exit Qatar by Misykat</strong>, kami memfasilitasi kebutuhan pembaruan visa jamaah dan ekspatriat dengan transportasi bus eksekutif, akomodasi nyaman di Doha, serta asistensi dokumen resmi.
                </p>
                <p className="text-justify sm:text-left">
                  Didukung tim lapangan berpengalaman dan sistem manifest real-time, kami siap mendampingi perjalanan Anda dari keberangkatan hingga proses re-entry ke Arab Saudi dengan aman, efisien, dan lancar.
                </p>
              </div>

              {/* Tombol ke Profil Lengkap Tentang Kami */}
              <div className="pt-6">
                <Link
                  to="/tentang-kami"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl !bg-brand-primary hover:!bg-[#72112e] !text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-md transition-all duration-200 group active:scale-[0.98] cursor-pointer"
                >
                  <span>Lihat Profil Lengkap</span>
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            {/* Right Column: Team Photo */}
            <div className="w-full flex justify-center lg:justify-end gsap-scale-img will-change-transform">
              <div className="relative overflow-hidden rounded-[24px] shadow-[0_16px_40px_rgba(0,0,0,0.1)] border border-brand-primary/10 max-w-[500px] w-full aspect-[4/3] sm:aspect-[1.28/1]">
                <img
                  src="/images/Team.jpeg"
                  alt="Tim Misykat Group"
                  className="w-full h-full object-cover object-[center_32%]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- SERVICES SECTION (PILIH PELAYANAN ANDA) --- */}
      <section id="layanan" className="scroll-mt-20 py-10 lg:py-14 bg-brand-bg">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-6 sm:mb-8 gsap-header-reveal will-change-transform">
            <span className="text-brand-gold font-bold text-xs sm:text-sm block mb-1 tracking-wider uppercase">
              Layanan Kami
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[38px] text-gray-950 leading-tight font-serif font-bold">
              <span>Pilih</span>{" "}
              <span className="italic">Pelayanan</span>{" "}
              <span>Anda</span>
            </h2>
            <p className="text-gray-600 text-xs sm:text-[13px] max-w-md mx-auto mt-2 leading-relaxed">
              Kami Menyediakan 4 Opsi Layanan Terbaik Untuk Memfasilitasi Kebutuhan Exit Visa Anda
            </p>
          </div>

          <div className="mx-auto grid max-w-[1140px] grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6 gsap-stagger-parent">
            <Link to="/jadwal-bus" aria-label="Lihat paket Exit To Qatar" className="group relative flex min-h-[330px] flex-col overflow-hidden rounded-[24px] bg-[#690e30] p-5 shadow-lg transition-shadow duration-300 hover:shadow-2xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-gold sm:min-h-[350px] sm:p-6 gsap-stagger-child">
              <img src="/images/Exit To Qatar ( Bus & Visa ).webp" alt="" className="absolute inset-0 h-full w-full object-cover object-[58%_center] transition-transform duration-500 group-hover:scale-[1.04]" loading="lazy" decoding="async" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#5c092c]/95 via-[#5c092c]/78 to-[#4b0a28]/20" />
              <div className="relative z-10 max-w-[70%] text-left text-white sm:max-w-[62%]">
                <span className="inline-flex rounded-full bg-[#fff0c8] px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#9a6924] uppercase sm:text-xs">Paket Lengkap</span>
                <h3 className="mt-3 font-serif text-[25px] font-bold leading-[1.08] text-white sm:text-[31px]">Exit To Qatar<br />(Bus &amp; Visa)</h3>
                <p className="mt-3 text-[12px] leading-[1.45] text-white/95 sm:text-sm">Perjalanan Exit Qatar dalam satu paket: bus, visa Umrah, hotel, konsumsi, city tour Doha, dan pendampingan tim.</p>
              </div>
              <div className="relative z-10 mt-auto flex min-h-[72px] items-center justify-between gap-3 rounded-2xl bg-[#fffaf1] px-4 py-3 text-left shadow-md sm:px-5">
                <span className="min-w-0"><span className="block text-xs text-[#8d7265]">Mulai dari</span><span className="block font-serif text-[24px] font-bold leading-tight text-[#720d37] sm:text-[27px]">{servicePrices.full_package ? formatRupiah(servicePrices.full_package) : "Lihat tarif paket"}</span></span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#bd8a29] text-white transition-transform group-hover:translate-x-1" aria-hidden="true"><ArrowRight size={21} /></span>
              </div>
            </Link>

            <Link to="/jadwal-bus?tab=visa_only" aria-label="Lihat paket Visa Only" className="group relative flex min-h-[330px] flex-col overflow-hidden rounded-[24px] bg-[#f5efe6] p-5 shadow-lg transition-shadow duration-300 hover:shadow-2xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand-gold sm:min-h-[350px] sm:p-6 gsap-stagger-child">
              <img src="/images/Visa Umrah Only (Long Stay).webp" alt="" className="absolute inset-y-0 right-0 h-full w-[66%] object-cover object-[80%_center] opacity-90 transition-transform duration-500 group-hover:scale-[1.04]" loading="lazy" decoding="async" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#f8f3eb] via-[#f8f3eb]/95 via-[46%] to-[#f8f3eb]/10" />
              <div className="relative z-10 max-w-[70%] text-left text-[#211e1d] sm:max-w-[62%]">
                <span className="inline-flex rounded-full bg-[#f7e4b8] px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#9a6924] uppercase sm:text-xs">Visa Only</span>
                <h3 className="mt-3 font-serif text-[25px] font-bold leading-[1.08] text-[#211e1d] sm:text-[31px]">Pengurusan<br />Visa Only</h3>
                <p className="mt-3 text-[12px] leading-[1.45] text-[#433b39] sm:text-sm">Untuk jamaah yang sudah memiliki tiket perjalanan dan membutuhkan pengurusan visa Umrah. Pilih masa visa sesuai kebutuhan.</p>
              </div>
              <div className="relative z-10 mt-auto flex min-h-[72px] items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3 text-left shadow-md sm:px-5">
                <span className="min-w-0"><span className="block text-xs text-[#8d7265]">Mulai dari</span><span className="block font-serif text-[24px] font-bold leading-tight text-[#720d37] sm:text-[27px]">{servicePrices.visa_only ? formatRupiah(servicePrices.visa_only) : "Lihat tarif paket"}</span></span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#bd8a29] text-white transition-transform group-hover:translate-x-1" aria-hidden="true"><ArrowRight size={21} /></span>
              </div>
            </Link>

            {[
              { title: "Re-Activation Visa", image: "/images/Re-Activation Visa.webp", description: "Layanan pengaktifan kembali visa." },
              { title: "Paket LA Group", image: "/images/Paket LA Group.webp", description: "Layanan perjalanan untuk kebutuhan grup." },
            ].map((service) => (
              <div key={service.title} className="relative flex min-h-[190px] flex-col overflow-hidden rounded-[24px] bg-[#2d1b20] p-5 text-left shadow-md sm:p-6 gsap-stagger-child" aria-label={`${service.title}, segera hadir`}>
                <img src={service.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" loading="lazy" decoding="async" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#2e1421]/95 via-[#2e1421]/70 to-transparent" />
                <div className="relative z-10 max-w-[75%] text-white"><span className="inline-flex rounded-full bg-[#fff0c8] px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#9a6924] uppercase sm:text-xs">Segera hadir</span><h3 className="mt-3 font-serif text-2xl font-bold text-white">{service.title}</h3><p className="mt-2 text-sm text-white/85">{service.description}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- KEUNGGULAN LAYANAN KAMI SECTION --- */}
      <section id="section-keunggulan" className="relative overflow-hidden bg-brand-bg pt-12 pb-24 sm:py-24 lg:py-28 min-h-[580px] lg:min-h-0 lg:h-[600px] flex items-center justify-center">
        {/* Curved Background Graphic */}
        <div className="absolute inset-0 z-0 pointer-events-none select-none">
          <img
            src="/assets/Background_section_keunggulan_layanan_kami.webp"
            alt="Keunggulan Layanan Kami Background"
            className="w-full h-full object-fill"
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Header */}
          <div className="mb-4 sm:mb-10 lg:mb-12 gsap-header-reveal will-change-transform">
            <span className="text-brand-gold font-bold text-xs sm:text-sm block mb-1 tracking-wider drop-shadow-sm">
              KEUNGGULAN LAYANAN KAMI
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[40px] text-white leading-tight font-serif font-bold drop-shadow-sm">
              <span>Kenapa </span>
              <span className="italic">Memilih </span>
              <span>Misykat?</span>
            </h2>
            <p className="text-white/80 text-xs sm:text-[13px] max-w-md mx-auto mt-1 sm:mt-2 leading-relaxed drop-shadow-sm">
              Kelebihan Kami Diantara Yang Lain
            </p>
          </div>

          {/* 4 Feature Items */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-4 sm:gap-y-6 lg:gap-8 max-w-[320px] sm:max-w-[1140px] mx-auto gsap-stagger-parent">
            {/* Item 1: Bus Premium */}
            <div className="flex flex-col items-center text-center group gsap-stagger-child will-change-transform">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Bus className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Bus Premium
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                Full AC, Charger, &amp; Fasilitas Lengkap
              </p>
            </div>

            {/* Item 2: Aman terpercaya */}
            <div className="flex flex-col items-center text-center group gsap-stagger-child will-change-transform">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <ShieldCheck className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Aman terpercaya
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                Tim Profesional &amp; Berpengalaman
              </p>
            </div>

            {/* Item 3: Itenerary efisien */}
            <div className="flex flex-col items-center text-center group gsap-stagger-child will-change-transform">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Utensils className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Itenerary efisien
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                City Tour Doha &amp; Konsumsi Indonesia
              </p>
            </div>

            {/* Item 4: Pelayanan Terbaik */}
            <div className="flex flex-col items-center text-center group gsap-stagger-child will-change-transform">
              <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full bg-white flex items-center justify-center mb-1.5 sm:mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300">
                <Users className="w-5 h-5 sm:w-7 sm:h-7 text-brand-primary" strokeWidth={2.2} />
              </div>
              <h3 className="font-bold text-white text-xs sm:text-base lg:text-lg mb-0.5 sm:mb-1 leading-snug drop-shadow-sm">
                Pelayanan Terbaik
              </h3>
              <p className="text-white/85 text-[10px] sm:text-[12px] leading-tight sm:leading-relaxed max-w-[130px] sm:max-w-[200px] drop-shadow-sm">
                Ribuan Jamaah Puas Bersama Misykat
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- GALERY LAYANAN MISYKAT SECTION --- */}
      <section className="py-12 sm:py-14 bg-brand-bg relative z-10">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-8 sm:mb-10 gsap-header-reveal will-change-transform">
            <span className="text-brand-gold font-bold text-xs sm:text-sm block mb-1 tracking-wider uppercase">
              Galeri
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[38px] text-gray-950 leading-tight font-serif font-bold">
              <span>Galery </span>
              <span className="italic">Layanan </span>
              <span>Misykat</span>
            </h2>
            <p className="text-gray-600 text-xs sm:text-[13px] max-w-md mx-auto mt-1.5 leading-relaxed">
              Kelebihan Kami Diantara Yang Lain
            </p>
          </div>

          {/* DESKTOP / TABLET (>= 768px): 3-Block / 4-Column Responsive Bento Gallery Grid Sesuai Referensi */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-[1080px] mx-auto gsap-stagger-parent">
            {/* Block 1 (Left): Spans 2 cols */}
            <div className="md:col-span-2 flex flex-col gap-4 gsap-stagger-child will-change-transform">
              {/* Top Banner */}
              <div className="h-[200px] sm:h-[220px] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 relative group">
                <img
                  src="/images/image_galeri_6.webp"
                  alt="Galery Misykat 1"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* Bottom 2 Cards */}
              <div className="grid grid-cols-2 gap-4 h-[160px] sm:h-[180px]">
                <div className="rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 relative group h-full">
                  <img
                    src="/images/image_galeri_2.webp"
                    alt="Galery Misykat 2"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 relative group h-full">
                  <img
                    src="/images/image_galeri_3.webp"
                    alt="Galery Misykat 3"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            </div>

            {/* Block 2 (Middle): Spans 1 col, 1 tall portrait image */}
            <div className="md:col-span-1 h-[376px] sm:h-[416px] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 relative group gsap-stagger-child will-change-transform">
              <img
                src="/images/image_galeri_4.webp"
                alt="Galery Misykat 4"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                loading="lazy"
                decoding="async"
              />
            </div>

            {/* Block 3 (Right): Spans 1 col, 1 landscape top + 1 portrait bottom */}
            <div className="md:col-span-1 flex flex-col gap-4 h-[376px] sm:h-[416px] gsap-stagger-child will-change-transform">
              {/* Top Card */}
              <div className="h-[145px] sm:h-[160px] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 relative group">
                <img
                  src="/images/image_galeri_1.webp"
                  alt="Galery Misykat 5"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* Bottom Card */}
              <div className="flex-1 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 relative group min-h-0">
                <img
                  src="/images/image_galeri_5.webp"
                  alt="Galery Misykat 6"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </div>

          {/* MOBILE ONLY (< 768px): Uniform Aspect Ratio Horizontal Slider (Swipe to browse) */}
          <div className="md:hidden">
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar scroll-smooth pb-3 pt-1 px-1 items-stretch">
              {galleryItems.map((item) => (
                <div
                  key={item.id}
                  className="w-[260px] shrink-0 aspect-[4/3] rounded-2xl overflow-hidden shadow-sm border border-gray-200/80 bg-white relative"
                >
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="w-full h-full object-cover select-none"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* --- INFORMASI TERKINI QATAR SECTION --- */}
      <section
        id="informasi-terkini"
        aria-labelledby="informasi-terkini-heading"
        className="relative isolate overflow-hidden bg-brand-bg pb-28 pt-32 sm:pb-36 sm:pt-36 lg:pb-40 lg:pt-40"
      >
        <img
          src="/assets/Background_section_keunggulan_layanan_kami.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full md:h-[95%] w-full select-none object-fill"
          loading="lazy"
          decoding="async"
        />

        <header className="mx-auto mb-6 max-w-[1280px] px-6 text-left sm:mb-9 lg:px-8">
          <span className="mb-2 block text-xs font-bold text-brand-gold sm:text-sm">
            Update 24 jam
          </span>
          <h2
            id="informasi-terkini-heading"
            className="font-serif text-[28px] font-bold leading-tight text-white sm:text-4xl lg:text-[44px]"
          >
            <span className="italic">Informasi</span> Terkini Qatar
          </h2>
        </header>

        <div
          id="informasi-terkini-slider"
          ref={infoSliderRef}
          aria-label="Destinasi dan informasi Qatar"
          className="no-scrollbar flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto scroll-pl-[max(1.5rem,calc((100vw-1216px)/2))] pb-2 pl-[max(1.5rem,calc((100vw-1216px)/2))] pr-6 sm:gap-7"
        >
          {isLoading ? (
            <div role="status" className="flex min-h-[324px] w-full shrink-0 items-center justify-center rounded-2xl bg-white/5 p-6 text-sm text-white/80">
              Memuat informasi Qatar?
            </div>
          ) : isError ? (
            <div role="alert" className="flex min-h-[324px] w-full shrink-0 flex-col items-center justify-center rounded-2xl bg-white/5 p-6 text-center text-white">
              <p>Informasi Qatar belum dapat dimuat.</p>
              <button type="button" onClick={() => void getAllData()} className="mt-4 min-h-11 rounded-full border border-white/30 bg-transparent px-5 text-sm text-white hover:bg-white/10">
                Coba lagi
              </button>
            </div>
          ) : qatarInfoItems.length === 0 ? (
            <div role="status" className="flex min-h-[324px] w-full shrink-0 items-center justify-center rounded-2xl bg-white/5 p-6 text-center text-sm text-white/80">
              Belum ada informasi Qatar yang tersedia.
            </div>
          ) : qatarInfoItems.map((item) => (
            <Link
              key={item.id}
              to={`/infoterkini/${item.id}`}
              className="group relative block aspect-[5/6] w-[min(72vw,18rem)] shrink-0 snap-start overflow-hidden rounded-2xl bg-black text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-gold md:w-[260px] lg:w-[280px]"
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 bg-brand-primary pb-16 text-white/60">
                  <ImageIcon aria-hidden="true" size={36} strokeWidth={1.5} />
                  <span className="text-xs">Foto belum tersedia</span>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent" />
              <div className="absolute inset-x-4 bottom-4">
                {(item.location || item.place_name) && (
                  <p className="mb-2 flex items-start gap-1.5 text-brand-gold">
                    <MapPin aria-hidden="true" size={14} className="mt-0.5 shrink-0" />
                    <span className="line-clamp-2 text-[10px] font-semibold uppercase leading-snug">
                      {item.location || item.place_name}
                    </span>
                  </p>
                )}
                <h3 className="line-clamp-3 font-serif text-lg font-bold leading-snug text-white lg:text-xl">
                  {item.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 flex min-h-11 justify-center sm:mt-7">
          <Link
            to="/infoterkini"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-5 text-sm font-semibold text-white! hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold"
          >
            Lihat lainnya <ArrowRight aria-hidden="true" size={18} />
          </Link>
          {infoCanScroll && <div className="hidden items-center rounded-full bg-white/20 px-1 md:inline-flex">
            <button
              type="button"
              onClick={() => scrollInfoSlider("left")}
              aria-label="Informasi sebelumnya"
              aria-controls="informasi-terkini-slider"
              className="flex size-11 min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-white/75 hover:translate-y-0 hover:bg-white/10 hover:text-white hover:shadow-none active:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold"
            >
              <ArrowLeft aria-hidden="true" className="shrink-0" size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollInfoSlider("right")}
              aria-label="Informasi berikutnya"
              aria-controls="informasi-terkini-slider"
              className="flex size-11 min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 hover:translate-y-0 hover:bg-white/10 hover:shadow-none active:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-brand-primary">
                <ArrowRight aria-hidden="true" size={18} />
              </span>
            </button>
          </div>}
        </div>
      </section>

      {/* --- TESTIMONIALS (Clean Design) --- */}
      {feedbackPreviewEnabled() ? <PublicTestimonials /> : <>
      <section className="py-14 sm:py-20 lg:py-14 bg-brand-bg relative z-10">
        <div className="max-w-[1280px] mx-auto px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-10 sm:mb-14 gsap-header-reveal will-change-transform">
            <span className="text-brand-gold font-bold text-xs sm:text-sm block mb-1 tracking-wider uppercase">
              Testimoni
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[40px] text-gray-950 leading-tight font-serif font-bold">
              <span>Cerita </span>
              <span className="italic">Perjalanan </span>
              <span>Mereka</span>
            </h2>
          </div>

          <div
            role="region"
            aria-label="Testimoni jamaah"
            tabIndex={0}
            className="no-scrollbar -mx-6 flex max-w-[1080px] snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-4 focus-visible:outline-2 focus-visible:outline-brand-gold md:mx-auto md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:gap-6 gsap-stagger-parent"
          >
            {[
              {
                name: "Dini Maharani",
                role: "Nunggu Visa Extension",
                image: "/assets/dini_maharani.webp",
                text: "Pengalaman yang luar biasa! Busnya sangat nyaman dan proses visanya mudah. Jalan-jalan di Qatar terasa mewah dengan fasilitator yang ramah.",
              },
              {
                name: "Muhammad Rizaldi",
                role: "Traveller",
                image: "/assets/muhammad_rizaldi.webp",
                text: "Sangat terbantu dengan layanan Exit By Misykat. Hotelnya benar-benar strategis di pusat kota. Recomended pol buat yang butuh exit!",
              },
              {
                name: "Ahmad Wijani",
                role: "Nunggu Visa Baru",
                image: "/assets/ahmad_wijani.webp",
                text: "Awalnya mikir bakal capek, ternyata malah seru banget hitung-hitung liburan. Makanan yang disediain juga enak dan pas di lidah.",
              },
            ].map((testi, idx) => (
              <div
                key={idx}
                className="w-[85%] max-w-[340px] shrink-0 snap-start bg-white p-6 sm:p-7 rounded-[24px] border border-gray-200/90 shadow-sm flex flex-col justify-between hover:-translate-y-1 hover:shadow-md transition-all duration-300 md:w-auto md:max-w-none gsap-stagger-child will-change-transform"
              >
                <div>
                  <div className="flex gap-1 text-brand-gold mb-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star key={i} size={15} fill="currentColor" />
                    ))}
                  </div>
                  <p className="text-gray-700 italic text-[13px] sm:text-[13.5px] leading-relaxed mb-6 font-normal">
                    &ldquo;{testi.text}&rdquo;
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-2 border-t border-gray-50">
                  <img
                    src={testi.image}
                    alt={testi.name}
                    className="w-10 h-10 rounded-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                  <div>
                    <h4 className="font-serif font-bold text-gray-950 text-sm leading-tight">
                      {testi.name}
                    </h4>
                    <span className="text-[11px] text-gray-400 block mt-0.5">
                      {testi.role}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Action Link */}
          <div className="text-center mt-10 sm:mt-12 gsap-header-reveal will-change-transform">
            <Link
              to="/kontak"
              className="inline-flex items-center gap-2 text-brand-primary font-bold text-sm sm:text-base hover:gap-3 transition-all"
            >
              Lihat Semua <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      </>}
      <section aria-labelledby="faq-heading" className="bg-brand-bg py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[960px] px-6 sm:px-8">
          <header className="mb-9 text-center sm:mb-12">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-brand-gold sm:text-sm">Bantuan untuk Anda</span>
            <h2 id="faq-heading" className="font-serif text-[28px] font-bold leading-tight text-gray-950 sm:text-4xl lg:text-[42px]">Pertanyaan Umum <span className="italic text-brand-primary">(FAQ)</span></h2>
            <p className="mx-auto mt-4 max-w-[660px] text-sm leading-relaxed text-gray-600 sm:text-base">Temukan jawaban seputar paket Exit Qatar, perjalanan, hotel, dan masa tinggal. Jika masih ada yang ingin ditanyakan, tim kami siap membantu.</p>
          </header>

          <div className="border-t border-[#e8e0d9]">
            {faqItems.map(({ question, answer }) => (
              <details key={question} className="group border-b border-[#e8e0d9]">
                <summary className="flex min-h-[72px] cursor-pointer list-none items-center justify-between gap-5 py-4 text-left marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold [&::-webkit-details-marker]:hidden">
                  <span className="text-[15px] font-semibold leading-snug text-gray-950 transition-colors group-hover:text-brand-primary sm:text-[17px]">{question}</span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brand-gold text-brand-gold" aria-hidden="true"><Plus className="h-5 w-5 transition-transform duration-200 group-open:rotate-45" strokeWidth={1.8} /></span>
                </summary>
                <p className="max-w-[790px] pb-6 pr-10 text-sm leading-7 text-gray-600 sm:text-[15px]">{answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-gray-600">Masih punya pertanyaan? <Link to="/kontak" className="font-semibold text-brand-primary underline underline-offset-4 hover:text-brand-gold">Hubungi tim kami</Link>.</p>
        </div>
      </section>

      {/* --- FOOTER SECTION --- */}
      <Footer />

      {/* --- MOBILE BOTTOM NAVIGATION --- REMOVED (Navbar component handles it) */}
    </div>
  );
};

export default Home;
