import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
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
  priceRaw: number;
  priceUnit: string;
  bottomRightTag?: string;
  features: {
    icon: React.ReactNode;
    title: string;
    isCross?: boolean;
  }[];
  includedFacilities: string[];
}

const PACKAGE_OPTIONS: PackageOption[] = [
  {
    id: "full_package",
    categoryTag: "Lengkap Bus + Visa",
    categoryTagClass: "bg-[#FDF4EB] text-[#C26522] border border-[#F5DCB7]",
    isPopular: true,
    name: "Full Paket Exit Qatar",
    subTypeBadge: "Bus + Visa + Tour",
    description: "Solusi transit all-in-one tanpa repot; penjemputan Makkah, imigrasi Salwa, hingga tour Doha.",
    priceFormatted: "Rp 6.900.000",
    priceRaw: 6900000,
    priceUnit: "Biaya / Jamaah",
    features: [
      { icon: <Bus size={15} className="text-brand-primary" />, title: "Bus Executive AC PP" },
      { icon: <FileCheck size={15} className="text-brand-primary" />, title: "Visa Exit Qatar Sah" },
      { icon: <Compass size={15} className="text-brand-primary" />, title: "City Tour & Catering" },
      { icon: <Clock size={15} className="text-brand-primary" />, title: "Fasilitator Imigrasi 24 Jam" },
    ],
    includedFacilities: [
      "Bus Executive AC",
      "Visa Resmi Terbit",
      "City Tour Doha",
      "Asuransi Perjalanan",
    ],
  },
  {
    id: "bus_visa_hotel",
    categoryTag: "Hotel Makkah",
    categoryTagClass: "bg-[#FFF8E7] text-[#B07219] border border-[#F7E5B5]",
    name: "Bus + Visa + Hotel",
    subTypeBadge: "Bus + Visa + Hotel",
    description: "Ekstra prima bagi jamaah yang menghendaki akomodasi hotel di Makkah pasca-exit.",
    priceFormatted: "Rp 9.350.000",
    priceRaw: 9350000,
    priceUnit: "Biaya / Jamaah",
    features: [
      { icon: <Hotel size={15} className="text-brand-primary" />, title: "Hotel 2 Malam Makkah (*4)" },
      { icon: <Bus size={15} className="text-brand-primary" />, title: "Bus Executive AC PP" },
      { icon: <FileCheck size={15} className="text-brand-primary" />, title: "Visa Cepat Terintegrasi" },
      { icon: <Utensils size={15} className="text-brand-primary" />, title: "Konsumsi Penuh Transit" },
    ],
    includedFacilities: [
      "Hotel 4★ Makkah (2 Malam)",
      "Bus Executive AC PP",
      "Visa Exit Qatar Sah",
      "Konsumsi Lengkap",
    ],
  },
  {
    id: "plane_bus_return",
    categoryTag: "Udara & Darat",
    categoryTagClass: "bg-[#EEF6FB] text-[#246B9C] border border-[#D0E5F3]",
    name: "Pesawat + Bus Pulang",
    subTypeBadge: "Pesawat + Bus PP",
    description: "Kombinasi via penerbangan singkat, pulang santai menggunakan armada darat.",
    priceFormatted: "Rp 6.500.000",
    priceRaw: 6500000,
    priceUnit: "Biaya / Jamaah",
    features: [
      { icon: <Plane size={15} className="text-brand-primary" />, title: "Fly Jeddah/Madinah → DOH" },
      { icon: <Bus size={15} className="text-brand-primary" />, title: "Bus Executive Kembali" },
      { icon: <FileCheck size={15} className="text-brand-primary" />, title: "Pengurusan Visa Sah" },
      { icon: <Users size={15} className="text-brand-primary" />, title: "Airport Check-in Assist" },
    ],
    includedFacilities: [
      "Tiket Penerbangan KSA-DOH",
      "Bus Eksekutif Pulang Makkah",
      "Visa Resmi Terbit",
      "Airport Handling",
    ],
  },
  {
    id: "bus_only",
    categoryTag: "Transport Only",
    categoryTagClass: "bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]",
    name: "Bus Tanpa Visa",
    subTypeBadge: "Transport Only",
    description: "Bagi peserta yang telah mengantongi e-Visa Qatar atau visa multiple yang aktif.",
    priceFormatted: "Rp 2.810.000",
    priceRaw: 2810000,
    priceUnit: "Biaya / Kursi",
    bottomRightTag: "Visa Mandiri",
    features: [
      { icon: <Bus size={15} className="text-brand-primary" />, title: "Kursi Bus Executive AC" },
      { icon: <Wifi size={15} className="text-brand-primary" />, title: "Wi-Fi & USB Charger" },
      { icon: <Utensils size={15} className="text-brand-primary" />, title: "Snack Box & Mineral" },
      { icon: <X size={15} className="text-rose-500" />, title: "Tanpa urus visa", isCross: true },
    ],
    includedFacilities: [
      "Seat Bus Executive AC",
      "Snack & Air Mineral",
      "Bagasi Standar 20kg",
      "Free Fast Wi-Fi Onboard",
    ],
  },
  {
    id: "flight_visa",
    categoryTag: "Paket Udara Mandiri",
    categoryTagClass: "bg-[#FFF4E5] text-[#A35D08] border border-[#FCE1B6]",
    name: "Exit Pesawat + Visa",
    subTypeBadge: "Pesawat + Visa",
    description: "Bagi Anda yang berencana melanjutkan rute penerbangan internasional lanjutan atau transit bandara.",
    priceFormatted: "Rp 5.200.000",
    priceRaw: 5200000,
    priceUnit: "Biaya / Jamaah",
    features: [
      { icon: <Plane size={15} className="text-brand-primary" />, title: "Tiket Pesawat KSA → Hamad" },
      { icon: <FileCheck size={15} className="text-brand-primary" />, title: "Visa Exit Sah" },
      { icon: <ShieldCheck size={15} className="text-brand-primary" />, title: "Asistensi Port Imigrasi" },
      { icon: <Users size={15} className="text-brand-primary" />, title: "Konsultasi Muqeem/Jawazat" },
    ],
    includedFacilities: [
      "Tiket Pesawat KSA ke Hamad",
      "Visa Exit Terbit Resmi",
      "Immigration Clearance Guide",
      "24/7 Hotline Konsultasi",
    ],
  },
];

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  const { selectedPaket, setSelectedPaket } = useBookingStore();
  const { preCheck, createData, isLoading } = useJamaahStore();

  const [isFetchingPaket, setIsFetchingPaket] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("full_package");
  const [currency, setCurrency] = useState<Currency | "">("IDR");

  // ── STEPS (1: PILIH PAKET & RINGKASAN, 2: LENGKAPI DATA & PASPOR, 3: PEMBAYARAN) ──
  const [currentStep, setCurrentStep] = useState(1);
  const location = useLocation();

  // Support ?step=3 query parameter
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const stepParam = params.get("step");
    if (stepParam === "2") setCurrentStep(2);
    else if (stepParam === "3") setCurrentStep(3);
  }, [location.search]);

  // ── STEP 3: INVOICE & PEMBAYARAN STATES (Sesuai Referensi Pembayaran_Exit_qatar.png) ──
  const [paymentType, setPaymentType] = useState<"dp" | "full">("dp");
  const [dpOption, setDpOption] = useState<"recommendation" | "custom">("recommendation");
  const [customDpAmount, setCustomDpAmount] = useState<string>("2000000");
  const [paymentMethod, setPaymentMethod] = useState<"bank_transfer" | "cash">("bank_transfer");
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [paymentProofPreview, setPaymentProofPreview] = useState<string | null>(null);
  const [agreedPaymentPolicy, setAgreedPaymentPolicy] = useState(true);
  const [copiedBankIndex, setCopiedBankIndex] = useState<number | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const BANK_ACCOUNTS = [
    {
      id: 1,
      bankName: "Bank Mandiri (IDR)",
      bankCode: "MANDIRI",
      badge: "OTOMATIS CEK",
      accountNumber: "131-00-1892837-1",
      accountHolder: "PT MISYKAT BERKAH NUSANTARA",
    },
    {
      id: 2,
      bankName: "Bank Syariah Indonesia (BSI)",
      bankCode: "BSI",
      badge: "SYARIAH",
      accountNumber: "721-8899-234",
      accountHolder: "PT MISYKAT BERKAH NUSANTARA",
    },
  ];

  const handleCopyAccount = (accountNumber: string, index: number) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(accountNumber.replace(/-/g, ""));
    }
    setCopiedBankIndex(index);
    toast.success(`Nomor rekening ${accountNumber} berhasil disalin!`);
    setTimeout(() => setCopiedBankIndex(null), 2500);
  };

  const handlePaymentProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error("Ukuran file bukti transfer maksimal 2 MB.");
        return;
      }
      setPaymentProofFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPaymentProofPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // ── DATA STEP FORM ──
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [nik, setNik] = useState("");
  const [ktpPhoto, setKtpPhoto] = useState<File | null>(null);

  // Step 2 Form States sesuai referensi pilihan_Lengkapi Data.png
  const [nationality, setNationality] = useState("Indonesia (Paspor RI)");
  const [visaType, setVisaType] = useState("Visa Umrah (Multiple / Single Entry 90 Hari)");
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
    gender: "male",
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
  const [selectedVariant, setSelectedVariant] = useState<any | null>(null);

  // Auto fetch active package if user accessed /register directly
  useEffect(() => {
    if (!selectedPaket) {
      setIsFetchingPaket(true);
      publicApi
        .get("/v1/paket/")
        .then((res) => {
          const raw = res.data;
          const data: any[] = Array.isArray(raw?.data)
            ? raw.data
            : Array.isArray(raw?.results)
            ? raw.results
            : Array.isArray(raw)
            ? raw
            : [];
          if (data.length > 0) {
            const firstOpen = data.find((p: any) => p.is_open && !p.has_visa_only) || data[0];
            setSelectedPaket(firstOpen);
          }
        })
        .catch(() => {})
        .finally(() => {
          setIsFetchingPaket(false);
        });
    }
  }, [selectedPaket, setSelectedPaket]);

  useEffect(() => {
    if (selectedPaket && selectedPaket.variants && selectedPaket.variants.length > 0 && !selectedVariant) {
      setSelectedVariant(selectedPaket.variants[0]);
    }
  }, [selectedPaket, selectedVariant]);

  // Current Active Package Option
  const currentPackageOption = PACKAGE_OPTIONS.find((p) => p.id === selectedPackageId) || PACKAGE_OPTIONS[0];

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const formatDepartureDate = (dateStr?: string) => {
    if (!dateStr) return "Jumat, 16 Oktober 2026";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "Jumat, 16 Oktober 2026";
      const weekday = d.toLocaleDateString("id-ID", { weekday: "long" });
      const day = d.getDate();
      const month = d.toLocaleDateString("id-ID", { month: "long" });
      const year = d.getFullYear();
      return `${weekday}, ${day} ${month} ${year}`;
    } catch {
      return "Jumat, 16 Oktober 2026";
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
    const targetDate = new Date("2026-07-03");
    let age = targetDate.getFullYear() - birthDate.getFullYear();
    const monthDiff = targetDate.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && targetDate.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // ── STEP 1 VALIDATION (DATA DIRI & PASPOR JAMAAH) ──────────────────────────
  const validateStep1 = () => {
    if (!formData.full_name.trim()) return "Nama lengkap sesuai lembar identitas paspor wajib diisi.";
    if (!formData.passport_number.trim()) return "Nomor paspor fisik wajib diisi.";
    if (!formData.date_of_birth) return "Tanggal lahir wajib diisi.";
    if (!formData.gender) return "Jenis kelamin wajib dipilih.";
    if (!formData.phone.trim()) return "Nomor WhatsApp aktif untuk koordinasi wajib diisi.";
    if (!pickupLocation.trim()) return "Lokasi titik kumpul / nama hotel di Makkah wajib diisi.";
    if (!passportPhoto) return "Unggah berkas foto paspor & lembar visa wajib dilampirkan.";
    if (!agreedIdentity) return "Anda wajib mencentang pernyataan kebenaran data identitas paspor.";
    if (!agreedServiceTerms) return "Anda wajib menyetujui Syarat & Ketentuan Layanan Transit Perbatasan.";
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
    if (!nik) {
      const ts = Date.now().toString();
      const rand = Math.floor(100 + Math.random() * 900).toString();
      setNik((ts + rand).slice(0, 16));
    }
    setCurrentStep(2);
    window.scrollTo({ top: 400, behavior: "smooth" });
  };

  // Derived pricing calculations
  const basePrice = selectedPaket?.price ? Number(selectedPaket.price) : 6900000;
  const currentPaidAmount =
    paymentType === "dp"
      ? dpOption === "recommendation"
        ? 1500000
        : Math.max(1000000, Number(customDpAmount) || 1000000)
      : basePrice;
  const remainingAmount = Math.max(0, basePrice - currentPaidAmount);
  const sarRate = 4220;
  const sarEquivalent = Math.round(currentPaidAmount / sarRate);

  // ── STEP 2 (PILIH PAKET) TO STEP 3 (PEMBAYARAN) ─────────────────────────────
  const handleProceedToStep3 = () => {
    setError(null);
    if (!selectedPackageId) {
      setError("Silakan pilih salah satu opsi paket transit exit Qatar.");
      window.scrollTo({ top: 420, behavior: "smooth" });
      return;
    }
    setCurrentStep(3);
    window.scrollTo({ top: 400, behavior: "smooth" });
  };

  // ── SUBMIT STEP 3 (FINAL PAYMENT & REGISTRATION) ─────────────────────────────
  const handleFinalPaymentSubmit = async () => {
    if (!agreedPaymentPolicy) {
      toast.warning("Silakan centang pernyataan dan kebijakan layanan sebelum menyelesaikan pembayaran.");
      return;
    }

    if (paymentMethod === "bank_transfer" && !paymentProofFile) {
      toast.info("Anda belum melampirkan bukti transfer. Anda tetap dapat melanjutkan dan mengunggahnya nanti di detail invoice.");
    }

    setIsSubmittingPayment(true);
    setError(null);

    const activeCurrency = currency || "IDR";
    const existing = useBookingStore.getState().currentInvoice;
    if (existing) {
      navigate(`/package-payment/${encodeURIComponent(existing.invoice_number)}`);
      setIsSubmittingPayment(false);
      return;
    }

    let res;
    try {
      res = await createData({
        package_id: selectedPaket?.id || 1,
        currency: activeCurrency,
        ktp_number: nik || "1234567890123456",
        ktp_photo: ktpPhoto || passportPhoto!,
        passport_photo: passportPhoto!,
        payment_type: paymentType === "dp" ? "dp" : "full",
        service_type: "full_package",
        variant_id: selectedVariant?.id || undefined,
        full_name: formData.full_name.trim().toUpperCase(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || "jamaah@misykat.com",
        domicile: pickupLocation.trim() || formData.domicile || "Makkah Mukarramah",
        profession_saudi: visaType || formData.profession_saudi || "Umrah",
        gender: formData.gender || "male",
        passport_number: formData.passport_number.trim().toUpperCase(),
        place_of_birth: formData.place_of_birth.trim() || "Indonesia",
        date_of_birth: formData.date_of_birth,
        social_media_link: formData.social_media_link.trim(),
        emergency_contact_indonesia: formData.emergency_contact_indonesia.trim() || formData.phone.trim(),
      });
    } catch (err: any) {
      const parsed = parseRegistrationError(err);
      if (parsed.isBlacklist) {
        setBlacklistMsg(parsed.message);
        setBlacklistModalOpen(true);
      } else if (parsed.isDuplicate) {
        setDuplicateMsg(parsed.message);
        setDuplicateField(parsed.duplicateField || "");
        setDuplicateModalOpen(true);
        setError(parsed.message);
      } else {
        setError(parsed.message);
      }
      setIsSubmittingPayment(false);
      return;
    }

    if (!res || !active.current) {
      setIsSubmittingPayment(false);
      return;
    }

    const invoiceData = res?.data?.invoice;
    if (!invoiceData) {
      setError("Pendaftaran tersimpan, tetapi invoice belum tersedia. Hubungi operator sebelum mendaftar ulang.");
      setIsSubmittingPayment(false);
      return;
    }

    // Auto upload payment proof if selected
    if (paymentProofFile && invoiceData?.invoice_number) {
      try {
        const paymentStore = (await import("../../stores/paymentStore")).default;
        await paymentStore.getState().uploadGenericProof({
          invoice_number: invoiceData.invoice_number,
          payment_type: paymentType,
          payment_method: paymentMethod,
          photo: paymentProofFile,
          amount: currentPaidAmount,
          nama: formData.full_name.trim(),
          bank_name: paymentMethod === "bank_transfer" ? "Bank Mandiri / BSI" : "Cash Basecamp",
        });
      } catch (proofErr) {
        console.warn("Gagal auto-upload bukti pembayaran:", proofErr);
      }
    }

    toast.success("Pendaftaran & invoice pembayaran berhasil diproses!");
    navigate("/package-payment/" + encodeURIComponent(invoiceData.invoice_number));
    setIsSubmittingPayment(false);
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
                Pilih paket perjalanan yang sesuai dengan kebutuhan legalitas izin tinggal dan kenyamanan transit Anda.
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
                      document.getElementById("pilihan-paket-section")?.scrollIntoView({ behavior: "smooth" });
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
                      {formatDepartureDate(selectedPaket?.departure_date)} • 14:00 WAS
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-white/90">
                    <MapPin size={15} className="text-brand-gold shrink-0" />
                    <span className="font-medium">Titik Kumpul: Aziziyah, Mekkah Mukarramah</span>
                  </div>
                </div>

                {/* Footer Card: Tarif */}
                <div className="border-t border-white/10 mt-5 pt-4 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest">TARIF RESMI</p>
                    <p className="text-xs text-white/80 font-medium mt-0.5">All-in transparan</p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl sm:text-[28px] font-bold text-brand-gold font-serif">
                      {currentPackageOption.priceFormatted}
                    </span>
                    <span className="text-xs text-white/70 font-normal ml-1.5">/ jamaah</span>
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
                <p className={`text-[11px] font-bold leading-tight mt-0.5 ${currentStep === 1 ? "text-[#B85D00]" : "text-emerald-700"}`}>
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
                <p className={`text-xs sm:text-sm font-bold leading-tight ${currentStep >= 2 ? "text-gray-900" : "text-gray-600"}`}>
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
                  {currentStep === 2 ? "Sedang Diproses" : currentStep > 2 ? "Selesai" : "Selanjutnya"}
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
                <p className={`text-xs sm:text-sm font-bold leading-tight ${currentStep >= 3 ? "text-gray-900" : "text-gray-500"}`}>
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
                  currentStep === 1 ? "w-0" : currentStep === 2 ? "w-1/2" : "w-full"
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
              <p className={`text-[11px] font-bold leading-tight mt-1.5 ${currentStep === 1 ? "text-gray-900" : "text-gray-600"}`}>
                1. Data Diri
              </p>
              <p className={`text-[10px] font-bold leading-tight mt-0.5 ${currentStep === 1 ? "text-[#B85D00]" : "text-emerald-700"}`}>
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
              <p className={`text-[11px] font-bold leading-tight mt-1.5 ${currentStep === 2 ? "text-gray-900" : "text-gray-500"}`}>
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
                {currentStep === 2 ? "Diproses" : currentStep > 2 ? "Selesai" : "Selanjutnya"}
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
              <p className={`text-[11px] font-bold leading-tight mt-1.5 ${currentStep === 3 ? "text-gray-900" : "text-gray-500"}`}>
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
      <main id="pilihan-paket-section" className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 mt-10 mb-20 flex-1">
        {currentStep === 1 ? (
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
                      Pastikan ejaan nama dan detail sesuai paspor fisik yang berlaku.
                    </p>
                  </div>
                </div>

                {/* Form Fields Card 1 */}
                <div className="space-y-4 pt-1">
                  {/* Nama Lengkap */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Nama Lengkap (Sesuai Paspor) *
                      </label>
                      <span className="text-[11px] text-gray-400 font-normal">
                        Huruf kapital sesuai lembar identitas
                      </span>
                    </div>
                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Contoh: MUHAMMAD FARHAN RIYADI"
                        className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400 uppercase"
                        value={formData.full_name}
                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* 2 Kolom: Nomor Paspor & Kewarganegaraan */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Nomor Paspor */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Nomor Paspor *
                      </label>
                      <div className="relative">
                        <FileText size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          placeholder="CONTOH: A12345678"
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400 uppercase"
                          value={formData.passport_number}
                          onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Kewarganegaraan */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Kewarganegaraan *
                      </label>
                      <div className="relative">
                        <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        <select
                          value={nationality}
                          onChange={(e) => setNationality(e.target.value)}
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-10 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 appearance-none cursor-pointer"
                        >
                          <option value="Indonesia (Paspor RI)">Indonesia (Paspor RI)</option>
                          <option value="Malaysia (Paspor Malaysia)">Malaysia (Paspor Malaysia)</option>
                          <option value="Singapura (Paspor Singapura)">Singapura (Paspor Singapura)</option>
                          <option value="Lainnya">Lainnya / WNA</option>
                        </select>
                        <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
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
                        <CalendarDays size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                        <input
                          type="date"
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900"
                          value={formData.date_of_birth}
                          onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                        />
                      </div>
                      {formData.date_of_birth && calculateAge(formData.date_of_birth) > 50 && (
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
                          onClick={() => setFormData({ ...formData, gender: "male" })}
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
                          onClick={() => setFormData({ ...formData, gender: "female" })}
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
                      onChange={(val) => setFormData({ ...formData, phone: val })}
                      placeholder="812-3456-7890"
                      variant="form"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      Pastikan nomor aktif selama di Saudi Arabia agar tim fasilitator dapat menghubungi via WhatsApp call/chat.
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
                      Digunakan oleh petugas perbatasan Salwa untuk verifikasi kepatuhan overstay.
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
                      <FileText size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      <select
                        value={visaType}
                        onChange={(e) => setVisaType(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-10 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 appearance-none cursor-pointer"
                      >
                        <option value="Visa Umrah (Multiple / Single Entry 90 Hari)">Visa Umrah (Multiple / Single Entry 90 Hari)</option>
                        <option value="Visa Turis (Tourist eVisa 90 Hari / 1 Tahun)">Visa Turis (Tourist eVisa 90 Hari / 1 Tahun)</option>
                        <option value="Visa Kunjungan Pribadi (Personal Visit Visa)">Visa Kunjungan Pribadi (Personal Visit Visa)</option>
                        <option value="Visa Ziarah Keluarga (Family Visit Visa)">Visa Ziarah Keluarga (Family Visit Visa)</option>
                        <option value="Visa Kerja / Iqama Resmi">Visa Kerja / Iqama Resmi</option>
                      </select>
                      <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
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
                        <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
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
                        <Clock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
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
                      onClick={() => document.getElementById("passport_photo_step2")?.click()}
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
                            {(passportPhoto.size / 1024 / 1024).toFixed(2)} MB • Berkas Terpilih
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
                            <span className="text-brand-primary font-bold underline">Pilih File</span>
                          </p>
                          <p className="text-[11px] text-gray-400 mt-1 max-w-md">
                            Dukungan format: JPG, PNG, atau PDF (Ukuran maksimal 5MB). Pastikan halaman identitas terbaca terang.
                          </p>
                        </div>
                      )}

                      <input
                        id="passport_photo_step2"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg,application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file && validateImage(file)) setPassportPhoto(file);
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
                      Koordinasi penjemputan bagasi dan kesiapan kursi rombongan.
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
                      <Building2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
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
                      placeholder="Contoh: Membawa lansia dengan kursi roda lipat, kebutuhan menu bebas garam, atau konfirmasi koper ekstra..."
                      className="w-full bg-white border border-gray-200 rounded-xl p-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400 resize-none"
                      value={specialNotes}
                      onChange={(e) => setSpecialNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* CARD 4: PERNYATAAN & KEBIJAKAN LAYANAN */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-4">
                <div className="flex items-center gap-2.5 text-brand-primary">
                  <ShieldCheck size={20} className="text-brand-primary shrink-0" />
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
                      Saya menyatakan bahwa seluruh data identitas, status visa, dan nomor kontak yang saya isi adalah benar, valid, serta sesuai dengan dokumen paspor Republik Indonesia asli yang masih berlaku minimal 6 bulan.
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
                    isLoading || (formData.date_of_birth ? calculateAge(formData.date_of_birth) > 50 : false)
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
                      <h3 className="text-lg font-bold text-gray-900 font-serif">Panduan & Syarat Berkas</h3>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#FFF4E5] text-[#A35D08] border border-[#FCE1B6]">
                    WAJIB VALID
                  </span>
                </div>

                {/* Checklist Syarat Berkas */}
                <div className="space-y-3 text-xs text-gray-600">
                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-gray-900">Kesesuaian Identitas Paspor</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Pastikan ejaan nama lengkap dan nomor paspor persis dengan buku paspor fisik Anda.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-gray-900">Masa Berlaku Paspor Minimal 6 Bulan</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Sesuai regulasi transit internasional Jawazat, masa berlaku paspor tidak boleh kurang dari 6 bulan.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-gray-900">Batas Usia Maksimal 50 Tahun</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Layanan bus transit perbatasan darat dibatasi maksimal usia 50 tahun untuk kelancaran clearance fisik.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 bg-[#FAF8F5] p-3 rounded-xl border border-gray-100">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-gray-900">Nomor WhatsApp Aktif</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        Digunakan tim muthowif lapangan untuk koordinasi titik kumpul hotel di Makkah.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* CARD TRUST BADGES */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-[0_4px_16px_rgba(0,0,0,0.02)] space-y-2.5 text-xs text-gray-700">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={18} className="text-brand-primary shrink-0" />
                  <span className="font-medium">Garansi Pendampingan Petugas Imigrasi Salwa 24/7</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Lock size={16} className="text-brand-primary shrink-0" />
                  <span className="font-medium">Enkripsi Data Pribadi & Berkas Paspor Terlindungi</span>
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
                    <p className="text-[11px] text-gray-500 mt-0.5">Konsultasi langsung via WhatsApp</p>
                  </div>
                </div>

                <a
                  href="https://wa.me/628111999999?text=Halo%20Admin%20Misykat,%20saya%20butuh%20bantuan%20pengisian%20formulir%20Exit%20Qatar"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 transition-transform active:scale-95 shadow-md shadow-emerald-600/20"
                >
                  <MessageCircle size={18} />
                </a>
              </div>

              {/* CARD PENTING DIPERHATIKAN */}
              <div className="bg-[#FFFBEB] rounded-2xl p-4 border border-[#FEF3C7] flex items-start gap-3">
                <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                    PENTING DIPERHATIKAN
                  </h4>
                  <p className="text-xs text-amber-800 leading-relaxed font-light">
                    Bagi pemegang <strong>Visa Umrah Multiple 90 Hari</strong>, pastikan tanggal keberangkatan bus belum melewati batas akhir izin tinggal stempel imigrasi kedatangan Anda.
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
                {PACKAGE_OPTIONS.slice(0, 4).map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id;
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => setSelectedPackageId(pkg.id)}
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
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${pkg.categoryTagClass}`}>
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
                              isSelected ? "border-brand-primary bg-white" : "border-gray-300 bg-white"
                            }`}
                          >
                            {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-brand-primary" />}
                          </div>
                        </div>

                        {/* Nama Paket & Deskripsi */}
                        <h3 className="text-base font-bold text-gray-900 leading-snug">{pkg.name}</h3>
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">
                          {pkg.description}
                        </p>

                        {/* Fitur Fasilitas (Grid Box Abu Lembut) */}
                        <div className="bg-[#FAF8F5] rounded-xl p-3 mt-4 space-y-2 border border-gray-100">
                          {pkg.features.map((feat, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-xs">
                              <span className="shrink-0">{feat.icon}</span>
                              <span
                                className={`font-medium truncate ${
                                  feat.isCross ? "text-gray-400 line-through" : "text-gray-700"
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
                          <p className="text-[10px] font-medium text-gray-400">{pkg.priceUnit}</p>
                          <p className="text-lg font-bold text-brand-primary leading-tight">{pkg.priceFormatted}</p>
                        </div>
                        <div className="text-right">
                          {pkg.bottomRightTag ? (
                            <span className="text-[10px] font-bold text-rose-600 block">{pkg.bottomRightTag}</span>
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

              {/* Kartu Paket 5 (Lebar Penuh): Exit Pesawat + Visa */}
              {(() => {
                const pkg = PACKAGE_OPTIONS[4];
                const isSelected = selectedPackageId === pkg.id;
                return (
                  <div
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`relative rounded-[22px] p-5 cursor-pointer transition-all duration-200 border-2 flex flex-col justify-between ${
                      isSelected
                        ? "bg-white border-brand-primary shadow-lg shadow-brand-primary/10 ring-2 ring-brand-primary/15"
                        : "bg-white border-gray-200/80 hover:border-gray-300 hover:shadow-sm"
                    }`}
                  >
                    <div>
                      {/* Top Tag & Radio Indicator */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${pkg.categoryTagClass}`}>
                          {pkg.categoryTag}
                        </span>

                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                            isSelected ? "border-brand-primary bg-white" : "border-gray-300 bg-white"
                          }`}
                        >
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-brand-primary" />}
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-gray-900 leading-snug">{pkg.name}</h3>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">{pkg.description}</p>

                      {/* Fitur Horizontal 4 Kolom */}
                      <div className="bg-[#FAF8F5] rounded-xl p-3 mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 border border-gray-100">
                        {pkg.features.map((feat, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-xs">
                            <span className="shrink-0">{feat.icon}</span>
                            <span className="font-medium text-gray-700 truncate">{feat.title}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Footer Kartu */}
                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-end justify-between">
                      <div>
                        <p className="text-[10px] font-medium text-gray-400">{pkg.priceUnit}</p>
                        <p className="text-lg font-bold text-brand-primary leading-tight">{pkg.priceFormatted}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 hover:text-gray-800 flex items-center gap-0.5">
                          Rincian <ChevronDown size={14} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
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
                      <h3 className="text-lg font-bold text-gray-900 font-serif">Ringkasan Pemesanan</h3>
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
                      <p className="font-bold text-gray-900 truncate leading-tight">{formData.full_name}</p>
                      <p className="text-[11px] text-gray-400 font-mono mt-0.5">
                        Paspor: {formData.passport_number || "Terlampir"} • {formData.phone || "-"}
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
                    <p className="text-[11px] text-gray-500 mt-0.5">Subuh, Mekkah (14.00 WAS)</p>
                  </div>

                  <div className="pt-2 border-t border-gray-200/60">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
                      PAKET TERPILIH
                    </p>
                    <p className="font-bold text-gray-900 text-sm">{currentPackageOption.name}</p>
                  </div>
                </div>

                {/* Fasilitas Termasuk */}
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">FASILITAS TERMASUK</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {currentPackageOption.includedFacilities.map((fac, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 text-gray-700 bg-gray-50/70 p-2 rounded-lg border border-gray-100">
                        <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                        <span className="truncate font-medium">{fac}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rincian Harga & Total */}
                <div className="border-t border-gray-100 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Harga Paket (1 Orang)</span>
                    <span className="font-bold text-gray-900">{currentPackageOption.priceFormatted}</span>
                  </div>
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Biaya Admin & Tax</span>
                    <span className="font-medium text-gray-500">Rp 0 (Termasuk)</span>
                  </div>
                  <div className="flex justify-between items-center text-gray-600">
                    <span>Layanan Konsultasi</span>
                    <span className="font-bold text-emerald-600">Gratis</span>
                  </div>

                  <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between items-end">
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Estimasi</p>
                      <p className="text-[10px] text-gray-400">All-in transparan</p>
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
                  <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    Data & identitas paspor Anda dilindungi enkripsi standar operasional resmi Misykat Group.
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
          /* ── STEP 3: INVOICE & PEMBAYARAN (SESUAI REFERENSI PEMBAYARAN_EXIT_QATAR.PNG) ── */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-300">
            {/* ── KOLOM KIRI (7 SPAN): 5 KARTU DETAIL PEMBAYARAN ── */}
            <div className="lg:col-span-7 space-y-6">
              {/* CARD 1: PILIH TIPE PEMBAYARAN */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                <div className="flex items-start gap-3.5 pb-2">
                  <div className="w-7 h-7 rounded-full bg-brand-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm mt-0.5">
                    1
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                      Pilih Tipe Pembayaran
                    </h3>
                    <p className="text-xs text-gray-500 font-light mt-0.5">
                      Pilih fleksibilitas pembayaran DP atau langsung lunas penuh sesuai kenyamanan Anda.
                    </p>
                  </div>
                </div>

                {/* 2 Opsi Utama: Bayar DP & Bayar Lunas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Opsi Bayar DP */}
                  <div
                    onClick={() => setPaymentType("dp")}
                    className={`rounded-2xl p-4 sm:p-5 border-2 cursor-pointer transition-all ${
                      paymentType === "dp"
                        ? "border-brand-primary bg-[#FFFDF9] ring-2 ring-brand-primary/10 shadow-sm"
                        : "border-gray-200/90 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            paymentType === "dp" ? "border-brand-primary" : "border-gray-300"
                          }`}
                        >
                          {paymentType === "dp" && <div className="w-2 h-2 rounded-full bg-brand-primary" />}
                        </div>
                        <span className="font-bold text-sm text-gray-900">Bayar DP</span>
                      </div>
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wide">
                        POPULER
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed font-light pl-6">
                      Kunci kuota kursi bus dan proses berkas Anda terlebih dahulu.
                    </p>
                  </div>

                  {/* Opsi Bayar Lunas */}
                  <div
                    onClick={() => setPaymentType("full")}
                    className={`rounded-2xl p-4 sm:p-5 border-2 cursor-pointer transition-all ${
                      paymentType === "full"
                        ? "border-brand-primary bg-[#FFFDF9] ring-2 ring-brand-primary/10 shadow-sm"
                        : "border-gray-200/90 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-2">
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          paymentType === "full" ? "border-brand-primary" : "border-gray-300"
                        }`}
                      >
                        {paymentType === "full" && <div className="w-2 h-2 rounded-full bg-brand-primary" />}
                      </div>
                      <span className="font-bold text-sm text-gray-900">Bayar Lunas</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed font-light pl-6">
                      Pelunasan langsung penuh Rp {basePrice.toLocaleString("id-ID")} tanpa tagihan sisa.
                    </p>
                  </div>
                </div>

                {/* Sub-Box jika Bayar DP */}
                {paymentType === "dp" && (
                  <div className="bg-[#FAF7F2] border border-amber-200/70 rounded-2xl p-4 sm:p-5 space-y-4 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between pb-1 border-b border-amber-200/50">
                      <div className="flex items-center gap-2 text-brand-primary font-bold text-xs uppercase tracking-wider">
                        <Banknote size={16} />
                        <span>Nominal Pembayaran Uang Muka (DP)</span>
                      </div>
                      <span className="text-[10px] font-semibold text-gray-600 bg-white/80 px-2.5 py-0.5 rounded-full border border-gray-200/60">
                        Fleksibel & Resmi
                      </span>
                    </div>

                    <div className="space-y-3">
                      {/* DP Standar Rekomendasi */}
                      <div
                        onClick={() => setDpOption("recommendation")}
                        className={`bg-white rounded-xl p-3.5 border-2 transition-all cursor-pointer flex items-center justify-between flex-wrap gap-2 ${
                          dpOption === "recommendation"
                            ? "border-brand-primary ring-1 ring-brand-primary/15 shadow-sm"
                            : "border-gray-200/80 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center mt-0.5 ${
                              dpOption === "recommendation" ? "border-brand-primary" : "border-gray-300"
                            }`}
                          >
                            {dpOption === "recommendation" && (
                              <div className="w-2 h-2 rounded-full bg-brand-primary" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-xs sm:text-sm text-gray-900 leading-tight">
                              DP Standar Rekomendasi
                            </p>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              Besaran umum untuk konfirmasi pemesanan kursi
                            </p>
                          </div>
                        </div>
                        <span className="font-serif font-bold text-brand-primary text-sm sm:text-base">
                          Rp 1.500.000
                        </span>
                      </div>

                      {/* Nominal DP Lainnya */}
                      <div
                        onClick={() => setDpOption("custom")}
                        className={`bg-white rounded-xl p-3.5 border-2 transition-all cursor-pointer space-y-3 ${
                          dpOption === "custom"
                            ? "border-brand-primary ring-1 ring-brand-primary/15 shadow-sm"
                            : "border-gray-200/80 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                dpOption === "custom" ? "border-brand-primary" : "border-gray-300"
                              }`}
                            >
                              {dpOption === "custom" && <div className="w-2 h-2 rounded-full bg-brand-primary" />}
                            </div>
                            <span className="font-bold text-xs sm:text-sm text-gray-900">
                              Nominal DP Lainnya
                            </span>
                          </div>
                          <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full border border-gray-200">
                            Min. Rp 1.000.000
                          </span>
                        </div>

                        {dpOption === "custom" && (
                          <div className="relative pl-6 pt-1">
                            <div className="relative flex items-center">
                              <span className="absolute left-3.5 text-xs font-bold text-gray-400">
                                Rp
                              </span>
                              <input
                                type="number"
                                min="1000000"
                                step="100000"
                                value={customDpAmount}
                                onChange={(e) => setCustomDpAmount(e.target.value)}
                                placeholder="Contoh: 2000000"
                                className="w-full h-11 pl-11 pr-4 rounded-xl border border-gray-200 bg-gray-50/50 text-xs sm:text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
                              />
                            </div>
                            <p className="text-[10px] text-gray-400 mt-1 pl-1">
                              Masukkan kelipatan nominal pembayaran uang muka yang ingin Anda setor sekarang.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Rincian DP Footer */}
                    <div className="space-y-1.5 pt-2 border-t border-amber-200/50 text-xs">
                      <div className="flex justify-between items-center text-gray-700">
                        <span>Nominal DP Dibayar Sekarang:</span>
                        <span className="font-bold text-brand-primary">
                          Rp {currentPaidAmount.toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-gray-700">
                        <span>Sisa Pelunasan Nanti (H-3 Keberangkatan):</span>
                        <span className="font-bold text-gray-900">
                          Rp {remainingAmount.toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>

                    <div className="bg-white/80 rounded-xl p-2.5 border border-amber-200/60 flex items-start gap-2 text-[11px] text-gray-600 leading-relaxed">
                      <ShieldCheck size={15} className="text-brand-primary shrink-0 mt-0.5" />
                      <span>Sisa tagihan dapat dilunasi saat penyerahan paspor fisik di basecamp sebelum tahapan wukuf/exit.</span>
                    </div>
                  </div>
                )}
              </div>

              {/* CARD 2: METODE PEMBAYARAN */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                <div className="flex items-start gap-3.5 pb-2">
                  <div className="w-7 h-7 rounded-full bg-brand-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm mt-0.5">
                    2
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                      Metode Pembayaran
                    </h3>
                    <p className="text-xs text-gray-500 font-light mt-0.5">
                      Pilih kanal pembayaran resmi yang paling nyaman bagi Anda.
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {/* Transfer Bank Manual */}
                  <div
                    onClick={() => setPaymentMethod("bank_transfer")}
                    className={`rounded-2xl p-4 sm:p-5 border-2 cursor-pointer transition-all flex items-start gap-3.5 ${
                      paymentMethod === "bank_transfer"
                        ? "border-brand-primary bg-[#FFFDF9] ring-2 ring-brand-primary/10 shadow-sm"
                        : "border-gray-200/90 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center mt-1 shrink-0 ${
                        paymentMethod === "bank_transfer" ? "border-brand-primary" : "border-gray-300"
                      }`}
                    >
                      {paymentMethod === "bank_transfer" && (
                        <div className="w-2 h-2 rounded-full bg-brand-primary" />
                      )}
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                      <Building2 size={18} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-gray-900">Transfer Bank Manual</span>
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          KONFIRMASI CEPAT
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed font-light mt-1">
                        Transfer ke rekening resmi PT Misykat Berkah Nusantara & unggah bukti transfer. Verifikasi tim keuangan maks. 1x24 jam.
                      </p>
                    </div>
                  </div>

                  {/* Bayar di Tempat (Cash di Basecamp) */}
                  <div
                    onClick={() => setPaymentMethod("cash")}
                    className={`rounded-2xl p-4 sm:p-5 border-2 cursor-pointer transition-all flex items-start gap-3.5 ${
                      paymentMethod === "cash"
                        ? "border-brand-primary bg-[#FFFDF9] ring-2 ring-brand-primary/10 shadow-sm"
                        : "border-gray-200/90 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center mt-1 shrink-0 ${
                        paymentMethod === "cash" ? "border-brand-primary" : "border-gray-300"
                      }`}
                    >
                      {paymentMethod === "cash" && <div className="w-2 h-2 rounded-full bg-brand-primary" />}
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
                      <Banknote size={18} />
                    </div>
                    <div className="flex-1">
                      <span className="font-bold text-sm text-gray-900">
                        Bayar di Tempat (Cash di Basecamp)
                      </span>
                      <p className="text-xs text-gray-500 leading-relaxed font-light mt-1">
                        Pembayaran tunai langsung (SAR / IDR) kepada staf bendahara resmi di Basecamp Aziziyah Misykat Makkah.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#FFFBEB] rounded-xl p-3 border border-[#FEF3C7] flex items-start gap-2.5 text-[11px] text-amber-900 leading-relaxed">
                  <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Pastikan melakukan transfer sesuai dengan nominal persis untuk mempermudah identifikasi dan percepatan penerbitan e-ticket exit permit.
                  </span>
                </div>
              </div>

              {/* CARD 3: REKENING RESMI MISYKAT GROUP (Ditampilkan jika transfer bank) */}
              {paymentMethod === "bank_transfer" && (
                <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5 animate-in fade-in duration-300">
                  <div className="flex items-start justify-between flex-wrap gap-2 pb-2">
                    <div className="flex items-start gap-3.5">
                      <div className="w-7 h-7 rounded-full bg-brand-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm mt-0.5">
                        3
                      </div>
                      <div>
                        <h3 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                          Rekening Resmi Misykat Group
                        </h3>
                        <p className="text-xs text-gray-500 font-light mt-0.5">
                          Transfer hanya ke rekening resmi terverifikasi berikut:
                        </p>
                      </div>
                    </div>
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold px-3 py-1 rounded-full flex items-center gap-1.5 self-center">
                      <Check size={12} strokeWidth={3} />
                      <span>Bebas Biaya Admin Antar Mitra</span>
                    </span>
                  </div>

                  {/* Bank Account Cards */}
                  <div className="space-y-3.5">
                    {BANK_ACCOUNTS.map((bank, idx) => {
                      const isCopied = copiedBankIndex === idx;
                      return (
                        <div
                          key={bank.id}
                          className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/90 shadow-sm flex items-center justify-between flex-wrap gap-4 hover:border-gray-300 transition-all"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                                {bank.bankName}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  bank.bankCode === "MANDIRI"
                                    ? "bg-blue-50 text-blue-700"
                                    : "bg-emerald-50 text-emerald-700"
                                }`}
                              >
                                {bank.badge}
                              </span>
                            </div>
                            <div className="font-mono text-xl sm:text-2xl font-bold text-gray-900 tracking-wider">
                              {bank.accountNumber}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>a.n. {bank.accountHolder}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopyAccount(bank.accountNumber, idx)}
                            className="bg-white hover:bg-gray-50 active:scale-95 text-gray-700 border border-gray-200 px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check size={14} className="text-emerald-600" />
                                <span className="text-emerald-700">Tersalin!</span>
                              </>
                            ) : (
                              <>
                                <Copy size={14} className="text-gray-500" />
                                <span>Salin No. Rek</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Security Notice */}
                  <div className="bg-[#FFFDF5] border border-amber-200/70 p-3.5 rounded-xl flex items-start gap-2.5 text-[11px] text-gray-700 leading-relaxed">
                    <ShieldAlert size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      Demi keamanan transaksi Anda, pastikan nama penerima di layar konfirmasi ATM/e-Banking tertera tepat:{" "}
                      <strong className="text-gray-900">PT MISYKAT BERKAH NUSANTARA</strong>.
                    </div>
                  </div>
                </div>
              )}

              {/* CARD 4: UNGGAH BUKTI TRANSFER (Ditampilkan jika transfer bank) */}
              {paymentMethod === "bank_transfer" && (
                <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5 animate-in fade-in duration-300">
                  <div className="flex items-start justify-between flex-wrap gap-2 pb-2">
                    <div className="flex items-start gap-3.5">
                      <div className="w-7 h-7 rounded-full bg-brand-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm mt-0.5">
                        4
                      </div>
                      <div>
                        <h3 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                          Unggah Bukti Transfer <span className="text-red-500">*</span>
                        </h3>
                        <p className="text-xs text-gray-500 font-light mt-0.5">
                          Upload tangkapan layar m-Banking atau foto struk ATM transfer yang jelas.
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full border border-gray-200 self-center">
                      Maks. 2 MB
                    </span>
                  </div>

                  {/* Dropzone Area */}
                  <label className="block border-2 border-dashed border-gray-300 hover:border-brand-primary rounded-2xl p-6 sm:p-8 bg-[#FAF8F5]/60 hover:bg-[#FAF8F5] transition-all text-center cursor-pointer relative">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePaymentProofUpload}
                      className="hidden"
                    />
                    {paymentProofPreview ? (
                      <div className="flex flex-col items-center gap-3">
                        <img
                          src={paymentProofPreview}
                          alt="Bukti Transfer Preview"
                          className="h-36 w-auto max-w-full rounded-xl object-contain border border-gray-200 shadow-sm"
                        />
                        <div className="text-center">
                          <p className="text-xs font-bold text-gray-800">
                            {paymentProofFile?.name || "Bukti Transfer Terpilih"}
                          </p>
                          <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                            Siap diunggah • Klik untuk mengganti foto
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <div className="w-12 h-12 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center mb-3">
                          <Upload size={22} />
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-gray-800">
                          Klik untuk memilih file atau seret ke sini
                        </p>
                        <p className="text-[11px] text-gray-400 mt-1">
                          Format didukung: JPG, PNG, atau WEBP
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              )}

              {/* CARD 5: PERNYATAAN & KEBIJAKAN LAYANAN */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-4">
                <div className="flex items-start gap-3.5 pb-2">
                  <div className="w-7 h-7 rounded-full bg-brand-primary text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm mt-0.5">
                    5
                  </div>
                  <h3 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                    Pernyataan & Kebijakan Layanan
                  </h3>
                </div>

                <label className="flex items-start gap-3 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={agreedPaymentPolicy}
                    onChange={(e) => setAgreedPaymentPolicy(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded text-brand-primary focus:ring-brand-primary border-gray-300 accent-brand-primary cursor-pointer shrink-0"
                  />
                  <span className="text-xs text-gray-600 leading-relaxed font-light">
                    Saya menyatakan telah mentransfer atau memilih opsi nominal yang sesuai dan seluruh data jamaah yang saya isi pada langkah sebelumnya adalah benar dan valid sesuai dokumen paspor fisik.
                  </span>
                </label>
              </div>

              {/* Error Message if any */}
              {error && (
                <div className="bg-rose-50 text-rose-600 text-xs font-bold p-4 rounded-2xl flex items-center gap-2.5 border border-rose-100">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* ── KOLOM KANAN (5 SPAN): STICKY SIDEBAR RINGKASAN TAGIHAN & BANTUAN ── */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
              {/* Card 1: Ringkasan Tagihan */}
              <div className="bg-white rounded-[26px] border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-brand-gradient-top via-brand-gold to-brand-gradient-down" />

                <div className="p-6 sm:p-7 space-y-5">
                  {/* Header Ringkasan Tagihan */}
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                    <h3 className="text-lg font-serif font-bold text-gray-900 tracking-tight">
                      Ringkasan Tagihan
                    </h3>
                    <span className="bg-brand-primary/10 text-brand-primary font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                      {useBookingStore.getState().currentInvoice?.invoice_number || "#INV-5529"}
                    </span>
                  </div>

                  {/* Item List */}
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center text-gray-700">
                      <span>Paket Exit Qatar (1 Pax)</span>
                      <span className="font-bold text-gray-900">
                        Rp {basePrice.toLocaleString("id-ID")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-gray-700">
                      <span>Layanan Fasilitator & Asuransi</span>
                      <span className="font-bold text-emerald-700">Termasuk</span>
                    </div>
                    <div className="flex justify-between items-center text-gray-700">
                      <span>Biaya Visa Transit & Salwa</span>
                      <span className="font-bold text-emerald-700">Termasuk</span>
                    </div>
                    <div className="flex justify-between items-center text-gray-700 pt-1">
                      <span>Tipe Pembayaran:</span>
                      <span className="font-bold text-brand-primary bg-brand-primary/5 px-2 py-0.5 rounded text-[11px]">
                        {paymentType === "dp" ? "DP Uang Muka" : "Lunas Penuh"}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-4 space-y-1">
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                      TOTAL DIBAYAR SEKARANG:
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl sm:text-3xl font-extrabold text-brand-primary font-serif tracking-tight">
                        Rp {currentPaidAmount.toLocaleString("id-ID")}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">
                        ± SAR {sarEquivalent.toLocaleString("id-ID")}
                      </span>
                    </div>
                    {paymentType === "dp" && (
                      <div className="flex justify-between items-center pt-2 text-xs text-gray-600">
                        <span>Sisa Tagihan (Pelunasan H-3):</span>
                        <span className="font-bold text-gray-900">
                          Rp {remainingAmount.toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Button Selesaikan Pembayaran */}
                  <div className="pt-2 space-y-2">
                    <button
                      type="button"
                      disabled={isSubmittingPayment || isLoading}
                      onClick={handleFinalPaymentSubmit}
                      className="w-full bg-gradient-to-r from-brand-gradient-top to-brand-gradient-down hover:brightness-110 active:scale-[0.99] text-white py-4 rounded-2xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/25 transition-all cursor-pointer disabled:bg-gray-300 disabled:shadow-none"
                    >
                      {isSubmittingPayment || isLoading ? (
                        <Loader2 className="animate-spin w-5 h-5" />
                      ) : (
                        <>
                          <span>Selesaikan Pembayaran</span>
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep(2);
                        window.scrollTo({ top: 400, behavior: "smooth" });
                      }}
                      className="w-full py-2 text-xs font-semibold text-gray-500 text-white transition-colors text-center block cursor-pointer"
                    >
                      ← Kembali ke Pemilihan Paket
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 2: PENTING DIPERHATIKAN */}
              <div className="bg-[#FFFBEB] rounded-2xl p-4 border border-[#FEF3C7] flex items-start gap-3">
                <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider mb-1">
                    PENTING DIPERHATIKAN
                  </h4>
                  <p className="text-xs text-amber-800 leading-relaxed font-light">
                    Bagi jamaah yang memilih transfer bank, pastikan mengunggah bukti transfer yang valid agar e-ticket dan kursi bus segera dikonfirmasi.
                  </p>
                </div>
              </div>

              {/* Card 3: Trust Badges */}
              <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-[0_4px_16px_rgba(0,0,0,0.02)] space-y-2.5 text-xs text-gray-700">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={18} className="text-brand-primary shrink-0" />
                  <span className="font-medium">Garansi Pendampingan: Didampingi muthowif/petugas imigrasi batas laut/hingga tuntas masuk Qatar.</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Lock size={16} className="text-brand-primary shrink-0" />
                  <span className="font-medium">Enkripsi Data Pribadi: Semua paspor & transaksi Anda dienkripsi aman berstandar ISO 27001 Misykat.</span>
                </div>
              </div>

              {/* Card 4: Butuh Bantuan CS WhatsApp */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200/80 shadow-[0_4px_16px_rgba(0,0,0,0.02)] text-center space-y-3">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                    Butuh Bantuan Pengisian / Pembayaran?
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Konsultasi langsung via WhatsApp CS Keuangan resmi kami.
                  </p>
                </div>

                <a
                  href="https://wa.me/628111999999?text=Halo%20Admin%20Misykat,%20saya%20butuh%20bantuan%20pembayaran%20paket%20Exit%20Qatar"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
                >
                  <MessageCircle size={16} className="text-emerald-600" />
                  <span>Hubungi CS WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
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
            <DialogTitle className="text-xl font-bold text-gray-900">Pendaftaran Ditolak</DialogTitle>
            <DialogDescription className="text-sm text-gray-600 font-medium leading-relaxed px-2">
              {blacklistMsg ||
                "Identitas Anda (NIK/Paspor) terdaftar dalam sistem blacklist kami. Anda tidak dapat melakukan pendaftaran paket."}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex flex-col space-y-3">
            <p className="text-xs text-gray-400 text-center">
              Jika Anda merasa ini keliru, silakan hubungi admin kami untuk proses klarifikasi atau pembukaan blokir.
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
