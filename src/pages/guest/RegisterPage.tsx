import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Camera,
  CheckCircle2,
  Check,
  Loader2,
  AlertCircle,
  CreditCard,
  User,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Upload,
  ShieldCheck,
  IdCard,
  CalendarDays,
  Calendar,
  Ticket,
  Copy,
  Building2,
  QrCode,
  Banknote,
  RefreshCw,
  ShieldAlert,
  Users,
  Sparkles,
  Plane,
  Bus,
  FileCheck,
  Utensils,
  Hotel,
  Wifi,
  Clock,
  Compass,
  FileText,
  SlidersHorizontal,
  X,
  ArrowRight,
  Lock,
  Globe,
  MessageCircle,
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import api, { publicApi } from "../../services/axios";
import { InternationalPhoneInput } from "../../components/guest/PhoneInput";
import type { Currency } from "../../types/currency";
import RegistrationCurrency from "../../components/guest/RegistrationCurrency";
import { registrationRate } from "../../utils/guestPayment";
import {
  eligibleFullPackage,
  fullPackageVariants,
  fullPackageQuote,
  type FullPackageCatalog,
  type FullPackageVariant,
} from "../../utils/fullPackageRegistration";
import {
  registerFullPackage,
  completedFullPackageRegistration,
} from "../../services/fullPackageRegistration";
import { formatMoney } from "../../utils/currency";
import type { Paket } from "../../types/paket";
import { catalogPriceText } from "../../features/package-catalog/packageCatalog";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { parseRegistrationError } from "../../utils/registrationError";
import DuplicateDataModal from "../../components/guest/DuplicateDataModal";

// ── DEFINISI TIPE PAKET KATALOG (KONSISTEN DENGAN SISTEM DESIGN MISYKAT) ──
interface PackageOption {
  id: string;
  categoryTag: string;
  categoryTagClass: string;
  isPopular?: boolean;
  name: string;
  subTypeBadge: string;
  description: string;
  priceFormatted: string;
  priceUnit: string;
  bottomRightTag?: string;
  features: {
    icon: React.ReactNode;
    title: string;
    isCross?: boolean;
  }[];
  includedFacilities: string[];
}

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const { selectedPaket: bookingPaket, setSelectedPaket } = useBookingStore();
  const { isLoading } = useJamaahStore();

  const [isFetchingPaket, setIsFetchingPaket] = useState(true);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [currency, setCurrency] = useState<Currency | "">("");

  const [eligiblePackages, setEligiblePackages] = useState<
    (Paket & FullPackageCatalog)[]
  >([]);
  const [catalogError, setCatalogError] = useState("");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const selectedPaket =
    eligiblePackages.find((item) => item.id === bookingPaket?.id) ?? null;
  const saving = useRef(false);
  const existingRegistration = selectedPaket
    ? completedFullPackageRegistration(selectedPaket.id)
    : null;

  // ── STEPS (1: PILIH PAKET & RINGKASAN, 2: LENGKAPI DATA & PASPOR, 3: PEMBAYARAN) ──
  const [currentStep, setCurrentStep] = useState(1);
  const [paymentType, setPaymentType] = useState<"dp" | "full">("full");
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [registrationUncertain, setRegistrationUncertain] = useState(false);

  // ── DATA STEP FORM ──
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [nik, setNik] = useState("");
  const [ktpPhoto, setKtpPhoto] = useState<File | null>(null);

  // Step 2 Form States sesuai referensi pilihan_Lengkapi Data.png
  const [nationality, setNationality] = useState("Indonesia (Paspor RI)");
  const [visaType, setVisaType] = useState(
    "Visa Umrah (Multiple / Single Entry 90 Hari)",
  );
  const [entryDateSaudi, setEntryDateSaudi] = useState("");
  const [stayExpiryDate, setStayExpiryDate] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [specialNotes, setSpecialNotes] = useState("");
  const [agreedIdentity, setAgreedIdentity] = useState(true);
  const [agreedServiceTerms, setAgreedServiceTerms] = useState(true);

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    domicile: "",
    profession_saudi: "",
    gender: "",
    passport_number: "",
    place_of_birth: "",
    date_of_birth: "",
    social_media_link: "",
    emergency_contact_indonesia: "",
    emergency_relation: "",
  });
  const [passportPhoto, setPassportPhoto] = useState<File | null>(null);

  // Validasi pendaftaran
  const [error, setError] = useState<string | null>(null);
  const [blacklistModalOpen, setBlacklistModalOpen] = useState(false);
  const [blacklistMsg, setBlacklistMsg] = useState("");
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateMsg, setDuplicateMsg] = useState("");
  const [duplicateField, setDuplicateField] = useState("");
  const [selectedVariant, setSelectedVariant] =
    useState<FullPackageVariant | null>(null);

  // Status pengecekan paspor di database & autofill
  const [isCheckingPassport, setIsCheckingPassport] = useState(false);
  const [passportLookupStatus, setPassportLookupStatus] = useState<
    "idle" | "found" | "not_found"
  >("idle");
  const [passportLookupMsg, setPassportLookupMsg] = useState<string>("");
  const lastCheckedPassportRef = useRef<string>("");

  // Pengecekan data paspor jamaah di database
  const handleCheckPassport = async (passportNo?: string) => {
    const rawNo =
      passportNo !== undefined ? passportNo : formData.passport_number;
    const cleanNo = rawNo.trim().toUpperCase();

    if (!cleanNo || cleanNo.length < 5) {
      setPassportLookupStatus("idle");
      setPassportLookupMsg("");
      return;
    }

    if (
      lastCheckedPassportRef.current === cleanNo &&
      passportLookupStatus === "found"
    ) {
      return;
    }

    lastCheckedPassportRef.current = cleanNo;
    setIsCheckingPassport(true);
    setPassportLookupStatus("idle");
    setPassportLookupMsg("");

    try {
      // 1. Coba endpoint guest jamaah detail
      let foundData: any = null;
      try {
        const resDetail = await publicApi.post("/v1/guest/jamaah-detail/", {
          passport_number: cleanNo,
        });
        if (resDetail.data?.data) {
          foundData = resDetail.data.data;
        }
      } catch {
        // Fallback jika bukan dari guest/jamaah-detail
      }

      if (foundData) {
        // Autofill data identitas dari database
        setFormData((prev) =>
          prev.passport_number.trim().toUpperCase() !== cleanNo
            ? prev
            : {
                ...prev,
                full_name: foundData.full_name || prev.full_name,
                phone: foundData.phone || prev.phone,
                email: foundData.email || prev.email,
                gender: foundData.gender || prev.gender,
                date_of_birth: foundData.date_of_birth || prev.date_of_birth,
                place_of_birth: foundData.place_of_birth || prev.place_of_birth,
                domicile:
                  foundData.domicile ||
                  foundData.saudi_address ||
                  foundData.indonesia_address ||
                  prev.domicile,
                profession_saudi:
                  foundData.profession_saudi || prev.profession_saudi,
                social_media_link:
                  foundData.social_media_link || prev.social_media_link,
                emergency_contact_indonesia:
                  foundData.emergency_contact_indonesia ||
                  foundData.emergency_contact_saudi ||
                  prev.emergency_contact_indonesia,
              },
        );

        if (foundData.domicile || foundData.saudi_address) {
          setPickupLocation(foundData.domicile || foundData.saudi_address);
        }

        setPassportLookupStatus("found");
        setPassportLookupMsg(
          "Data identitas ditemukan! Formulir telah diisi otomatis dari database.",
        );
        toast.success(
          "Data paspor ditemukan! Formulir data diri terisi otomatis.",
        );
      } else {
        setPassportLookupStatus("not_found");
        setPassportLookupMsg(
          "Data paspor belum terdaftar. Silakan lengkapi formulir identitas di bawah.",
        );
      }
    } catch {
      setPassportLookupStatus("not_found");
      setPassportLookupMsg(
        "Data paspor belum terdaftar. Silakan lengkapi formulir identitas di bawah.",
      );
    } finally {
      setIsCheckingPassport(false);
    }
  };

  // A direct visit loads eligible choices without silently choosing a package.
  useEffect(() => {
    const controller = new AbortController();
    setIsFetchingPaket(true);
    setCatalogError("");
    publicApi
      .get("/v1/paket/", { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const list =
          response.data?.results ?? response.data?.data ?? response.data;
        if (!Array.isArray(list)) throw Error("Daftar paket tidak valid.");
        setEligiblePackages(list.filter(eligibleFullPackage));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCatalogError("Gagal memuat pilihan paket. Silakan coba lagi.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsFetchingPaket(false);
      });
    return () => controller.abort();
  }, [catalogAttempt]);

  const variants = fullPackageVariants(selectedPaket);
  useEffect(() => {
    setSelectedVariant(null);
    setSelectedPackageId("");
    setCurrency("");
    setPaymentType("full");
    setCurrentStep(1);
  }, [selectedPaket?.id]);
  const chooseVariant = (id: string) => {
    const item = variants.find((variant) => String(variant.id) === id) ?? null;
    if (item?.id !== selectedVariant?.id) {
      setCurrency("");
      setPaymentType("full");
    }
    setSelectedVariant(item);
    setSelectedPackageId(item ? String(item.id) : "");
  };
  let quote: ReturnType<typeof fullPackageQuote> | null = null;
  let quoteError = "";
  try {
    quote = fullPackageQuote(selectedPaket, selectedVariant, currency);
  } catch (error) {
    quoteError =
      error instanceof Error ? error.message : "Periksa pilihan paket.";
  }
  const packageOptions: PackageOption[] = variants.map((variant) => ({
    id: String(variant.id),
    categoryTag: "Full Package",
    categoryTagClass: "bg-brand-primary/10 text-brand-primary",
    name: variant.name,
    subTypeBadge: "Bus & Visa",
    description: selectedPaket?.description || "",
    priceFormatted: currency
      ? formatMoney(registrationRate(variant, currency), currency)
      : catalogPriceText(
          variant as unknown as Record<string, unknown>,
          "price",
        ),
    priceUnit: "Biaya / Jamaah",
    features: (variant.benefits ?? []).map((title) => ({
      icon: <CheckCircle2 size={14} />,
      title,
    })),
    includedFacilities: variant.benefits ?? [],
  }));
  const currentPackageOption = packageOptions.find(
    (item) => item.id === selectedPackageId,
  ) ?? {
    id: "",
    categoryTag: "Full Package",
    categoryTagClass: "",
    name: selectedPaket?.name || "Pilih Paket Full Package",
    subTypeBadge: "Pilihan belum lengkap",
    description: "Pilih varian dan mata uang dengan tarif yang tersedia.",
    priceFormatted: "Tarif belum dipilih",
    priceUnit: "Biaya / Jamaah",
    features: [],
    includedFacilities: [],
  };

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const formatDepartureDate = (dateStr?: string) => {
    if (!dateStr) return "Jadwal belum tersedia";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "Jadwal belum tersedia";
      const weekday = d.toLocaleDateString("id-ID", { weekday: "long" });
      const day = d.getDate();
      const month = d.toLocaleDateString("id-ID", { month: "long" });
      const year = d.getFullYear();
      return `${weekday}, ${day} ${month} ${year}`;
    } catch {
      return "Jadwal belum tersedia";
    }
  };

  const validateImage = (file: File) => {
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      setError("File harus berupa gambar (JPG, PNG, atau WEBP).");
      return false;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran file maksimal adalah 10MB sesuai batas server (Nginx).");
      return false;
    }
    setError(null);
    return true;
  };

  const calculateAge = (dobString: string) => {
    if (!dobString) return 0;
    const birthDate = new Date(dobString);
    const targetDate = new Date();
    let age = targetDate.getFullYear() - birthDate.getFullYear();
    const monthDiff = targetDate.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && targetDate.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age;
  };

  // ── STEP 1 VALIDATION (DATA DIRI & PASPOR JAMAAH) ──────────────────────────
  const validateStep1 = () => {
    if (!quote) return quoteError;
    if (!/^\d{16}$/.test(nik)) return "NIK asli sesuai KTP wajib 16 digit.";
    if (!formData.place_of_birth.trim())
      return "Tempat lahir sesuai identitas wajib diisi.";
    if (!ktpPhoto) return "Foto KTP wajib diunggah, terpisah dari foto paspor.";
    if (!formData.full_name.trim())
      return "Nama lengkap sesuai lembar identitas paspor wajib diisi.";
    if (!formData.passport_number.trim())
      return "Nomor paspor fisik wajib diisi.";
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(formData.date_of_birth) ||
      !Number.isFinite(Date.parse(formData.date_of_birth)) ||
      new Date(formData.date_of_birth).toISOString().slice(0, 10) !==
        formData.date_of_birth ||
      new Date(formData.date_of_birth) > new Date()
    )
      return "Tanggal lahir wajib valid dan tidak boleh di masa depan.";
    if (!formData.gender) return "Jenis kelamin wajib dipilih.";
    if (!formData.phone.trim())
      return "Nomor WhatsApp aktif untuk koordinasi wajib diisi.";
    if (!pickupLocation.trim())
      return "Lokasi titik kumpul / nama hotel di Makkah wajib diisi.";
    if (!passportPhoto)
      return "Unggah berkas foto paspor & lembar visa wajib dilampirkan.";
    if (!agreedIdentity)
      return "Anda wajib mencentang pernyataan kebenaran data identitas paspor.";
    if (!agreedServiceTerms)
      return "Anda wajib menyetujui Syarat & Ketentuan Layanan Transit Perbatasan.";
    if (formData.date_of_birth && calculateAge(formData.date_of_birth) > 50) {
      return "Pendaftaran gagal: Batas usia maksimal adalah 50 tahun.";
    }
    return null;
  };

  // ── STEP 1 (LENGKAPI DATA) TO STEP 2 (PILIH PAKET) ───────────────────────────
  const handleProceedToStep2 = () => {
    setError(null);
    const err = validateStep1();
    if (err) {
      setError(err);
      window.scrollTo({ top: 420, behavior: "smooth" });
      return;
    }
    setCurrentStep(2);
    window.scrollTo({ top: 400, behavior: "smooth" });
  };

  // ── STEP 2 (PILIH PAKET) TO STEP 3 (PEMBAYARAN) ─────────────────────────────
  const handleProceedToStep3 = () => {
    setError(null);
    if (!quote || !selectedVariant) {
      setError(quoteError || "Pilih varian Full Package dan mata uang.");
      window.scrollTo({ top: 420, behavior: "smooth" });
      return;
    }
    setCurrentStep(3);
    window.scrollTo({ top: 400, behavior: "smooth" });
  };

  // ── SUBMIT STEP 3 (FINAL PAYMENT & REGISTRATION) ─────────────────────────────
  const handleFinalPaymentSubmit = async () => {
    if (saving.current || registrationUncertain) return;
    const invalid = validateStep1();
    if (invalid) {
      setError(invalid);
      return;
    }
    saving.current = true;
    setIsSubmittingPayment(true);
    setError(null);
    try {
      const result = await registerFullPackage({
        package: selectedPaket,
        variant: selectedVariant,
        currency,
        payment_type: paymentType,
        identity: {
          full_name: formData.full_name.trim(),
          ktp_number: nik,
          ktp_photo: ktpPhoto!,
          passport_photo: passportPhoto!,
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          gender: formData.gender,
          passport_number: formData.passport_number.trim().toUpperCase(),
          place_of_birth: formData.place_of_birth.trim(),
          date_of_birth: formData.date_of_birth,
          domicile: pickupLocation.trim(),
          profession_saudi: formData.profession_saudi.trim(),
          social_media_link: formData.social_media_link.trim(),
          emergency_contact_indonesia:
            formData.emergency_contact_indonesia.trim(),
        },
      });
      if (result && active.current) navigate(result.paymentPath);
    } catch (error) {
      if (active.current) {
        if (
          error instanceof Error &&
          error.message.startsWith("Pendaftaran tersimpan")
        )
          setRegistrationUncertain(true);
        const parsed = parseRegistrationError(error);
        setError(parsed.message);
      }
    } finally {
      saving.current = false;
      if (active.current) setIsSubmittingPayment(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-brand-bg text-slate-800 flex flex-col font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white">
      {/* ── NAVBAR RESMI ── */}
      <Navbar activeKey="jadwal-bus" />

      {/* ── HERO SECTION ELEGAN (KONSISTEN DENGAN ATMOSFER LANDING PAGE & REFERENSI TERBARU) ── */}
      <section className="relative w-full min-h-[560px] sm:min-h-[620px] lg:min-h-[660px] flex items-center justify-center overflow-hidden pt-24 sm:pt-28 lg:pt-32 pb-16 sm:pb-20 lg:pb-24">
        {/* Background Image & Warm Sunset Atmosphere */}
        <div className="absolute inset-0 z-0">
          <img
            src="/assets/Background_SectionHero_MenuLayanan.jpeg"
            alt="Doha Skyline Sunset"
            className="w-full h-full object-cover object-[center_35%] pointer-events-none select-none"
            fetchPriority="high"
          />

          {/* Top Navbar Dark Gradient Transition */}
          <div className="absolute top-0 left-0 right-0 w-full pointer-events-none select-none z-[1]">
            <img
              src="/assets/TopBackgroundNavbar_heroSection.png"
              alt="Top Navbar Shadow"
              className="w-full h-32 sm:h-44 md:h-56 object-fill object-top select-none pointer-events-none opacity-80 mix-blend-multiply"
            />
          </div>

          {/* Subtle dimming overlay & brand tint konsisten dengan Home & JadwalBus */}
          <div className="absolute inset-0 bg-black/30 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/15 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade ke bg-brand-bg (Sesuai Referensi Pendaftaran_exit_Qatar.png) */}
          <div className="absolute bottom-0 left-0 right-0 h-32 sm:h-44 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-40% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Content Container (Standard width 1280px) */}
        <div className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 relative z-10 py-4 sm:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Kolom Kiri: Badge, Heading, Subtitle */}
            <div className="lg:col-span-7 text-left space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-sm">
                <div className="w-4 h-4 rounded-full bg-white/25 flex items-center justify-center text-white">
                  <Check size={11} strokeWidth={3} />
                </div>
                <span>PORTAL REGISTRASI RESMI MISYKAT GROUP</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-serif font-bold text-white tracking-tight leading-[1.14] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
                Pendaftaran Exit Qatar
              </h1>

              <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-xl font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                Pilih paket perjalanan yang sesuai dengan kebutuhan legalitas
                izin tinggal dan kenyamanan transit Anda.
              </p>
            </div>

            {/* Kolom Kanan: Card Paket Terpilih */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[440px] sm:max-w-[460px] bg-brand-primary border border-white/15 rounded-[28px] p-6 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.45)] text-white backdrop-blur-md relative overflow-hidden">
                {/* Header Card */}
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wider text-white uppercase">
                    <Ticket size={13} className="text-white/80" />
                    <span>PAKET TERPILIH</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById("pilihan-paket-section")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Ubah Paket</span>
                    <ChevronDown size={14} />
                  </button>
                </div>

                {/* Package Name & Badge */}
                <div className="mt-5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      {currentPackageOption.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-gradient-down/90 border border-white/15 text-[10px] font-semibold text-white/95">
                      {currentPackageOption.subTypeBadge}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-white/70 mt-1.5 leading-relaxed font-light">
                    {currentPackageOption.description}
                  </p>
                </div>

                {/* Box Detail Jadwal & Rute */}
                <div className="bg-[#380018]/90 border border-white/10 rounded-2xl p-4 mt-5 space-y-2.5 text-xs sm:text-[13px]">
                  <div className="flex items-center gap-2.5 text-white/90">
                    <Calendar size={15} className="text-brand-gold shrink-0" />
                    <span className="font-medium">
                      {formatDepartureDate(selectedPaket?.departure_date)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-white/90">
                    <MapPin size={15} className="text-brand-gold shrink-0" />
                    <span className="font-medium">
                      Titik Kumpul: Aziziyah, Mekkah Mukarramah
                    </span>
                  </div>
                </div>

                {/* Footer Card: Tarif */}
                <div className="border-t border-white/10 mt-5 pt-4 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest">
                      TARIF RESMI
                    </p>
                    <p className="text-xs text-white/80 font-medium mt-0.5">
                      All-in transparan
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl sm:text-[28px] font-bold text-brand-gold font-serif">
                      {currentPackageOption.priceFormatted}
                    </span>
                    <span className="text-xs text-white/70 font-normal ml-1.5">
                      / jamaah
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FLOATING STEPPER BAR (PANJANG KONSISTEN & RESPONSIVE MOBILE) ── */}
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-8 lg:px-12 -mt-8 sm:-mt-10 relative z-20">
        <div className="bg-white rounded-2xl sm:rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.06)] border border-gray-100 py-3.5 sm:py-5 px-3 sm:px-10 lg:px-14">
          {/* ── DESKTOP & TABLET VIEW (sm and up: horizontal pill with inline labels) ── */}
          <div className="hidden sm:flex items-center justify-between">
            {/* Step 1: Lengkapi Data */}
            <div
              onClick={() => {
                setCurrentStep(1);
                window.scrollTo({ top: 400, behavior: "smooth" });
              }}
              className="flex items-center gap-3 sm:gap-3.5 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-all ${
                  currentStep >= 1
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {currentStep > 1 ? <Check size={16} strokeWidth={3} /> : "1"}
              </div>
              <div className="text-left">
                <p className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                  1. Lengkapi Data
                </p>
                <p
                  className={`text-[11px] font-bold leading-tight mt-0.5 ${currentStep === 1 ? "text-[#B85D00]" : "text-emerald-700"}`}
                >
                  {currentStep === 1 ? "Sedang Diisi" : "Selesai"}
                </p>
              </div>
            </div>

            {/* Line 1 (Solid clean connector line) */}
            <div className="flex-1 mx-4 sm:mx-8 lg:mx-12 h-[2px] rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  currentStep >= 2 ? "bg-brand-primary w-full" : "w-0"
                }`}
              />
            </div>

            {/* Step 2: Pilih Paket */}
            <div
              onClick={() => {
                if (currentStep === 1) {
                  handleProceedToStep2();
                } else {
                  setCurrentStep(2);
                  window.scrollTo({ top: 400, behavior: "smooth" });
                }
              }}
              className="flex items-center gap-3 sm:gap-3.5 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-all ${
                  currentStep >= 2
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {currentStep > 2 ? <Check size={16} strokeWidth={3} /> : "2"}
              </div>
              <div className="text-left">
                <p
                  className={`text-xs sm:text-sm font-bold leading-tight ${currentStep >= 2 ? "text-gray-900" : "text-gray-600"}`}
                >
                  2. Pilih Paket
                </p>
                <p
                  className={`text-[11px] leading-tight mt-0.5 ${
                    currentStep === 2
                      ? "text-[#B85D00] font-bold"
                      : currentStep > 2
                        ? "text-emerald-700 font-bold"
                        : "text-gray-400 font-medium"
                  }`}
                >
                  {currentStep === 2
                    ? "Sedang Diproses"
                    : currentStep > 2
                      ? "Selesai"
                      : "Selanjutnya"}
                </p>
              </div>
            </div>

            {/* Line 2 */}
            <div className="flex-1 mx-4 sm:mx-8 lg:mx-12 h-[2px] rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  currentStep >= 3 ? "bg-brand-primary w-full" : "w-0"
                }`}
              />
            </div>

            {/* Step 3: Pembayaran */}
            <div
              onClick={() => {
                if (currentStep === 1) {
                  const err = validateStep1();
                  if (err) {
                    setError(err);
                    window.scrollTo({ top: 420, behavior: "smooth" });
                    return;
                  }
                  setCurrentStep(3);
                  window.scrollTo({ top: 400, behavior: "smooth" });
                } else if (currentStep === 2) {
                  handleProceedToStep3();
                } else {
                  setCurrentStep(3);
                  window.scrollTo({ top: 400, behavior: "smooth" });
                }
              }}
              className="flex items-center gap-3 sm:gap-3.5 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-all ${
                  currentStep >= 3
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                3
              </div>
              <div className="text-left">
                <p
                  className={`text-xs sm:text-sm font-bold leading-tight ${currentStep >= 3 ? "text-gray-900" : "text-gray-500"}`}
                >
                  3. Pembayaran
                </p>
                <p
                  className={`text-[11px] leading-tight mt-0.5 ${
                    currentStep === 3
                      ? "text-[#B85D00] font-bold"
                      : "text-gray-400 font-medium"
                  }`}
                >
                  {currentStep === 3 ? "Sedang Diproses" : "Langkah Terakhir"}
                </p>
              </div>
            </div>
          </div>

          {/* ── MOBILE VIEW (< sm: 3-column connected layout without overflow) ── */}
          <div className="sm:hidden grid grid-cols-3 relative">
            {/* Connecting lines container (behind the circles) */}
            <div className="absolute top-4 left-[16.6%] right-[16.6%] h-[2px] bg-gray-200 z-0">
              <div
                className={`h-full bg-brand-primary transition-all duration-300 ${
                  currentStep === 1
                    ? "w-0"
                    : currentStep === 2
                      ? "w-1/2"
                      : "w-full"
                }`}
              />
            </div>

            {/* Step 1 Mobile */}
            <div
              onClick={() => {
                setCurrentStep(1);
                window.scrollTo({ top: 400, behavior: "smooth" });
              }}
              className="flex flex-col items-center text-center relative z-10 cursor-pointer active:scale-95 transition-transform px-1"
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                  currentStep >= 1
                    ? "bg-brand-primary text-white ring-4 ring-white shadow-sm"
                    : "bg-gray-100 text-gray-400 ring-4 ring-white"
                }`}
              >
                {currentStep > 1 ? <Check size={14} strokeWidth={3} /> : "1"}
              </div>
              <p
                className={`text-[11px] font-bold leading-tight mt-1.5 ${currentStep === 1 ? "text-gray-900" : "text-gray-600"}`}
              >
                1. Data Diri
              </p>
              <p
                className={`text-[10px] font-bold leading-tight mt-0.5 ${currentStep === 1 ? "text-[#B85D00]" : "text-emerald-700"}`}
              >
                {currentStep === 1 ? "Sedang Diisi" : "Selesai"}
              </p>
            </div>

            {/* Step 2 Mobile */}
            <div
              onClick={() => {
                if (currentStep === 1) {
                  handleProceedToStep2();
                } else {
                  setCurrentStep(2);
                  window.scrollTo({ top: 400, behavior: "smooth" });
                }
              }}
              className="flex flex-col items-center text-center relative z-10 cursor-pointer active:scale-95 transition-transform px-1"
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                  currentStep >= 2
                    ? "bg-brand-primary text-white ring-4 ring-white shadow-sm"
                    : "bg-gray-100 text-gray-400 ring-4 ring-white"
                }`}
              >
                {currentStep > 2 ? <Check size={14} strokeWidth={3} /> : "2"}
              </div>
              <p
                className={`text-[11px] font-bold leading-tight mt-1.5 ${currentStep === 2 ? "text-gray-900" : "text-gray-500"}`}
              >
                2. Pilih Paket
              </p>
              <p
                className={`text-[10px] leading-tight mt-0.5 ${
                  currentStep === 2
                    ? "text-[#B85D00] font-bold"
                    : currentStep > 2
                      ? "text-emerald-700 font-bold"
                      : "text-gray-400 font-medium"
                }`}
              >
                {currentStep === 2
                  ? "Diproses"
                  : currentStep > 2
                    ? "Selesai"
                    : "Selanjutnya"}
              </p>
            </div>

            {/* Step 3 Mobile */}
            <div
              onClick={() => {
                if (currentStep === 1) {
                  const err = validateStep1();
                  if (err) {
                    setError(err);
                    window.scrollTo({ top: 420, behavior: "smooth" });
                    return;
                  }
                  setCurrentStep(3);
                  window.scrollTo({ top: 400, behavior: "smooth" });
                } else if (currentStep === 2) {
                  handleProceedToStep3();
                } else {
                  setCurrentStep(3);
                  window.scrollTo({ top: 400, behavior: "smooth" });
                }
              }}
              className="flex flex-col items-center text-center relative z-10 cursor-pointer active:scale-95 transition-transform px-1"
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                  currentStep >= 3
                    ? "bg-brand-primary text-white ring-4 ring-white shadow-sm"
                    : "bg-gray-100 text-gray-400 ring-4 ring-white"
                }`}
              >
                3
              </div>
              <p
                className={`text-[11px] font-bold leading-tight mt-1.5 ${currentStep === 3 ? "text-gray-900" : "text-gray-500"}`}
              >
                3. Pembayaran
              </p>
              <p
                className={`text-[10px] leading-tight mt-0.5 ${
                  currentStep === 3
                    ? "text-[#B85D00] font-bold"
                    : "text-gray-400 font-medium"
                }`}
              >
                {currentStep === 3 ? "Diproses" : "Terakhir"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT CONTAINER (2 KOLOM: PILIHAN PAKET & STICKY RINGKASAN) ── */}
      <main
        id="pilihan-paket-section"
        className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 mt-10 mb-20 flex-1"
      >
        <section
          className="bg-white border border-gray-200 rounded-[26px] p-5 sm:p-6 mb-6 space-y-4"
          aria-label="Pilihan Full Package"
        >
          <h2 className="font-serif font-bold text-xl text-brand-primary">
            Pilih Paket, Program & Mata Uang
          </h2>
          {isFetchingPaket ? (
            <p role="status" className="text-sm text-gray-500">
              Memuat paket yang tersedia…
            </p>
          ) : catalogError ? (
            <div role="alert" className="text-sm text-rose-700 space-y-3">
              <p>{catalogError}</p>
              <button
                type="button"
                onClick={() => setCatalogAttempt(catalogAttempt + 1)}
                className="px-4 py-2 rounded-xl bg-brand-primary text-white"
              >
                Coba Lagi
              </button>
            </div>
          ) : !eligiblePackages.length ? (
            <div role="status" className="space-y-3 text-sm">
              <p>
                Belum ada paket Full Package aktif yang tersedia untuk
                pendaftaran.
              </p>
              <button
                type="button"
                onClick={() => navigate("/jadwal-bus")}
                className="px-4 py-3 rounded-xl bg-brand-primary text-white"
              >
                Pilih Layanan Lain
              </button>
            </div>
          ) : (
            <>
              <label className="block font-bold text-xs text-gray-600">
                Paket Full Package
                <select
                  aria-label="Paket Full Package"
                  disabled={isSubmittingPayment}
                  value={selectedPaket?.id ?? ""}
                  onChange={(event) => {
                    const item = eligiblePackages.find(
                      (pkg) => String(pkg.id) === event.target.value,
                    );
                    if (item) setSelectedPaket(item);
                  }}
                  className="mt-2 w-full border border-gray-200 rounded-xl p-3 text-sm"
                >
                  <option value="" disabled>
                    Pilih paket yang tersedia
                  </option>
                  {eligiblePackages.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              {selectedPaket && (
                <label className="block font-bold text-xs text-gray-600">
                  Program Full Package
                  <select
                    aria-label="Program Full Package"
                    disabled={isSubmittingPayment}
                    value={selectedVariant?.id ?? ""}
                    onChange={(event) => chooseVariant(event.target.value)}
                    className="mt-2 w-full border border-gray-200 rounded-xl p-3 text-sm"
                  >
                    <option value="" disabled>
                      Pilih varian aktif
                    </option>
                    {variants.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {selectedVariant && (
                <RegistrationCurrency
                  variant={selectedVariant}
                  value={currency}
                  onChange={(value) => {
                    setCurrency(value);
                    setPaymentType("full");
                  }}
                  disabled={isSubmittingPayment}
                />
              )}
              {quoteError && (
                <p role="status" className="text-xs text-amber-800">
                  {quoteError}
                </p>
              )}
            </>
          )}
        </section>
        {existingRegistration ? (
          <section className="bg-white border border-gray-200 rounded-3xl p-6 space-y-4">
            <h2 className="font-serif font-bold text-xl text-brand-primary">
              Pendaftaran sudah tersimpan
            </h2>
            <p className="text-sm text-gray-600">
              Lanjutkan pembayaran invoice yang sama tanpa mengirim pendaftaran
              ulang.
            </p>
            <button
              type="button"
              onClick={() => navigate(existingRegistration.paymentPath)}
              className="btn-gradient-primary text-white px-6 py-3 rounded-xl font-bold"
            >
              Lanjut ke Invoice
            </button>
          </section>
        ) : !selectedPaket ? (
          <p role="status" className="text-sm text-gray-600">
            Pilih paket yang tersedia untuk melengkapi pendaftaran.
          </p>
        ) : currentStep === 1 ? (
          /* ── STEP 1: FORMULIR LENGKAPI DATA DIRI & PASPOR JAMAAH (SESUAI REFERENSI PILIHAN_LENGKAPI DATA.PNG) ── */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-300">
            {/* ── KOLOM KIRI (7 SPAN): FORMULIR DATA JAMAAH (4 CARD) ── */}
            <div className="lg:col-span-7 space-y-6">
              {/* Header Step 2 (Konsisten dengan Header Step 1 & Tata Letak Halaman) */}
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                    <FileText size={18} />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-brand-primary tracking-tight">
                    Lengkapi Data Diri & Paspor
                  </h2>
                </div>
                <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full border border-gray-200/60">
                  Langkah 1 dari 3
                </span>
              </div>

              <section
                className="bg-white border border-gray-200 rounded-[26px] p-6 space-y-4"
                aria-label="Identitas sesuai KTP"
              >
                <label className="block text-xs font-bold text-gray-600">
                  NIK sesuai KTP
                  <input
                    aria-label="NIK sesuai KTP"
                    value={nik}
                    onChange={(event) =>
                      setNik(event.target.value.replace(/\D/g, ""))
                    }
                    inputMode="numeric"
                    maxLength={16}
                    className="mt-2 w-full border border-gray-200 rounded-xl p-3"
                  />
                </label>
                <label className="block text-xs font-bold text-gray-600">
                  Tempat lahir sesuai identitas
                  <input
                    aria-label="Tempat lahir sesuai identitas"
                    value={formData.place_of_birth}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        place_of_birth: event.target.value,
                      })
                    }
                    className="mt-2 w-full border border-gray-200 rounded-xl p-3"
                  />
                </label>
                <label className="block text-xs font-bold text-gray-600">
                  Email (opsional)
                  <input
                    type="email"
                    aria-label="Email (opsional)"
                    value={formData.email}
                    onChange={(event) =>
                      setFormData({ ...formData, email: event.target.value })
                    }
                    className="mt-2 w-full border border-gray-200 rounded-xl p-3"
                  />
                </label>
                <label className="block text-xs font-bold text-gray-600">
                  Foto KTP asli (JPG/PNG/WEBP, maksimal 10 MB)
                  <input
                    aria-label="Foto KTP asli"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file && validateImage(file)) setKtpPhoto(file);
                      event.target.value = "";
                    }}
                    className="mt-2 block w-full text-sm"
                  />
                </label>
                {ktpPhoto && (
                  <p className="text-xs text-emerald-700 break-all">
                    {ktpPhoto.name}
                  </p>
                )}
              </section>
              {/* CARD 1: DATA IDENTITAS JAMAAH */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                {/* Header Card 1 */}
                <div className="flex items-center gap-3.5 pb-3 border-b border-gray-100">
                  <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-white shrink-0 shadow-sm">
                    <IdCard size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                      Data Identitas Jamaah
                    </h2>
                    <p className="text-xs text-gray-500 font-light mt-0.5">
                      Pastikan ejaan nama dan detail sesuai paspor fisik yang
                      berlaku.
                    </p>
                  </div>
                </div>

                {/* Form Fields Card 1 */}
                <div className="space-y-4 pt-1">
                  {/* Field 1 (Paling Atas): Nomor Paspor & Tombol Cek Database */}
                  <div className="space-y-1.5 p-4 rounded-2xl bg-gradient-to-br from-amber-50/50 via-white to-brand-primary/5 border border-brand-primary/20 shadow-xs">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <label className="text-[11px] font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText size={14} className="text-brand-primary" />
                        Nomor Paspor *
                      </label>
                      <span className="text-[11px] text-gray-500 font-medium">
                        Cek otomatis identitas di database
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <FileText
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                          type="text"
                          placeholder="CONTOH: A12345678"
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-semibold text-gray-900 placeholder:text-gray-400 uppercase tracking-wider"
                          value={formData.passport_number}
                          onChange={(e) => {
                            const val = e.target.value.toUpperCase();
                            setFormData({ ...formData, passport_number: val });
                            if (passportLookupStatus !== "idle") {
                              setPassportLookupStatus("idle");
                              setPassportLookupMsg("");
                            }
                          }}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val.length >= 6) {
                              handleCheckPassport(val);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleCheckPassport();
                            }
                          }}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCheckPassport()}
                        disabled={
                          isCheckingPassport || !formData.passport_number.trim()
                        }
                        className="px-4 sm:px-5 py-3.5 bg-brand-primary hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all shrink-0 cursor-pointer"
                      >
                        {isCheckingPassport ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span className="hidden sm:inline">
                              Memeriksa...
                            </span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={15} />
                            <span>Cek Data</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Feedback Status Pengecekan */}
                    {isCheckingPassport && (
                      <p className="text-xs text-amber-600 flex items-center gap-1.5 pt-1 font-medium animate-pulse">
                        <Loader2 size={13} className="animate-spin shrink-0" />
                        Sedang memeriksa data identitas berdasarkan paspor di
                        database...
                      </p>
                    )}

                    {!isCheckingPassport &&
                      passportLookupStatus === "found" && (
                        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                          <CheckCircle2
                            size={16}
                            className="text-emerald-600 shrink-0 mt-0.5"
                          />
                          <div>
                            <p className="font-bold">{passportLookupMsg}</p>
                            <p className="text-[11px] text-emerald-700/90 mt-0.5">
                              Data nama, tanggal lahir, kontak, dan alamat telah
                              disinkronkan. Anda dapat langsung melanjutkan atau
                              memperbarui jika diperlukan.
                            </p>
                          </div>
                        </div>
                      )}

                    {!isCheckingPassport &&
                      passportLookupStatus === "not_found" && (
                        <div className="flex items-start gap-2 p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
                          <AlertCircle
                            size={16}
                            className="text-blue-600 shrink-0 mt-0.5"
                          />
                          <div>
                            <p className="font-bold">Paspor Belum Terdaftar</p>
                            <p className="text-[11px] text-blue-700/90 mt-0.5">
                              Data identitas belum tersedia di database. Silakan
                              lengkapi formulir identitas di bawah secara
                              manual.
                            </p>
                          </div>
                        </div>
                      )}
                  </div>

                  {/* 2 Kolom: Nama Lengkap & Kewarganegaraan */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Nama Lengkap */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                          Nama Lengkap (Sesuai Paspor) *
                        </label>
                      </div>
                      <div className="relative">
                        <User
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                          type="text"
                          placeholder="Contoh: MUHAMMAD FARHAN RIYADI"
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400 uppercase"
                          value={formData.full_name}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              full_name: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    {/* Kewarganegaraan */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Kewarganegaraan *
                      </label>
                      <div className="relative">
                        <Globe
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        />
                        <select
                          value={nationality}
                          onChange={(e) => setNationality(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-10 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 appearance-none cursor-pointer"
                        >
                          <option value="Indonesia (Paspor RI)">
                            Indonesia (Paspor RI)
                          </option>
                          <option value="Malaysia (Paspor Malaysia)">
                            Malaysia (Paspor Malaysia)
                          </option>
                          <option value="Singapura (Paspor Singapura)">
                            Singapura (Paspor Singapura)
                          </option>
                          <option value="Lainnya">Lainnya / WNA</option>
                        </select>
                        <ChevronDown
                          size={16}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 2 Kolom: Tanggal Lahir & Jenis Kelamin */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    {/* Tanggal Lahir */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Tanggal Lahir *
                      </label>
                      <div className="relative">
                        <CalendarDays
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        />
                        <input
                          type="date"
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900"
                          value={formData.date_of_birth}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              date_of_birth: e.target.value,
                            })
                          }
                        />
                      </div>
                      {formData.date_of_birth &&
                        calculateAge(formData.date_of_birth) > 50 && (
                          <p className="text-[11px] font-bold text-rose-600 mt-1">
                            Peringatan: Batas usia maksimal adalah 50 tahun.
                          </p>
                        )}
                    </div>

                    {/* Jenis Kelamin */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Jenis Kelamin *
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, gender: "male" })
                          }
                          className={`py-3.5 px-3 rounded-xl border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                            formData.gender === "male"
                              ? "border-brand-primary bg-brand-primary/5 text-gray-900 font-bold shadow-sm"
                              : "border-gray-200 bg-gray-50/60 text-gray-600 hover:border-gray-300"
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              formData.gender === "male"
                                ? "border-brand-primary"
                                : "border-gray-300"
                            }`}
                          >
                            {formData.gender === "male" && (
                              <div className="w-2 h-2 rounded-full bg-brand-primary" />
                            )}
                          </div>
                          <span className="text-xs">Laki-laki</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setFormData({ ...formData, gender: "female" })
                          }
                          className={`py-3.5 px-3 rounded-xl border flex items-center justify-center gap-2 cursor-pointer transition-all ${
                            formData.gender === "female"
                              ? "border-brand-primary bg-brand-primary/5 text-gray-900 font-bold shadow-sm"
                              : "border-gray-200 bg-gray-50/60 text-gray-600 hover:border-gray-300"
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              formData.gender === "female"
                                ? "border-brand-primary"
                                : "border-gray-300"
                            }`}
                          >
                            {formData.gender === "female" && (
                              <div className="w-2 h-2 rounded-full bg-brand-primary" />
                            )}
                          </div>
                          <span className="text-xs">Perempuan</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Nomor WhatsApp */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Nomor WhatsApp Aktif (Untuk Koordinasi Perjalanan) *
                    </label>
                    <InternationalPhoneInput
                      value={formData.phone}
                      onChange={(val) =>
                        setFormData({ ...formData, phone: val })
                      }
                      placeholder="812-3456-7890"
                      variant="form"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      Pastikan nomor aktif selama di Saudi Arabia agar tim
                      fasilitator dapat menghubungi via WhatsApp call/chat.
                    </p>
                  </div>
                </div>
              </div>

              {/* CARD 2: INFORMASI DOKUMEN & VISA KSA */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                {/* Header Card 2 */}
                <div className="flex items-center gap-3.5 pb-3 border-b border-gray-100">
                  <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-white shrink-0 shadow-sm">
                    <FileCheck size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                      Informasi Dokumen & Visa KSA
                    </h2>
                    <p className="text-xs text-gray-500 font-light mt-0.5">
                      Digunakan oleh petugas perbatasan Salwa untuk verifikasi
                      kepatuhan overstay.
                    </p>
                  </div>
                </div>

                {/* Form Fields Card 2 */}
                <div className="space-y-4 pt-1">
                  {/* Tipe Visa KSA */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Tipe Visa KSA Saat Ini *
                    </label>
                    <div className="relative">
                      <FileText
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                      <select
                        value={visaType}
                        onChange={(e) => setVisaType(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-10 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 appearance-none cursor-pointer"
                      >
                        <option value="Visa Umrah (Multiple / Single Entry 90 Hari)">
                          Visa Umrah (Multiple / Single Entry 90 Hari)
                        </option>
                        <option value="Visa Turis (Tourist eVisa 90 Hari / 1 Tahun)">
                          Visa Turis (Tourist eVisa 90 Hari / 1 Tahun)
                        </option>
                        <option value="Visa Kunjungan Pribadi (Personal Visit Visa)">
                          Visa Kunjungan Pribadi (Personal Visit Visa)
                        </option>
                        <option value="Visa Ziarah Keluarga (Family Visit Visa)">
                          Visa Ziarah Keluarga (Family Visit Visa)
                        </option>
                        <option value="Visa Kerja / Iqama Resmi">
                          Visa Kerja / Iqama Resmi
                        </option>
                      </select>
                      <ChevronDown
                        size={16}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                    </div>
                  </div>

                  {/* 2 Kolom: Tanggal Masuk Saudi & Estimasi Habis Stay */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    {/* Tanggal Masuk */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Tanggal Masuk Saudi Terakhir *
                      </label>
                      <div className="relative">
                        <Calendar
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        />
                        <input
                          type="date"
                          value={entryDateSaudi}
                          onChange={(e) => setEntryDateSaudi(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900"
                        />
                      </div>
                    </div>

                    {/* Estimasi Habis Masa Stay */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider truncate">
                          Estimasi Habis Masa Stay *
                        </label>
                        <span className="text-[9px] font-bold text-[#A35D08] bg-[#FFF4E5] border border-[#FCE1B6] px-1.5 py-0.5 rounded tracking-wider shrink-0 uppercase">
                          Cek Stempel Imigrasi
                        </span>
                      </div>
                      <div className="relative">
                        <Clock
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                        />
                        <input
                          type="date"
                          value={stayExpiryDate}
                          onChange={(e) => setStayExpiryDate(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Upload Foto Paspor & Lembar Visa */}
                  <div className="space-y-2 pt-1">
                    <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Unggah Foto Paspor & Lembar Visa KSA *
                    </label>

                    <div
                      role="button"
                      tabIndex={0}
                      aria-label="Unggah foto paspor"
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          document
                            .getElementById("passport_photo_step2")
                            ?.click();
                        }
                      }}
                      onClick={() =>
                        document.getElementById("passport_photo_step2")?.click()
                      }
                      className={`relative rounded-2xl border-2 border-dashed p-7 text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                        passportPhoto
                          ? "border-emerald-500/50 bg-emerald-50/20"
                          : "border-gray-200 bg-[#FAF8F5] hover:bg-[#FAF5EC] hover:border-brand-primary/40"
                      }`}
                    >
                      {passportPhoto ? (
                        <div className="flex flex-col items-center">
                          <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-2 shadow-md shadow-emerald-500/20">
                            <CheckCircle2 size={24} />
                          </div>
                          <span className="text-sm font-bold text-emerald-900 max-w-sm truncate">
                            {passportPhoto.name}
                          </span>
                          <span className="text-xs text-gray-500 mt-0.5">
                            {(passportPhoto.size / 1024 / 1024).toFixed(2)} MB •
                            Berkas Terpilih
                          </span>
                          <button
                            type="button"
                            className="mt-3 px-4 py-1.5 bg-brand-primary text-white rounded-lg text-xs font-bold hover:brightness-110 active:scale-95 transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPassportPhoto(null);
                            }}
                          >
                            Ganti Berkas
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center text-center">
                          <div className="w-12 h-12 rounded-full bg-brand-primary text-white flex items-center justify-center mb-3 shadow-md">
                            <Upload size={22} />
                          </div>
                          <p className="text-sm font-medium text-gray-800">
                            Tarik berkas foto paspor ke sini, atau{" "}
                            <span className="text-brand-primary font-bold underline">
                              Pilih File
                            </span>
                          </p>
                          <p className="text-[11px] text-gray-400 mt-1 max-w-md">
                            Dukungan format: JPG, PNG, atau WEBP (Ukuran
                            maksimal 10 MB). Pastikan halaman identitas terbaca
                            terang.
                          </p>
                        </div>
                      )}

                      <input
                        id="passport_photo_step2"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file && validateImage(file))
                            setPassportPhoto(file);
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* CARD 3: TITIK JEMPUT & KEBUTUHAN KHUSUS */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                {/* Header Card 3 */}
                <div className="flex items-center gap-3.5 pb-3 border-b border-gray-100">
                  <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-white shrink-0 shadow-sm">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                      Titik Jemput & Kebutuhan Khusus
                    </h2>
                    <p className="text-xs text-gray-500 font-light mt-0.5">
                      Koordinasi penjemputan bagasi dan kesiapan kursi
                      rombongan.
                    </p>
                  </div>
                </div>

                {/* Form Fields Card 3 */}
                <div className="space-y-4 pt-1">
                  {/* Lokasi Titik Kumpul / Nama Hotel di Makkah */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Lokasi Titik Kumpul / Nama Hotel di Makkah *
                    </label>
                    <div className="relative">
                      <Building2
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="text"
                        placeholder="Contoh: Hotel Retaj Al-Rayan / Basecamp Aziziyah Depan Masjid Bin Baz"
                        className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400"
                        value={pickupLocation}
                        onChange={(e) => setPickupLocation(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Catatan Khusus / Permintaan Tambahan */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Catatan Khusus / Permintaan Tambahan
                      </label>
                      <span className="text-[10px] font-bold text-gray-400 uppercase">
                        OPSIONAL
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      disabled
                      placeholder="Contoh: Membawa lansia dengan kursi roda lipat, kebutuhan menu bebas garam, atau konfirmasi koper ekstra..."
                      className="w-full bg-white border border-gray-200 rounded-xl p-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400 resize-none"
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                    />
                    <p className="text-xs text-slate-500">Untuk menyampaikan catatan khusus, silakan hubungi admin melalui halaman <a href="/kontak" className="text-brand-primary underline">Kontak</a>.</p>
                  </div>
                </div>
              </div>

              {/* CARD 4: PERNYATAAN & KEBIJAKAN LAYANAN */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-4">
                <div className="flex items-center gap-2.5 text-brand-primary">
                  <ShieldCheck
                    size={20}
                    className="text-brand-primary shrink-0"
                  />
                  <h3 className="text-base sm:text-lg font-serif font-bold text-gray-900 tracking-tight">
                    Pernyataan & Kebijakan Layanan
                  </h3>
                </div>

                <div className="space-y-3 pt-1">
                  {/* Checkbox 1 */}
                  <label className="flex items-start gap-3 cursor-pointer group select-none">
                    <input
                      type="checkbox"
                      checked={agreedIdentity}
                      onChange={(e) => setAgreedIdentity(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary/20 accent-brand-primary cursor-pointer shrink-0"
                    />
                    <span className="text-xs text-gray-600 leading-relaxed group-hover:text-gray-900 transition-colors">
                      Saya menyatakan bahwa seluruh data identitas, status visa,
                      dan nomor kontak yang saya isi adalah benar, valid, serta
                      sesuai dengan dokumen paspor Republik Indonesia asli yang
                      masih berlaku minimal 6 bulan.
                    </span>
                  </label>

                  {/* Checkbox 2 */}
                  <label className="flex items-start gap-3 cursor-pointer group select-none">
                    <input
                      type="checkbox"
                      checked={agreedServiceTerms}
                      onChange={(e) => setAgreedServiceTerms(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary/20 accent-brand-primary cursor-pointer shrink-0"
                    />
                    <span className="text-xs text-gray-600 leading-relaxed group-hover:text-gray-900 transition-colors">
                      Saya menyetujui{" "}
                      <span className="text-brand-primary font-semibold underline underline-offset-2">
                        Syarat & Ketentuan Transit Perbatasan Salwa-Qatar
                      </span>
                      , ketentuan bagasi kabin resmi, serta{" "}
                      <span className="text-brand-primary font-semibold underline underline-offset-2">
                        Kebijakan Privasi Penanganan Dokumen Misykat Group
                      </span>
                      .
                    </span>
                  </label>
                </div>
              </div>

              {/* Error Message if any */}
              {error && (
                <div className="bg-rose-50 text-rose-600 text-xs font-bold p-4 rounded-2xl flex items-center gap-2.5 border border-rose-100">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {/* Tombol CTA Bawah Form: Lanjutkan ke Pemilihan Paket */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={
                    isLoading ||
                    (formData.date_of_birth
                      ? calculateAge(formData.date_of_birth) > 50
                      : false)
                  }
                  onClick={handleProceedToStep2}
                  className="w-full bg-gradient-to-r from-brand-gradient-top to-brand-gradient-down hover:brightness-110 active:scale-[0.99] text-white py-4 rounded-2xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/25 transition-all cursor-pointer disabled:bg-gray-300 disabled:shadow-none"
                >
                  {isLoading ? (
                    <Loader2 className="animate-spin w-5 h-5" />
                  ) : (
                    <>
                      <span>Lanjutkan ke Pemilihan Paket</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ── KOLOM KANAN (5 SPAN): PANDUAN PENGISIAN & TRUST BADGES ── */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              {/* CARD PANDUAN & SYARAT BERKAS */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] relative overflow-hidden space-y-5">
                {/* Top Accent Bar */}
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-brand-gradient-top via-brand-gold to-brand-gradient-down" />

                {/* Header */}
                <div className="flex items-center justify-between pt-1 pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                      <FileCheck size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-brand-primary uppercase tracking-wider">
                        LANGKAH 1 DARI 3
                      </p>
                      <h3 className="text-lg font-bold text-gray-900 font-serif">
                        Panduan & Syarat Berkas
                      </h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#FFF4E5] text-[#A35D08] border border-[#FCE1B6]">
                    WAJIB VALID
                  </span>
                </div>

                {/* Checklist Syarat Berkas */}
                <div className="space-y-3 text-xs text-gray-600">
                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2
                      size={16}
                      className="text-emerald-600 shrink-0 mt-0.5"
                    />
                    <div>
                      <p className="font-bold text-gray-900">
                        Kesesuaian Identitas Paspor
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Pastikan ejaan nama lengkap dan nomor paspor persis
                        dengan buku paspor fisik Anda.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2
                      size={16}
                      className="text-emerald-600 shrink-0 mt-0.5"
                    />
                    <div>
                      <p className="font-bold text-gray-900">
                        Masa Berlaku Paspor Minimal 6 Bulan
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Sesuai regulasi transit internasional Jawazat, masa
                        berlaku paspor tidak boleh kurang dari 6 bulan.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2
                      size={16}
                      className="text-emerald-600 shrink-0 mt-0.5"
                    />
                    <div>
                      <p className="font-bold text-gray-900">
                        Batas Usia Maksimal 50 Tahun
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Layanan bus transit perbatasan darat dibatasi maksimal
                        usia 50 tahun untuk kelancaran clearance fisik.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2
                      size={16}
                      className="text-emerald-600 shrink-0 mt-0.5"
                    />
                    <div>
                      <p className="font-bold text-gray-900">
                        Nomor WhatsApp Aktif
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Digunakan tim muthowif lapangan untuk koordinasi titik
                        kumpul hotel di Makkah.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* CARD TRUST BADGES */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-[0_4px_16px_rgba(0,0,0,0.02)] space-y-2.5 text-xs text-gray-700">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck
                    size={18}
                    className="text-brand-primary shrink-0"
                  />
                  <span className="font-medium">
                    Garansi Pendampingan Petugas Imigrasi Salwa 24/7
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Lock size={16} className="text-brand-primary shrink-0" />
                  <span className="font-medium">
                    Enkripsi Data Pribadi & Berkas Paspor Terlindungi
                  </span>
                </div>
              </div>

              {/* CARD BUTUH BANTUAN */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-[0_4px_16px_rgba(0,0,0,0.02)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                    <Users size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                      Butuh Bantuan Pengisian?
                    </h4>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Konsultasi langsung via WhatsApp
                    </p>
                  </div>
                </div>

                <a
                  href="/kontak"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow-md shadow-emerald-600/20"
                >
                  <MessageCircle size={18} />
                </a>
              </div>

              {/* CARD PENTING DIPERHATIKAN */}
              <div className="bg-[#FFFBEB] rounded-2xl p-4 border border-[#FEF3C7] flex items-start gap-3">
                <AlertCircle
                  size={18}
                  className="text-amber-600 shrink-0 mt-0.5"
                />
                <div>
                  <h4 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                    PENTING DIPERHATIKAN
                  </h4>
                  <p className="text-xs text-amber-800 leading-relaxed font-light">
                    Bagi pemegang <strong>Visa Umrah Multiple 90 Hari</strong>,
                    pastikan tanggal keberangkatan bus belum melewati batas
                    akhir izin tinggal stempel imigrasi kedatangan Anda.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : currentStep === 2 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* ── STEP 2: PILIHAN PAKET TERSEDIA & STICKY RINGKASAN ── */
            /* ── KOLOM KIRI (7 SPAN): PILIHAN PAKET TERSEDIA ── */}
            <div className="lg:col-span-7 space-y-5">
              {/* Header List */}
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                    <SlidersHorizontal size={18} />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-brand-primary tracking-tight">
                    Pilihan Paket Tersedia
                  </h2>
                </div>
                <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-full border border-gray-200/60">
                  Langkah 2 dari 3
                </span>
              </div>

              {/* Grid 4 Kartu Paket Atas (2 Kolom) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {packageOptions.map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => chooseVariant(pkg.id)}
                      className={`relative rounded-[22px] p-5 cursor-pointer transition-all duration-200 border-2 flex flex-col justify-between ${
                        isSelected
                          ? "bg-white border-brand-primary shadow-lg shadow-brand-primary/10 ring-2 ring-brand-primary/15"
                          : "bg-white border-gray-200/80 hover:border-gray-300 hover:shadow-sm"
                      }`}
                    >
                      <div>
                        {/* Top Tag & Radio Indicator */}
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${pkg.categoryTagClass}`}
                            >
                              {pkg.categoryTag}
                            </span>
                            {pkg.isPopular && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                                ★ Populer
                              </span>
                            )}
                          </div>

                          {/* Radio Dot */}
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? "border-brand-primary bg-white"
                                : "border-gray-300 bg-white"
                            }`}
                          >
                            {isSelected && (
                              <div className="w-2.5 h-2.5 rounded-full bg-brand-primary" />
                            )}
                          </div>
                        </div>

                        {/* Nama Paket & Deskripsi */}
                        <h3 className="text-base font-bold text-gray-900 leading-snug">
                          {pkg.name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">
                          {pkg.description}
                        </p>

                        {/* Fitur Fasilitas (Grid Box Abu Lembut) */}
                        <div className="bg-[#FAF8F5] rounded-xl p-3 mt-4 space-y-2 border border-gray-100">
                          {pkg.features.map((feat, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 text-xs"
                            >
                              <span className="shrink-0">{feat.icon}</span>
                              <span
                                className={`font-medium truncate ${
                                  feat.isCross
                                    ? "text-gray-400 line-through"
                                    : "text-gray-700"
                                }`}
                              >
                                {feat.title}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Footer Kartu */}
                      <div className="mt-4 pt-3 border-t border-gray-100 flex items-end justify-between">
                        <div>
                          <p className="text-[10px] font-medium text-gray-400">
                            {pkg.priceUnit}
                          </p>
                          <p className="text-lg font-bold text-brand-primary leading-tight">
                            {pkg.priceFormatted}
                          </p>
                        </div>
                        <div className="text-right">
                          {pkg.bottomRightTag ? (
                            <span className="text-[10px] font-bold text-rose-600 block">
                              {pkg.bottomRightTag}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-gray-500 hover:text-gray-800 flex items-center gap-0.5">
                              Rincian <ChevronDown size={14} />
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── KOLOM KANAN (5 SPAN): STICKY CARD RINGKASAN PENDAFTARAN ── */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                {/* Header Ringkasan */}
                <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                      <FileText size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-brand-primary uppercase tracking-wider">
                        LANGKAH 2 DARI 3
                      </p>
                      <h3 className="text-lg font-bold text-gray-900 font-serif">
                        Ringkasan Pemesanan
                      </h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#FFF4E5] text-[#A35D08] border border-[#FCE1B6]">
                    {currentPackageOption.subTypeBadge}
                  </span>
                </div>

                {/* Info Jamaah Terdaftar dari Langkah 1 */}
                {formData.full_name && (
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-gray-700">
                    <div className="w-7 h-7 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                      <User size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-gray-900 truncate leading-tight">
                        {formData.full_name}
                      </p>
                      <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                        Paspor: {formData.passport_number || "Terlampir"} •{" "}
                        {formData.phone || "-"}
                      </p>
                    </div>
                  </div>
                )}

                {/* Box Detail Keberangkatan & Paket */}
                <div className="bg-[#FAF8F5] rounded-2xl p-4 space-y-3 border border-gray-100 text-xs">
                  <div>
                    <div className="flex items-center gap-1.5 text-gray-500 font-semibold mb-1">
                      <Calendar size={13} className="text-brand-primary" />
                      <span>Jadwal Keberangkatan</span>
                    </div>
                    <p className="font-bold text-gray-900 text-[13px]">
                      {formatDepartureDate(selectedPaket?.departure_date)}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Waktu keberangkatan mengikuti konfirmasi operator.
                    </p>
                  </div>

                  <div className="pt-2 border-t border-gray-200/60">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
                      PAKET TERPILIH
                    </p>
                    <p className="font-bold text-gray-900 text-sm">
                      {currentPackageOption.name}
                    </p>
                  </div>
                </div>

                {/* Fasilitas Termasuk */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                    FASILITAS TERMASUK
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {currentPackageOption.includedFacilities.map((fac, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 text-gray-700 bg-gray-50/70 p-2 rounded-lg border border-gray-100"
                      >
                        <CheckCircle2
                          size={14}
                          className="text-emerald-600 shrink-0"
                        />
                        <span className="truncate font-medium">{fac}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rincian Harga & Total */}
                <div className="border-t border-gray-100 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Harga Paket (1 Orang)</span>
                    <span className="font-bold text-gray-900">
                      {currentPackageOption.priceFormatted}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Biaya Admin & Tax</span>
                    <span className="font-medium text-gray-500">
                      Mengikuti invoice server
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Layanan Konsultasi</span>
                    <span className="font-bold text-emerald-600">Gratis</span>
                  </div>

                  <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between items-end">
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        Total Estimasi
                      </p>
                      <p className="text-[10px] text-gray-400">
                        All-in transparan
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-serif font-bold text-brand-primary leading-tight">
                        {currentPackageOption.priceFormatted}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Security Trust Badge */}
                <div className="flex items-start gap-2.5 text-[11px] text-gray-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <ShieldCheck
                    size={16}
                    className="text-emerald-600 shrink-0 mt-0.5"
                  />
                  <p className="leading-snug">
                    Data & identitas paspor Anda dilindungi enkripsi standar
                    operasional resmi Misykat Group.
                  </p>
                </div>

                {/* Tombol Aksi Utama: Lanjutkan ke Pengisian Data */}
                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    onClick={handleProceedToStep3}
                    className="w-full bg-gradient-to-r from-brand-gradient-top to-brand-gradient-down hover:brightness-110 active:scale-[0.99] text-white py-4 rounded-2xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/25 transition-all cursor-pointer"
                  >
                    <span>Lanjutkan ke Pembayaran</span>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep(1);
                      window.scrollTo({ top: 400, behavior: "smooth" });
                    }}
                    className="w-full py-2 text-xs font-semibold text-gray-500 text-white transition-colors text-center block cursor-pointer"
                  >
                    ← Kembali ke Lengkapi Data
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <section className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-[26px] p-6 sm:p-7 space-y-5 shadow-sm">
            <h2 className="text-2xl font-serif font-bold text-brand-primary">
              Konfirmasi Pendaftaran Full Package
            </h2>
            <p className="font-bold text-gray-900">
              {selectedPaket?.name} — {selectedVariant?.name}
            </p>
            <p className="text-sm text-gray-600">
              {formData.full_name} • {formData.passport_number}
            </p>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt>Estimasi harga varian ({currency})</dt>
                <dd className="font-bold">
                  {quote
                    ? formatMoney(quote.price, quote.currency)
                    : "Tarif belum tersedia"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>DP sesuai tarif backend</dt>
                <dd className="font-bold">
                  {quote?.dp
                    ? formatMoney(quote.dp, quote.currency)
                    : "Tidak tersedia"}
                </dd>
              </div>
            </dl>
            <fieldset
              disabled={isSubmittingPayment || isLoading}
              className="space-y-3"
            >
              <legend className="font-bold text-sm mb-3">
                Rencana pembayaran
              </legend>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="radio"
                  name="full-package-payment"
                  checked={paymentType === "full"}
                  onChange={() => setPaymentType("full")}
                />
                Lunas sesuai invoice
              </label>
              {quote?.dp && (
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="radio"
                    name="full-package-payment"
                    checked={paymentType === "dp"}
                    onChange={() => setPaymentType("dp")}
                  />
                  DP sesuai invoice ({formatMoney(quote.dp, quote.currency)})
                </label>
              )}
            </fieldset>
            <p className="text-xs text-gray-500 leading-relaxed">
              Estimasi dari tarif backend untuk varian dan mata uang yang
              dipilih. Invoice server menjadi acuan final. Setelah pendaftaran
              diterima, pilih metode pembayaran yang tersedia di halaman
              invoice: tunai untuk SAR, transfer/QRIS manual untuk IDR.
            </p>
            {error && (
              <p
                role="alert"
                className="text-sm text-rose-700 bg-rose-50 border border-rose-100 rounded-xl p-4"
              >
                {error}
              </p>
            )}
            <button
              type="button"
              disabled={
                isSubmittingPayment ||
                isLoading ||
                !quote ||
                registrationUncertain
              }
              onClick={handleFinalPaymentSubmit}
              className="w-full btn-gradient-primary text-white rounded-2xl px-6 py-4 font-bold disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmittingPayment ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Memproses…
                </>
              ) : (
                "Daftar & Buka Invoice"
              )}
            </button>
            <button
              type="button"
              disabled={isSubmittingPayment}
              onClick={() => setCurrentStep(2)}
              className="w-full py-3 text-sm font-semibold text-gray-700"
            >
              Kembali ke pilihan paket
            </button>
          </section>
        )}
      </main>

      {/* ── FOOTER RESMI (PERSIS DENGAN BRANDING MISYKAT) ── */}
      <Footer />

      {/* ── MODALS (BLACKLIST & DUPLICATE) ── */}
      <Dialog open={blacklistModalOpen} onOpenChange={setBlacklistModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader className="flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-red-600">
              <ShieldAlert size={36} />
            </div>
            <DialogTitle className="text-xl font-bold text-gray-900">
              Pendaftaran Ditolak
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600 font-medium leading-relaxed px-2">
              {blacklistMsg ||
                "Identitas Anda (NIK/Paspor) terdaftar dalam sistem blacklist kami. Anda tidak dapat melakukan pendaftaran paket."}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex flex-col space-y-3">
            <p className="text-xs text-gray-400 text-center">
              Jika Anda merasa ini keliru, silakan hubungi admin kami untuk
              proses klarifikasi atau pembukaan blokir.
            </p>
            <button
              onClick={() => setBlacklistModalOpen(false)}
              className="w-full py-3.5 bg-red-700 hover:bg-red-800 text-white rounded-xl font-bold text-center transition-colors cursor-pointer text-sm"
            >
              Saya Mengerti
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <DuplicateDataModal
        open={duplicateModalOpen}
        onOpenChange={setDuplicateModalOpen}
        message={duplicateMsg}
        duplicateField={duplicateField}
        jamaahName={formData.full_name}
      />
    </div>
  );
};

export default RegisterPage;
