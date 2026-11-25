import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  CheckCircle2,
  Check,
  Loader2,
  AlertCircle,
  User,
  Mail,
  MapPin,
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
  ShieldAlert,
  Users,
  Sparkles,
  FileCheck,
  FileText,
  SlidersHorizontal,
  ArrowRight,
  Lock,
  MessageCircle,
} from "lucide-react";
import PackagePreview from "../../components/guest/PackagePreview";
import { company } from "../../config/company";
import { refundPolicy } from "../../config/refundPolicy";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import { publicApi } from "../../services/axios";
import { InternationalPhoneInput } from "../../components/guest/PhoneInput";
import type { Currency } from "../../types/currency";
import RegistrationCurrency from "../../components/guest/RegistrationCurrency";
import RegistrationDocumentUpload from "../../components/guest/RegistrationDocumentUpload";
import { moneyMinor, registrationRate } from "../../utils/guestPayment";
import type { BankAccount } from "../../types/bankAccount";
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
import { guestPaymentRequest } from "../../services/guestPayment";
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

  const { selectedPaket: bookingPaket } = useBookingStore();
  const { isLoading } = useJamaahStore();

  const [isFetchingPaket, setIsFetchingPaket] = useState(true);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [currency, setCurrency] = useState<Currency | "">("");

  const [loadedPackage, setLoadedPackage] = useState<(Paket & FullPackageCatalog) | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const selectedPaket = loadedPackage;
  const saving = useRef(false);
  const existingRegistration = selectedPaket
    ? completedFullPackageRegistration(selectedPaket.id)
    : null;

  // ── STEPS (1: PILIH PAKET & RINGKASAN, 2: LENGKAPI DATA & PASPOR, 3: PEMBAYARAN) ──
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedPackage = searchParams.get("package");
  const packageId = requestedPackage === null ? bookingPaket?.id : Number(requestedPackage);
  const requestedVariant = searchParams.get("variant");
  const requestedCurrency = searchParams.get("currency");
  const requestedStep = searchParams.get("step")?.trim();
  const currentStep: 1 | 2 | 3 =
    requestedStep === "2" ? 2 : requestedStep === "3" ? 3 : 1;
  const setCurrentStep = (step: 1 | 2 | 3) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("step", String(step));
      return next;
    });
  };
  const [paymentType, setPaymentType] = useState<"dp" | "full">("full");
  const [dpChoice, setDpChoice] = useState<"standard" | "custom">("standard");
  const [customDp, setCustomDp] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"bank_transfer" | "cash" | "bayar_di_tempat">("bank_transfer");
  useEffect(() => {
    setPaymentMethod(currency === "SAR" ? "bayar_di_tempat" : "bank_transfer");
  }, [currency]);
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [paymentBanks, setPaymentBanks] = useState<BankAccount[]>([]);
  const [paymentBankError, setPaymentBankError] = useState("");
  const [paymentBankLoading, setPaymentBankLoading] = useState(false);
  const [paymentBankAttempt, setPaymentBankAttempt] = useState(0);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [registrationUncertain, setRegistrationUncertain] = useState(false);

  // ── DATA STEP FORM ──
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreedWhatsappUpdates, setAgreedWhatsappUpdates] = useState(false);
  const [ktpPhoto, setKtpPhoto] = useState<File | null>(null);

  const [agreedIdentity, setAgreedIdentity] = useState(false);
  const [agreedServiceTerms, setAgreedServiceTerms] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    ktp_number: "",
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
  const [blacklistMsg] = useState("");
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateMsg] = useState("");
  const [duplicateField] = useState("");
  const [selectedVariant, setSelectedVariant] =
    useState<FullPackageVariant | null>(null);

  // Status pengecekan paspor di database & autofill
  const [isCheckingPassport, setIsCheckingPassport] = useState(false);
  const [passportLookupStatus, setPassportLookupStatus] = useState<
    "idle" | "found" | "not_found" | "error"
  >("idle");
  const [passportLookupMsg, setPassportLookupMsg] = useState<string>("");
  const [existingDocuments, setExistingDocuments] = useState<{
    passportNumber: string; fullName: string; dateOfBirth: string;
    passportPhoto: string; ktpPhoto: string;
  } | null>(null);
  const [confirmation, setConfirmation] = useState<"identity" | "package" | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [unpaidRegistrationOpen, setUnpaidRegistrationOpen] = useState(false);
  const [unpaidRegistration, setUnpaidRegistration] = useState<{
    invoice_number: string; package_name: string; payment_status: string;
  } | null>(null);
  const [alreadyRegisteredOpen, setAlreadyRegisteredOpen] = useState(false);
  const [registeredPackage, setRegisteredPackage] = useState<{
    package_name: string; departure_date: string | null;
  } | null>(null);
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const [packageConfirmed, setPackageConfirmed] = useState(false);
  useEffect(() => { setIdentityConfirmed(false); }, [formData, passportPhoto, ktpPhoto, existingDocuments]);
  const matchingExistingIdentity = Boolean(existingDocuments &&
    existingDocuments.passportNumber === formData.passport_number.trim().toUpperCase() &&
    existingDocuments.fullName.toLowerCase() === formData.full_name.trim().toLowerCase() &&
    existingDocuments.dateOfBirth === formData.date_of_birth);
  const reusablePassport = Boolean(matchingExistingIdentity && existingDocuments?.passportPhoto);
  const reusableKtp = Boolean(matchingExistingIdentity && existingDocuments?.ktpPhoto);
  const lastCheckedPassportRef = useRef<string>("");
  const passportLookupVersion = useRef(0);

  // Pengecekan data paspor jamaah di database
  const handleCheckPassport = async (passportNo?: string) => {
    const rawNo =
      passportNo !== undefined ? passportNo : formData.passport_number;
    const cleanNo = rawNo.replace(/\s+/g, "").toUpperCase();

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
    const lookupVersion = ++passportLookupVersion.current;
    setIsCheckingPassport(true);
    setPassportLookupStatus("idle");
    setPassportLookupMsg("");

    try {
      // Pencarian identitas harus membedakan paspor baru dari gangguan jaringan.
      let foundData: Record<string, string> | null = null;
      try {
        const resDetail = await publicApi.post("/v1/guest/jamaah-detail/", {
          passport_number: cleanNo,
        });
        if (resDetail.data?.data) {
          foundData = resDetail.data.data;
        }
      } catch (error) {
        if ((error as { response?: { status?: number } })?.response?.status !== 404) throw error;
      }

      if (!active.current || lookupVersion !== passportLookupVersion.current)
        return;
      if (
        foundData &&
        foundData.passport_number?.replace(/\s+/g, "").toUpperCase() === cleanNo
      ) {
        setExistingDocuments(foundData.service_type === "full_package" || foundData.service_type === "plane_bus"
          ? { passportNumber: cleanNo, fullName: foundData.full_name || "", dateOfBirth: foundData.date_of_birth || "",
              passportPhoto: foundData.passport_photo || "", ktpPhoto: foundData.ktp_photo || "" }
          : null);
        // Autofill data identitas dari database
        setFormData((prev) =>
          prev.passport_number.replace(/\s+/g, "").toUpperCase() !== cleanNo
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

        setPassportLookupStatus("found");
        setPassportLookupMsg(
          "Data identitas ditemukan! Formulir telah diisi otomatis dari database.",
        );
        toast.success(
          "Data paspor ditemukan! Formulir data diri terisi otomatis.",
        );
      } else {
        setExistingDocuments(null);
        setPassportLookupStatus("not_found");
        setPassportLookupMsg(
          "Data paspor belum terdaftar. Silakan lengkapi formulir identitas di bawah.",
        );
      }
    } catch {
      if (!active.current || lookupVersion !== passportLookupVersion.current)
        return;
      setPassportLookupStatus("error");
      setPassportLookupMsg(
        "Pengecekan paspor gagal. Periksa koneksi lalu coba lagi sebelum melanjutkan.",
      );
    } finally {
      if (active.current && lookupVersion === passportLookupVersion.current)
        setIsCheckingPassport(false);
    }
  };

  // Resolve the exact schedule independently of list pagination and in-memory state.
  useEffect(() => {
    const controller = new AbortController();
    setLoadedPackage(null);
    setCatalogError("");
    setIsFetchingPaket(true);
    if (!Number.isSafeInteger(packageId) || !packageId || packageId < 1) {
      setCatalogError("Pilih jadwal keberangkatan terlebih dahulu dari halaman layanan.");
      setIsFetchingPaket(false);
      return () => controller.abort();
    }
    if (useBookingStore.getState().selectedPaket?.id !== packageId) useBookingStore.getState().resetBooking();
    publicApi.get(`/v1/paket/${packageId}/`, { signal: controller.signal })
      .then(response => {
        if (controller.signal.aborted) return;
        const item = response.data?.data ?? response.data;
        if (item?.id !== packageId || !eligibleFullPackage(item))
          throw Error("Jadwal ini sudah ditutup atau belum memiliki varian dengan tarif yang tersedia. Pilih jadwal lain.");
        if (useBookingStore.getState().selectedPaket?.id !== item.id) useBookingStore.getState().setSelectedPaket(item);
        setLoadedPackage(item);
      })
      .catch(failure => {
        if (!controller.signal.aborted)
          setCatalogError(failure instanceof Error && !('isAxiosError' in failure) ? failure.message : "Gagal memuat jadwal terpilih. Coba lagi tanpa memilih jadwal lain secara otomatis.");
      })
      .finally(() => { if (!controller.signal.aborted) setIsFetchingPaket(false); });
    return () => controller.abort();
  }, [packageId, catalogAttempt]);

  useEffect(() => {
    if (requestedPackage === null && packageId) {
      setSearchParams(previous => {
        const next = new URLSearchParams(previous);
        next.set("package", String(packageId));
        return next;
      }, { replace: true });
    }
  }, [packageId, requestedPackage, setSearchParams]);

  useEffect(() => {
    if (currentStep !== 3 || currency !== "IDR") return;
    const controller = new AbortController();
    setPaymentBankLoading(true);
    setPaymentBankError("");
    publicApi.get("/v1/payment/bank-accounts/", { signal: controller.signal, params: { is_active: true } })
      .then((response) => {
        if (controller.signal.aborted) return;
        const rows = response.data?.results ?? response.data?.data ?? response.data;
        if (!Array.isArray(rows)) throw Error("Daftar rekening tidak valid.");
        setPaymentBanks(rows.filter((bank: BankAccount) => bank.is_active !== false));
      })
      .catch(() => {
        if (!controller.signal.aborted) setPaymentBankError("Rekening belum dapat dimuat. Coba lagi atau pilih metode lain setelah invoice tersedia.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPaymentBankLoading(false);
      });
    return () => controller.abort();
  }, [currentStep, currency, paymentBankAttempt]);

  const variants = fullPackageVariants(selectedPaket);
  // Mata uang DP dapat diubah pada langkah pembayaran sebelum invoice dibuat.
  // Konfirmasi paket hanya batal jika jadwal atau variannya berubah.
  useEffect(() => { setPackageConfirmed(false); }, [selectedPaket?.id, selectedVariant?.id]);
  useEffect(() => {
    setSelectedVariant(null);
    setSelectedPackageId("");
    setCurrency("");
    setPaymentType("full");
    setDpChoice("standard");
    setCustomDp("");
    setPaymentProof(null);
  }, [selectedPaket?.id]);
  useEffect(() => {
    const item = fullPackageVariants(selectedPaket).find(value => String(value.id) === requestedVariant) ?? null;
    setSelectedVariant(item);
    setSelectedPackageId(item ? String(item.id) : "");
    setCurrency(item && (requestedCurrency === "SAR" || requestedCurrency === "IDR") && registrationRate(item, requestedCurrency) ? requestedCurrency : "");
    setPaymentProof(null);
  }, [selectedPaket, requestedVariant, requestedCurrency]);
  const chooseCurrency = (value: Currency) => {
    setCurrency(value);
    setSearchParams(previous => { const next = new URLSearchParams(previous); next.set("currency", value); return next; }, { replace: true });
  };
  const chooseVariant = (id: string) => {
    const item = variants.find((variant) => String(variant.id) === id) ?? null;
    if (item?.id !== selectedVariant?.id) {
      setCurrency("");
      setPaymentType("full");
      setDpChoice("standard");
      setCustomDp("");
      setPaymentProof(null);
    }
    setSelectedVariant(item);
    setSelectedPackageId(item ? String(item.id) : "");
    setSearchParams(previous => {
      const next = new URLSearchParams(previous);
      if (item) next.set("variant", String(item.id)); else next.delete("variant");
      if (item?.id !== selectedVariant?.id) next.delete("currency");
      return next;
    }, { replace: true });
  };
  let quote: ReturnType<typeof fullPackageQuote> | null = null;
  let quoteError = "";
  try {
    quote = fullPackageQuote(selectedPaket, selectedVariant, currency);
  } catch (error) {
    quoteError =
      error instanceof Error ? error.message : "Periksa pilihan paket.";
  }
  const quotePriceMinor = quote ? moneyMinor(quote.price) : null;
  const quoteDpMinor = quote?.dp ? moneyMinor(quote.dp) : null;
  const quoteRemainingAfterDp = quotePriceMinor !== null && quoteDpMinor !== null
    ? `${(quotePriceMinor - quoteDpMinor) / 100n}.${String((quotePriceMinor - quoteDpMinor) % 100n).padStart(2, "0")}`
    : null;
  const customDpMinor = moneyMinor(customDp);
  const invalidCustomDp = paymentType === "dp" && dpChoice === "custom" &&
    (customDpMinor === null || quoteDpMinor === null || quotePriceMinor === null || customDpMinor < quoteDpMinor || customDpMinor >= quotePriceMinor);
  const displayedPaymentAmount = quote
    ? paymentType === "dp" && dpChoice === "custom" && !invalidCustomDp
      ? customDp
      : paymentType === "dp" && quote.dp ? quote.dp : quote.price
    : null;
  const displayedRemaining = quotePriceMinor !== null && quoteDpMinor !== null && paymentType === "dp"
    ? (() => {
        const paid = dpChoice === "custom" && !invalidCustomDp ? customDpMinor! : quoteDpMinor;
        const left = quotePriceMinor - paid;
        return `${left / 100n}.${String(left % 100n).padStart(2, "0")}`;
      })()
    : quoteRemainingAfterDp;
  const choosePaymentProof = (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError("Bukti transfer harus JPG, PNG, atau WEBP maksimal 2 MB.");
      return;
    }
    setError(null);
    setPaymentProof(file);
  };
  const packageOptions: PackageOption[] = variants.map((variant) => ({
    id: String(variant.id),
    categoryTag:
      variant.variant_type === "plane_bus"
        ? "Udara & Darat"
        : "Lengkap Bus + Visa",
    categoryTagClass:
      variant.variant_type === "plane_bus"
        ? "bg-sky-50 text-sky-700 border border-sky-100"
        : "bg-amber-50 text-amber-700 border border-amber-100",
    name: variant.name,
    subTypeBadge:
      variant.variant_type === "plane_bus" ? "Pesawat + Bus" : "Bus & Visa",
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
    description: "Pilih program dengan tarif yang tersedia.",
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
    if (file.size === 0) {
      setError("Berkas gambar kosong. Pilih foto yang valid.");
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
    if (passportLookupStatus === "error" || isCheckingPassport)
      return "Pengecekan paspor belum berhasil. Coba lagi sebelum melanjutkan.";
    if (!/^\d{16}$/.test(formData.ktp_number.trim()))
      return "NIK sesuai KTP wajib berisi 16 digit.";
    if (!formData.place_of_birth.trim())
      return "Tempat lahir sesuai identitas wajib diisi.";
    if (!ktpPhoto && !reusableKtp) return "Foto KTP wajib diunggah, terpisah dari foto paspor.";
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
    if (!passportPhoto && !reusablePassport) return "Foto paspor wajib diunggah.";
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
  const isDataComplete = validateStep1() === null;

  const handleProceedToStep2 = () => {
    setError(null);
    const err = validateStep1();
    if (err) {
      setError(err);
      window.scrollTo({ top: 420, behavior: "smooth" });
      return;
    }
    setConfirmation("identity");
  };

  const confirmIdentity = async () => {
    if (checkingEligibility) return;
    setCheckingEligibility(true);
    setError(null);
    try {
      const response = await publicApi.post("/v1/guest/exit-qatar-eligibility/", {
        passport_number: formData.passport_number.trim().toUpperCase(),
        date_of_birth: formData.date_of_birth,
      });
      if (!active.current) return;
      setConfirmation(null);
      if (response.data?.eligible !== true) {
        if (response.data?.reason === "already_registered") {
          setRegisteredPackage(response.data?.registered_package ?? null);
          setAlreadyRegisteredOpen(true);
          return;
        }
        setUnpaidRegistration(response.data?.unpaid_registration ?? null);
        setUnpaidRegistrationOpen(true);
        return;
      }
      setIdentityConfirmed(true);
      setCurrentStep(2);
      window.scrollTo({ top: 400, behavior: "smooth" });
    } catch {
      if (active.current) setError("Belum dapat memeriksa tagihan lama. Periksa koneksi lalu coba lagi.");
    } finally {
      if (active.current) setCheckingEligibility(false);
    }
  };

  // ── STEP 2 (PILIH PAKET) TO STEP 3 (PEMBAYARAN) ─────────────────────────────
  const handleProceedToStep3 = () => {
    setError(null);
    if (!identityConfirmed) {
      handleProceedToStep2();
      return;
    }
    if (!selectedVariant) {
      setError("Pilih program Full Package terlebih dahulu.");
      window.scrollTo({ top: 420, behavior: "smooth" });
      return;
    }
    setConfirmation("package");
  };

  // ── SUBMIT STEP 3 (FINAL PAYMENT & REGISTRATION) ─────────────────────────────
  const handleFinalPaymentSubmit = async () => {
    if (saving.current || registrationUncertain) return;
    if (!identityConfirmed) {
      setError("Data jamaah belum dikonfirmasi atau telah berubah. Kembali ke langkah 1 untuk memeriksa dan mengonfirmasinya.");
      return;
    }
    if (!packageConfirmed) {
      setError("Pilihan paket belum dikonfirmasi atau telah berubah. Kembali ke langkah 2 untuk mengonfirmasinya.");
      return;
    }
    if (!agreedToTerms) {
      setError("Setujui pernyataan dan kebijakan layanan sebelum melanjutkan.");
      return;
    }
    if (invalidCustomDp) {
      setError("Nominal DP khusus harus minimal sebesar DP paket dan lebih kecil dari harga paket.");
      return;
    }
    if (currency === "IDR" && paymentMethod === "bank_transfer" && !paymentProof) {
      setError("Unggah bukti transfer sebelum menyelesaikan pembayaran.");
      return;
    }
    if (currency === "IDR" && paymentMethod === "bank_transfer" &&
        (paymentBankLoading || paymentBankError || !paymentBanks.length)) {
      setError("Rekening resmi belum tersedia. Coba muat ulang sebelum membayar.");
      return;
    }
    const invalid = validateStep1();
    if (invalid) {
      setError(invalid);
      return;
    }
    saving.current = true;
    setIsSubmittingPayment(true);
    setError(null);
    let registeredPath: string | null = null;
    try {
      const result = await registerFullPackage({
        package: selectedPaket,
        variant: selectedVariant,
        currency,
        payment_type: paymentType,
        reuseExistingDocuments: { passport: reusablePassport, ktp: reusableKtp },
        identity: {
          full_name: formData.full_name.trim(),
          ktp_number: formData.ktp_number.trim(),
          ktp_photo: ktpPhoto || undefined,
          passport_photo: passportPhoto || undefined,
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          gender: formData.gender,
          passport_number: formData.passport_number.trim().toUpperCase(),
          place_of_birth: formData.place_of_birth.trim(),
          date_of_birth: formData.date_of_birth,
          domicile: "",
          profession_saudi: formData.profession_saudi.trim(),
          social_media_link: formData.social_media_link.trim(),
          emergency_contact_indonesia:
            formData.emergency_contact_indonesia.trim(),
        },
      });
      if (!result || !active.current) return;
      registeredPath = result.paymentPath;
      const invoiceNumber = useBookingStore.getState().currentInvoice?.invoice_number;
      if (!invoiceNumber) throw Error("Invoice belum lengkap. Hubungi operator sebelum mendaftar ulang.");
      const amount = paymentType === "dp" && dpChoice === "custom" ? customDp : undefined;
      let paymentResult: unknown;
      if (currency === "IDR") {
        const body = new FormData();
        body.set("invoice_number", invoiceNumber);
        body.set("payment_type", paymentType);
        body.set("payment_method", "bank_transfer");
        body.set("photo", paymentProof!);
        if (amount) body.set("amount", amount);
        paymentResult = await guestPaymentRequest({ invoice_number: invoiceNumber, payment_type: paymentType,
          payment_method: "bank_transfer", amount }, "/v1/payment/upload-proof/", body);
      } else {
        const body = { invoice_number: invoiceNumber, payment_type: paymentType,
          payment_method: paymentMethod, ...(amount ? { amount } : {}) };
        paymentResult = await guestPaymentRequest(body, "/v1/jamaah/payment/select/", body);
      }
      if (!paymentResult || !active.current || useBookingStore.getState().currentInvoice?.invoice_number !== invoiceNumber) return;
      navigate("/payment-status?method=" + (currency === "IDR" ? "transfer" : paymentMethod) +
        "&invoice=" + encodeURIComponent(invoiceNumber));
    } catch (error) {
      if (active.current) {
        if (registeredPath) {
          toast.error("Pendaftaran tersimpan, tetapi pembayaran belum selesai. Lanjutkan melalui invoice yang sama.");
          navigate(registeredPath, { state: { paymentType, dpChoice, customDp, paymentMethod, paymentProof } });
          return;
        }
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
                <span>PENDAFTARAN EXIT BY MISYKAT</span>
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
                      {isFetchingPaket ? "Memuat jadwal terpilih…" : formatDepartureDate(selectedPaket?.departure_date)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-white/90">
                    <MapPin size={15} className="text-brand-gold shrink-0" />
                    <span className="font-medium">
                      Rincian rute mengikuti jadwal terpilih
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
                      Sesuai varian terpilih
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
                {currentStep > 1 && isDataComplete ? (
                  <Check size={16} strokeWidth={3} />
                ) : (
                  "1"
                )}
              </div>
              <div className="text-left">
                <p className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                  1. Lengkapi Data
                </p>
                <p
                  className={`text-[11px] font-bold leading-tight mt-0.5 ${currentStep === 1 ? "text-[#B85D00]" : isDataComplete ? "text-emerald-700" : "text-gray-400"}`}
                >
                  {currentStep === 1
                    ? "Sedang Diisi"
                    : isDataComplete
                      ? "Selesai"
                      : "Belum Diisi"}
                </p>
              </div>
            </div>

            {/* Line 1 (Solid clean connector line) */}
            <div className="flex-1 mx-4 sm:mx-8 lg:mx-12 h-[2px] rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  currentStep >= 2 && isDataComplete
                    ? "bg-brand-primary w-full"
                    : "w-0"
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
                {currentStep > 2 && quote ? (
                  <Check size={16} strokeWidth={3} />
                ) : (
                  "2"
                )}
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
                      : currentStep > 2 && quote
                        ? "text-emerald-700 font-bold"
                        : "text-gray-400 font-medium"
                  }`}
                >
                  {currentStep === 2
                    ? "Sedang Diproses"
                    : currentStep > 2
                      ? quote
                        ? "Selesai"
                        : "Belum Dipilih"
                      : "Selanjutnya"}
                </p>
              </div>
            </div>

            {/* Line 2 */}
            <div className="flex-1 mx-4 sm:mx-8 lg:mx-12 h-[2px] rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  currentStep >= 3 && isDataComplete && quote
                    ? "bg-brand-primary w-full"
                    : "w-0"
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
                  handleProceedToStep2();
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
                {currentStep > 1 && isDataComplete ? (
                  <Check size={14} strokeWidth={3} />
                ) : (
                  "1"
                )}
              </div>
              <p
                className={`text-[11px] font-bold leading-tight mt-1.5 ${currentStep === 1 ? "text-gray-900" : "text-gray-600"}`}
              >
                1. Data Diri
              </p>
              <p
                className={`text-[10px] font-bold leading-tight mt-0.5 ${currentStep === 1 ? "text-[#B85D00]" : isDataComplete ? "text-emerald-700" : "text-gray-400"}`}
              >
                {currentStep === 1
                  ? "Sedang Diisi"
                  : isDataComplete
                    ? "Selesai"
                    : "Belum Diisi"}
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
                {currentStep > 2 && quote ? (
                  <Check size={14} strokeWidth={3} />
                ) : (
                  "2"
                )}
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
                    : currentStep > 2 && quote
                      ? "text-emerald-700 font-bold"
                      : "text-gray-400 font-medium"
                }`}
              >
                {currentStep === 2
                  ? "Diproses"
                  : currentStep > 2
                    ? quote
                      ? "Selesai"
                      : "Belum Dipilih"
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
                  handleProceedToStep2();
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
        {isFetchingPaket ? <p role="status" className="mb-6 text-sm text-gray-600">Memuat rincian jadwal terpilih…</p> : selectedPaket ? <PackagePreview pkg={selectedPaket} /> : <div role="alert" className="mb-6 space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><p>{catalogError}</p><Link to="/jadwal-bus" className="font-bold underline">Pilih jadwal keberangkatan</Link><button type="button" onClick={() => setCatalogAttempt(value => value + 1)} className="ml-4 font-bold underline">Coba lagi</button></div>}
        {currentStep > 1 && !isDataComplete && !existingRegistration && (
          <section
            role="status"
            className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/80 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-xs leading-relaxed text-amber-900">
              Anda dapat meninjau tahap ini. Lengkapi data jamaah serta pilihan
              paket dan mata uang sebelum mengirim pendaftaran.
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="min-h-11 rounded-xl bg-white px-4 py-2 text-xs font-bold text-brand-primary"
              >
                Lengkapi Data Jamaah
              </button>
            </div>
          </section>
        )}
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
        ) : currentStep === 1 ? (
          /* ── STEP 1: FORMULIR LENGKAPI DATA DIRI & PASPOR JAMAAH (SESUAI REFERENSI PILIHAN_LENGKAPI DATA.PNG) ── */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-300">
            {/* ── KOLOM KIRI (7 SPAN): FORMULIR DATA JAMAAH (4 CARD) ── */}
            <div className="lg:col-span-7 space-y-6">
              {/* Header Step 2 (Konsisten dengan Header Step 1 & Tata Letak Halaman) */}
              <div className="flex items-center justify-between gap-3 pb-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                    <FileText size={18} />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-serif font-bold text-brand-primary tracking-tight">
                    Lengkapi Data Diri & Paspor
                  </h2>
                </div>
                <span className="shrink-0 whitespace-nowrap text-[10px] sm:text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 sm:px-3 py-1 rounded-full border border-gray-200/60">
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
                      Pastikan ejaan nama dan detail sesuai paspor fisik yang
                      berlaku.
                    </p>
                  </div>
                </div>

                {/* Form Fields Card 1 */}
                <div className="space-y-4 pt-1">
                  {/* Nomor Paspor & Pengecekan Database */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <label className="text-[11px] font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText size={14} className="text-brand-primary" />
                        Nomor Paspor *
                      </label>
                      <span className="sr-only">
                        Cek otomatis identitas di database
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <div className="relative flex-1 min-w-0">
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
                            const val = e.target.value
                              .replace(/\s+/g, "")
                              .toUpperCase();
                            passportLookupVersion.current += 1;
                            setIsCheckingPassport(false);
                            setExistingDocuments(null);
                            setFormData({
                              ...formData,
                              passport_number: val,
                            });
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
                        title="Cek data paspor"
                        onClick={() => handleCheckPassport()}
                        disabled={
                          isCheckingPassport || !formData.passport_number.trim()
                        }
                        className="px-4 sm:px-5 py-3.5 bg-brand-primary hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all shrink-0 cursor-pointer"
                      >
                        {isCheckingPassport ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span className="sm:sr-only">Memeriksa...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={15} />
                            <span className="sm:sr-only">Cek Data</span>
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
                              Data nama, tanggal lahir, dan kontak telah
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
                    {passportLookupStatus === "error" && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{passportLookupMsg}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="register-ktp-number" className="text-[11px] font-bold uppercase tracking-wider text-gray-700">NIK sesuai KTP *</label>
                    <div className="relative">
                      <FileText size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                      <input id="register-ktp-number" type="text" inputMode="numeric" autoComplete="off" maxLength={16} required pattern="[0-9]{16}" placeholder="16 digit NIK sesuai KTP" className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-11 pr-4 text-sm font-medium text-gray-900 outline-none transition-all focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20" value={formData.ktp_number} onChange={(event) => setFormData((current) => ({ ...current, ktp_number: event.target.value.replace(/\D/g, "").slice(0, 16) }))} />
                    </div>
                    <p className="text-xs text-gray-500">Masukkan NIK dari KTP asli untuk verifikasi pendaftaran.</p>
                  </div>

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

                  <label className="block space-y-1.5">
                      <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                        Tempat lahir sesuai identitas *
                      </span>
                      <div className="relative">
                        <MapPin
                          aria-hidden="true"
                          size={18}
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                          aria-label="Tempat lahir sesuai identitas"
                          value={formData.place_of_birth}
                          onChange={(event) =>
                            setFormData({
                              ...formData,
                              place_of_birth: event.target.value,
                            })
                          }
                          placeholder="Kota tempat lahir"
                          className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400"
                        />
                      </div>
                  </label>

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

                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      Email{" "}
                      <span className="font-normal text-gray-400 normal-case">
                        (opsional)
                      </span>
                    </span>
                    <div className="relative">
                      <Mail
                        aria-hidden="true"
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="email"
                        aria-label="Email (opsional)"
                        value={formData.email}
                        onChange={(event) =>
                          setFormData({
                            ...formData,
                            email: event.target.value,
                          })
                        }
                        placeholder="nama@email.com"
                        className="w-full bg-white border border-gray-200 rounded-xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all text-sm font-medium text-gray-900 placeholder:text-gray-400"
                      />
                    </div>
                  </label>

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

              {/* CARD 2: UNGGAH DOKUMEN IDENTITAS */}
              <div className="bg-white rounded-[26px] p-6 sm:p-7 border border-gray-200/80 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                <div className="flex items-center gap-3.5 pb-3 border-b border-gray-100">
                  <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-white shrink-0 shadow-sm">
                    <FileCheck size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg sm:text-xl font-serif font-bold text-gray-900 tracking-tight">
                      Unggah Dokumen Paspor & KTP
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Unggah foto paspor dan KTP secara terpisah untuk
                      verifikasi identitas.
                    </p>
                  </div>
                </div>
                <div className="space-y-4 pt-1">
                  <RegistrationDocumentUpload
                    label="Foto paspor"
                    file={passportPhoto}
                    existingUrl={reusablePassport ? existingDocuments?.passportPhoto : null}
                    onSelect={(file) => {
                      if (validateImage(file)) setPassportPhoto(file);
                    }}
                  />
                  <RegistrationDocumentUpload
                    label="Foto KTP asli"
                    file={ktpPhoto}
                    existingUrl={reusableKtp ? existingDocuments?.ktpPhoto : null}
                    onSelect={(file) => {
                      if (validateImage(file)) setKtpPhoto(file);
                    }}
                  />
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
                      <Link to="/syarat-ketentuan" target="_blank" rel="noopener noreferrer" className="text-brand-primary font-semibold underline underline-offset-2">Syarat & Ketentuan</Link>
                      , ketentuan bagasi kabin resmi, serta{" "}
                      <Link to="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="text-brand-primary font-semibold underline underline-offset-2">Kebijakan Privasi</Link>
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
              {catalogError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-100 bg-rose-50 p-4 text-xs text-rose-700"
                >
                  <p>{catalogError}</p>
                  <button
                    type="button"
                    onClick={() => setCatalogAttempt((attempt) => attempt + 1)}
                    className="mt-2 font-semibold underline"
                  >
                    Coba Muat Jadwal Lagi
                  </button>
                </div>
              )}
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
                    Bantuan perjalanan melalui kontak resmi
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Lock size={16} className="text-brand-primary shrink-0" />
                  <span className="font-medium">
                    Penggunaan data mengikuti Kebijakan Privasi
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
              <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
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

              {/* Kartu program dari katalog backend */}
              {isFetchingPaket ? (
                <p role="status" className="text-sm text-gray-500">
                  Memuat program untuk jadwal terpilih…
                </p>
              ) : catalogError ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-100 bg-rose-50 p-5 text-sm text-rose-700 space-y-3"
                >
                  <p>{catalogError}</p>
                  <button
                    type="button"
                    onClick={() => setCatalogAttempt((attempt) => attempt + 1)}
                    className="font-bold underline"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : !selectedPaket ? (
                <div className="rounded-[22px] border border-gray-200 bg-white p-5 space-y-4">
                  <p className="text-sm text-gray-600">
                    Pilih jadwal Exit Qatar terlebih dahulu agar program yang
                    tersedia sesuai dengan tanggal keberangkatan Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/jadwal-bus")}
                    className="rounded-xl bg-brand-primary px-4 py-3 text-sm font-bold text-white"
                  >
                    Pilih Jadwal Keberangkatan
                  </button>
                </div>
              ) : null}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                role="radiogroup"
                aria-label="Pilihan program Full Package"
              >
                {packageOptions.map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id;
                  const isWideCard =
                    packageOptions.length > 2 &&
                    packageOptions.length % 2 === 1 &&
                    pkg.id === packageOptions.at(-1)?.id;
                  return (
                    <div
                      key={pkg.id}
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={pkg.name}
                      tabIndex={0}
                      onClick={() => chooseVariant(pkg.id)}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          chooseVariant(pkg.id);
                        }
                      }}
                      className={`relative min-w-0 min-h-[340px] rounded-[22px] p-5 cursor-pointer transition-all duration-200 border-2 flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary ${isWideCard ? "sm:col-span-2" : ""} ${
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
                        <div className="bg-[#FAF8F5] rounded-xl p-3 mt-4 min-h-[112px] space-y-2 border border-gray-100">
                          {pkg.features.length === 0 && (
                            <p className="text-xs text-gray-500 leading-relaxed">
                              Rincian fasilitas belum dicantumkan oleh operator.
                              Hubungi kami untuk memastikan layanan dalam
                              program ini.
                            </p>
                          )}
                          {pkg.features.map((feat, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2 text-xs"
                            >
                              <span className="shrink-0">{feat.icon}</span>
                              <span
                                className={`font-medium leading-relaxed break-words ${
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
                            <span className="text-[10px] font-semibold text-gray-500">
                              {isSelected ? "Terpilih" : "Pilih program"}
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
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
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
                      {isFetchingPaket ? "Memuat jadwal terpilih…" : formatDepartureDate(selectedPaket?.departure_date)}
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
                    {currentPackageOption.includedFacilities.length === 0 && (
                      <p className="col-span-2 rounded-xl bg-[#FAF8F5] p-3 text-xs leading-relaxed text-gray-500">
                        {selectedVariant
                          ? "Rincian fasilitas belum tersedia dari operator. Silakan konfirmasi sebelum mendaftar."
                          : "Pilih program untuk melihat fasilitas yang disediakan operator."}
                      </p>
                    )}
                    {currentPackageOption.includedFacilities.map((fac, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 text-gray-700 bg-gray-50/70 p-2 rounded-lg border border-gray-100"
                      >
                        <CheckCircle2
                          size={14}
                          className="text-emerald-600 shrink-0"
                        />
                        <span className="min-w-0 break-words leading-relaxed font-medium">
                          {fac}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Rincian Harga & Total */}
                <p className="text-xs leading-relaxed text-slate-600">
                  Mata uang tagihan dipilih pada langkah pembayaran. Tarif SAR dan IDR yang tersedia ditampilkan pada kartu program.
                </p>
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
                        Sesuai varian terpilih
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
                    className="w-full rounded-lg bg-brand-primary py-3 px-3 text-xs font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary transition-colors text-center block cursor-pointer"
                  >
                    ← Kembali ke Lengkapi Data
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start animate-in fade-in duration-300">
            <div className="lg:col-span-7 space-y-5">
              {selectedVariant && (
                <section className="rounded-[26px] border border-gray-200/80 bg-white p-5 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <RegistrationCurrency
                    variant={selectedVariant}
                    value={currency}
                    onChange={(value) => {
                      chooseCurrency(value);
                      setPaymentType("full");
                      setDpChoice("standard");
                      setCustomDp("");
                      setPaymentMethod(value === "SAR" ? "cash" : "bank_transfer");
                      setPaymentProof(null);
                      setError(null);
                    }}
                    disabled={isSubmittingPayment}
                  />
                  {!quote && <p role="status" className="mt-3 text-xs text-amber-800">{currency ? quoteError : "Pilih mata uang tagihan untuk melihat nominal pembayaran."}</p>}
                </section>
              )}
              <section className="rounded-[26px] border border-gray-200/80 bg-white p-5 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">1</span>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-gray-900 sm:text-xl">Pilih Tipe Pembayaran</h2>
                    <p className="mt-1 text-xs leading-relaxed text-gray-500">Pilih pembayaran lunas atau uang muka sesuai tarif program.</p>
                  </div>
                </div>
                <fieldset disabled={isSubmittingPayment || isLoading} className={`grid gap-3 ${quote?.dp ? "sm:grid-cols-2" : "grid-cols-1"}`}>
                  <legend className="sr-only">Rencana pembayaran</legend>
                  {quote?.dp && (
                    <label className={`flex min-h-32 cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-brand-primary/30 ${paymentType === "dp" ? "border-brand-primary bg-[#FFFDF9]" : "border-gray-200 bg-white hover:border-brand-primary/40"}`}>
                      <input type="radio" name="full-package-payment" checked={paymentType === "dp"} onChange={() => setPaymentType("dp")} className="mt-1 accent-brand-primary" />
                      <span className="space-y-2">
                        <span className="block text-sm font-bold text-gray-900">Bayar DP</span>
                        <span className="block text-xs leading-relaxed text-gray-500">Pembayaran awal sesuai nominal DP yang ditetapkan untuk program ini.</span>
                        <span className="block text-sm font-bold text-brand-primary">{formatMoney(quote.dp, quote.currency)}</span>
                      </span>
                    </label>
                  )}
                  <label className={`flex min-h-32 cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-brand-primary/30 ${paymentType === "full" ? "border-brand-primary bg-[#FFFDF9]" : "border-gray-200 bg-white hover:border-brand-primary/40"}`}>
                    <input type="radio" name="full-package-payment" checked={paymentType === "full"} onChange={() => setPaymentType("full")} className="mt-1 accent-brand-primary" />
                    <span className="space-y-2">
                      <span className="block text-sm font-bold text-gray-900">Bayar Lunas</span>
                      <span className="block text-xs leading-relaxed text-gray-500">Selesaikan seluruh tagihan melalui invoice resmi setelah mendaftar.</span>
                      <span className="block text-sm font-bold text-brand-primary">{quote ? formatMoney(quote.price, quote.currency) : "Tarif belum tersedia"}</span>
                    </span>
                  </label>
                </fieldset>
                {!quote?.dp && quote && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Opsi DP tidak tersedia untuk varian dan mata uang ini.</p>}
                <div className="space-y-3 rounded-2xl border border-amber-200 bg-[#FFFBF2] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 pb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-brand-primary">Nominal Pembayaran Uang Muka</h3>
                    <span className="rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-gray-500">Sesuai tarif invoice</span>
                  </div>
                  {quote?.dp && paymentType === "dp" ? <>
                    <div className="grid gap-2">
                      <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 bg-white p-3 text-xs ${dpChoice === "standard" ? "border-brand-primary" : "border-gray-200"}`}>
                        <span className="flex items-center gap-2"><input type="radio" name="dp-choice" checked={dpChoice === "standard"} onChange={() => { setPaymentType("dp"); setDpChoice("standard"); setCustomDp(""); }} className="accent-brand-primary" /> DP Standar</span>
                        <strong>{formatMoney(quote.dp, quote.currency)}</strong>
                      </label>
                      <label className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 bg-white p-3 text-xs ${dpChoice === "custom" ? "border-brand-primary" : "border-gray-200"}`}>
                        <input type="radio" name="dp-choice" checked={dpChoice === "custom"} onChange={() => { setPaymentType("dp"); setDpChoice("custom"); if (currency === "IDR") setPaymentMethod("bank_transfer"); }} className="accent-brand-primary" /> Nominal DP Lainnya
                      </label>
                    </div>
                    {dpChoice === "custom" && <>
                      <fieldset className="space-y-2"><legend className="text-xs font-bold text-gray-700">Mata uang DP dan invoice</legend><p className="text-[11px] text-gray-500">Mata uang terkunci setelah pendaftaran dikirim. Tarif mengikuti pilihan paket pada setiap mata uang.</p>
                        <div className="grid gap-2 sm:grid-cols-2">{(["IDR", "SAR"] as const).map((choice) => {
                          const rate = registrationRate(selectedVariant, choice);
                          const minimum = selectedVariant?.[choice === "IDR" ? "dp_amount_idr" : "dp_amount_sar"];
                          return <label key={choice} className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${currency === choice ? "border-brand-primary bg-white" : "border-gray-200"}`}><input type="radio" name="custom-dp-currency" checked={currency === choice} disabled={!rate || !minimum} onChange={() => { chooseCurrency(choice); setCustomDp(""); setPaymentProof(null); }} className="accent-brand-primary" />{choice} {minimum ? `· min. ${formatMoney(minimum, choice)}` : "· tidak tersedia"}</label>;
                        })}</div>
                      </fieldset>
                      <label className="block text-xs font-semibold text-gray-700">Nominal DP ({quote.currency})<input type="text" inputMode="decimal" value={customDp} onChange={(event) => setCustomDp(event.target.value)} placeholder={`Minimal ${formatMoney(quote.dp, quote.currency)}`} className="mt-2 w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 outline-none focus:border-brand-primary" />{invalidCustomDp && customDp && <span className="mt-1 block text-red-700">Minimal DP sesuai tarif dan lebih kecil dari harga paket.</span>}</label>
                    </>}
                    <div className="space-y-2 border-t border-amber-100 pt-3 text-xs text-gray-600">
                      <div className="flex justify-between gap-3"><span>DP dibayar setelah invoice tersedia</span><strong className="text-brand-primary">{invalidCustomDp ? "Periksa nominal" : formatMoney(displayedPaymentAmount, quote.currency)}</strong></div>
                      <div className="flex justify-between gap-3"><span>Sisa tagihan setelah DP terverifikasi</span><strong>{invalidCustomDp || !displayedRemaining ? "—" : formatMoney(displayedRemaining, quote.currency)}</strong></div>
                    </div>
                  </> : <p className="text-xs text-gray-600">{quote?.dp ? "Pilih Bayar DP untuk mengatur nominal uang muka." : quote ? "DP tidak tersedia untuk pilihan ini. Gunakan pembayaran lunas." : "Pilih varian dan mata uang untuk melihat tarif DP."}</p>}
                </div>
              </section>

              <section className="rounded-[26px] border border-gray-200/80 bg-white p-5 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-5">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">2</span>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-gray-900 sm:text-xl">Metode Pembayaran</h2>
                    <p className="mt-1 text-xs leading-relaxed text-gray-500">Pilih metode yang tersedia untuk mata uang tagihan Anda.</p>
                  </div>
                </div>
                {currency ? <div className="space-y-3">
                  {(currency === "IDR" ? [
                    { id: "bank_transfer" as const, title: "Transfer Bank Manual", description: "Transfer ke rekening resmi Misykat dan kirim bukti transfer.", icon: Building2 },
                  ] : [
                    { id: "cash" as const, title: "Tunai di Kantor", description: "Serahkan uang tunai kepada petugas di kantor kami.", icon: Banknote },
                    { id: "bayar_di_tempat" as const, title: "Bayar di Tempat Keberangkatan", description: "Serahkan uang tunai kepada petugas di lokasi keberangkatan.", icon: Banknote },
                  ]).map((option) => <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors ${paymentMethod === option.id ? "border-brand-primary bg-[#FFFDF9]" : "border-gray-200 bg-white hover:border-brand-primary/40"}`}>
                    <input type="radio" name="payment-method-preview" checked={paymentMethod === option.id} onChange={() => { setPaymentMethod(option.id); setPaymentProof(null); }} className="mt-1 accent-brand-primary" />
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary"><option.icon size={18} /></span>
                    <span><strong className="block text-sm text-gray-900">{option.title}</strong><span className="mt-1 block text-xs leading-relaxed text-gray-500">{option.description}</span></span>
                  </label>)}
                </div> : <p className="rounded-xl bg-[#FAF8F5] p-4 text-sm text-gray-600">Pilih mata uang pada langkah sebelumnya untuk melihat metode pembayaran.</p>}
                <p className="flex gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900"><AlertCircle size={16} className="shrink-0" /> Instruksi dan nominal final selalu mengikuti invoice dari server.</p>
              </section>

              <section className="rounded-[26px] border border-gray-200/80 bg-white p-5 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-4">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">3</span>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-gray-900 sm:text-xl">Rekening Resmi Misykat Group</h2>
                    <p className="mt-1 text-xs leading-relaxed text-gray-500">Nomor rekening aktif diambil langsung dari backend.</p>
                  </div>
                </div>
                {currency === "IDR" ? paymentBankLoading ? <p role="status" className="text-sm text-gray-500">Memuat rekening…</p> : paymentBankError ? <div className="space-y-2 text-sm text-red-700"><p role="alert">{paymentBankError}</p><button type="button" onClick={() => setPaymentBankAttempt((value) => value + 1)} className="font-bold underline">Coba lagi</button></div> : paymentBanks.length ? <div className="space-y-3">{paymentBanks.map((bank) => <div key={bank.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"><div className="min-w-0"><p className="text-[11px] font-bold uppercase text-gray-500">{bank.display_bank_name || bank.bank_name}</p><p className="mt-1 break-all font-mono text-base font-bold tracking-wide text-gray-900">{bank.account_number}</p><p className="mt-1 text-[11px] text-gray-500">a.n. {bank.account_holder_name}</p></div><button type="button" aria-label={`Salin rekening ${bank.display_bank_name || bank.bank_name}`} onClick={() => navigator.clipboard.writeText(bank.account_number).catch(() => setError("Gagal menyalin nomor rekening. Salin secara manual."))} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-[11px] font-semibold text-gray-700 hover:border-brand-primary"><Copy size={13} /> Salin No. Rek</button></div>)}</div> : <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"><p className="font-bold">Rekening Belum Tersedia</p><p className="mt-1">Belum ada rekening tujuan aktif dari sistem. Pembayaran transfer dinonaktifkan sementara. Silakan hubungi admin.</p></div>
                  : <p className="rounded-xl bg-[#FAF8F5] p-4 text-xs leading-relaxed text-gray-600">{currency === "SAR" ? "Pembayaran SAR dilakukan tunai kepada petugas sesuai instruksi invoice tanpa transfer rekening." : "Pilih mata uang IDR untuk melihat rekening transfer."}</p>}
                <p className="flex gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900"><AlertCircle size={16} className="shrink-0" /> Pastikan nama penerima dan nominal pada instruksi invoice sebelum melakukan transfer.</p>
              </section>

              <section className="rounded-[26px] border border-gray-200/80 bg-white p-5 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-4">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">4</span>
                  <div>
                    <h2 className="font-serif text-lg font-bold text-gray-900 sm:text-xl">{currency === "SAR" ? "Instruksi Penyerahan Pembayaran" : "Unggah Bukti Transfer"}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-gray-500">{currency === "SAR" ? "Pembayaran tunai diverifikasi langsung oleh petugas." : "Siapkan gambar bukti transfer; pengiriman dilakukan setelah invoice dibuat."}</p>
                  </div>
                </div>
                {currency === "IDR" && paymentMethod === "bank_transfer" ? (
                  paymentBankLoading ? (
                    <div className="rounded-2xl border border-gray-200 bg-[#FAF8F5] p-6 text-center text-xs text-gray-500">Memuat rekening tujuan…</div>
                  ) : paymentBankError || !paymentBanks.length ? (
                    <div className="rounded-2xl border border-dashed border-red-200 bg-red-50/60 p-6 text-center text-xs leading-relaxed text-red-800">
                      <p className="font-bold">Unggah Bukti Dinonaktifkan</p>
                      <p className="mt-1 text-gray-600">Rekening tujuan transfer belum tersedia dari server. Anda tidak dapat mengirim bukti tanpa rekening tujuan aktif.</p>
                    </div>
                  ) : (
                    <label className={`flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center focus-within:ring-2 focus-within:ring-brand-primary/30 ${paymentProof ? "border-emerald-300 bg-emerald-50" : "border-gray-200 bg-[#FAF8F5]"}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); choosePaymentProof(event.dataTransfer.files[0]); }}>
                      <Upload size={24} className={paymentProof ? "text-emerald-700" : "text-brand-primary"} />
                      <strong className="text-xs text-gray-800">{paymentProof ? paymentProof.name : "Pilih atau seret bukti transfer ke sini"}</strong>
                      <span className="text-[11px] text-gray-500">JPG, PNG, atau WEBP maksimal 2 MB</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => choosePaymentProof(event.target.files?.[0])} className="mt-2 max-w-full text-xs" aria-label="Pilih bukti transfer" />
                    </label>
                  )
                ) : (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-[#FAF8F5] p-6 text-center text-xs leading-relaxed text-gray-600">
                    {currency === "SAR" ? "Pembayaran tunai tidak memerlukan unggah bukti transfer. Petugas akan mencatat penerimaan setelah uang diserahkan." : "Pilih mata uang IDR dan metode transfer untuk menyiapkan bukti."}
                  </div>
                )}
                <p className="text-[11px] leading-relaxed text-gray-500">{currency === "SAR" ? "Status lunas akan tercatat di sistem setelah petugas menerima pembayaran tunai." : "Bukti transfer diverifikasi oleh petugas setelah invoice dibuat. Pembayaran baru dinyatakan lunas setelah disetujui."}</p>
              </section>

              <section className="rounded-[26px] border border-gray-200/80 bg-white p-5 sm:p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)] space-y-4">
                <div className="flex items-start gap-3.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">5</span><div><h2 className="font-serif text-lg font-bold text-gray-900 sm:text-xl">Pernyataan & Kebijakan Layanan</h2><p className="mt-1 text-xs text-gray-500">Konfirmasi Pendaftaran Full Package</p><p className="mt-3 text-xs leading-relaxed text-gray-700">{company.brand} dikelola oleh {company.legalName}. {refundPolicy.summary} <Link to="/kebijakan-pembatalan" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-primary underline">Baca kebijakan pembatalan</Link>.</p></div></div>
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-gray-700"><input type="checkbox" checked={agreedToTerms} onChange={(event) => setAgreedToTerms(event.target.checked)} className="mt-0.5 accent-brand-primary" /> Saya memastikan identitas, paket, mata uang, dan rencana pembayaran sudah benar. Saya akan mengikuti nominal serta instruksi resmi pada invoice server.</label>
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-gray-700"><input type="checkbox" checked={agreedWhatsappUpdates} onChange={(event) => setAgreedWhatsappUpdates(event.target.checked)} className="mt-0.5 accent-brand-primary" /> Saya bersedia menerima pembaruan status pendaftaran, pembayaran, dan informasi keberangkatan melalui WhatsApp resmi {company.brand}. Saya dapat berhenti kapan saja dengan membalas <strong>STOP</strong>.</label>
                <p className="text-xs font-semibold text-gray-900">{formData.full_name || "Nama jamaah belum diisi"} · {formData.passport_number || "Paspor belum diisi"}</p>
              </section>
            </div>

            <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
              <section className="relative overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand-gradient-top via-brand-gold to-brand-gradient-down" />
                <div className="space-y-5 p-5 pt-7 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
                    <h2 className="font-serif text-lg font-bold text-gray-900">Ringkasan Tagihan</h2>
                    <span className="rounded-md bg-brand-primary/10 px-2.5 py-1 text-[11px] font-semibold text-brand-primary">Invoice setelah daftar</span>
                  </div>
                  <div className="rounded-xl bg-[#FAF8F5] p-4 text-xs leading-relaxed">
                    <p className="font-semibold text-gray-500">PROGRAM TERPILIH</p>
                    <p className="mt-1 font-bold text-gray-900">{selectedPaket?.name || "Paket belum dipilih"}</p>
                    <p className="mt-1 text-gray-600">{selectedVariant?.name || "Varian belum dipilih"}</p>
                  </div>
                  <dl className="space-y-3 text-xs">
                    <div className="flex justify-between gap-4"><dt className="text-gray-600">Harga Paket (1 Jamaah)</dt><dd className="text-right font-bold text-gray-900">{quote ? formatMoney(quote.price, quote.currency) : "Tarif belum tersedia"}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-gray-600">Layanan dalam paket</dt><dd className="text-right font-bold text-emerald-700">Mengikuti varian</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-gray-600">Tipe Pembayaran</dt><dd className="text-right font-bold text-brand-primary">{paymentType === "dp" ? "DP Uang Muka" : "Lunas Penuh"}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-gray-600">Metode Direncanakan</dt><dd className="text-right font-bold text-gray-900">{currency === "SAR" ? paymentMethod === "bayar_di_tempat" ? "Tunai di tempat" : "Tunai di kantor" : currency === "IDR" ? "Transfer bank" : "Belum dipilih"}</dd></div>
                  </dl>
                  <div className="border-t border-dashed border-gray-200 pt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Estimasi dibayar melalui invoice</p>
                    <p className="mt-1 font-serif text-2xl font-bold text-brand-primary sm:text-3xl">{invalidCustomDp ? "Periksa nominal DP" : quote && displayedPaymentAmount ? formatMoney(displayedPaymentAmount, quote.currency) : "Tarif belum tersedia"}</p>
                    {paymentType === "dp" && quote && displayedRemaining && !invalidCustomDp && <div className="mt-2 flex justify-between gap-3 text-xs"><span className="text-gray-500">Sisa tagihan setelah DP terverifikasi</span><strong>{formatMoney(displayedRemaining, quote.currency)}</strong></div>}
                    <p className="mt-2 text-xs leading-relaxed text-gray-500">Nominal akhir, metode, dan rincian tagihan mengikuti invoice dari server.</p>
                  </div>
                  {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
                  <div className="space-y-2 pt-1">
                    <button type="button" disabled={isSubmittingPayment || isLoading || !quote || !isDataComplete || invalidCustomDp || !agreedToTerms || registrationUncertain || (currency === "IDR" && (!paymentBanks.length || paymentBankLoading || !!paymentBankError || !paymentProof))} onClick={handleFinalPaymentSubmit} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-gradient-top to-brand-gradient-down px-6 py-4 text-sm font-bold text-white shadow-lg shadow-brand-primary/20 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
                      {isSubmittingPayment ? <><Loader2 className="animate-spin" size={18} /> Memproses…</> : <>Selesaikan Pendaftaran <ArrowRight size={18} /></>}
                    </button>
                    <button type="button" disabled={isSubmittingPayment} onClick={() => { setCurrentStep(2); window.scrollTo({ top: 400, behavior: "smooth" }); }} className="w-full rounded-xl bg-brand-primary px-4 py-3 text-xs font-semibold text-white transition-colors hover:brightness-110 disabled:opacity-50">← Kembali ke Pilihan Paket</button>
                  </div>
                </div>
              </section>
              <div className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"><AlertCircle size={18} className="mt-0.5 shrink-0" /><p>Jangan melakukan pembayaran sebelum melihat instruksi dan nominal pada invoice resmi.</p></div>
              <div className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-xs leading-relaxed text-gray-600"><Lock size={17} className="mt-0.5 shrink-0 text-brand-primary" /><p>Data identitas dan dokumen Anda digunakan untuk proses pendaftaran yang dipilih.</p></div>
              <div className="rounded-2xl border border-gray-200 bg-white p-4 text-center"><p className="text-xs font-bold text-gray-900">Butuh Bantuan Pengisian / Pembayaran?</p><p className="mt-1 text-[11px] text-gray-500">Hubungi tim melalui halaman kontak.</p><button type="button" onClick={() => navigate("/kontak")} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800"><MessageCircle size={14} /> Hubungi Kami</button></div>
            </aside>
          </div>
        )}
      </main>

      {/* ── FOOTER RESMI (PERSIS DENGAN BRANDING MISYKAT) ── */}
      <Footer />

      {/* ── MODALS (BLACKLIST & DUPLICATE) ── */}
      <Dialog open={confirmation !== null} onOpenChange={(open) => { if (!open && !checkingEligibility) setConfirmation(null); }}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-brand-primary">
              {confirmation === "identity" ? "Periksa Data Jamaah" : "Periksa Pilihan Paket"}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              {confirmation === "identity"
                ? "Pastikan identitas dan kedua dokumen sesuai paspor serta KTP asli sebelum memilih paket."
                : "Pastikan jadwal dan program telah sesuai sebelum melanjutkan ke pembayaran. Mata uang tagihan dapat disesuaikan sebelum pendaftaran dikirim."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 rounded-xl bg-[#FAF8F5] p-4 text-sm">
            {confirmation === "identity" ? <>
              <p><strong>Nama:</strong> {formData.full_name}</p>
              <p><strong>Paspor:</strong> {formData.passport_number}</p>
              <p><strong>Dokumen:</strong> {passportPhoto || reusablePassport ? "Paspor siap" : "Paspor belum ada"} · {ktpPhoto || reusableKtp ? "KTP siap" : "KTP belum ada"}</p>
            </> : <>
              <p><strong>Jadwal:</strong> {isFetchingPaket ? "Memuat jadwal terpilih…" : formatDepartureDate(selectedPaket?.departure_date)}</p>
              <p><strong>Program:</strong> {selectedVariant?.name}</p>
              <p><strong>Tarif tersedia:</strong> {selectedVariant ? catalogPriceText(selectedVariant as unknown as Record<string, unknown>, "price") : "Belum tersedia"}</p>
            </>}
          </div>
          {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={checkingEligibility} onClick={() => setConfirmation(null)} className="min-h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold">Periksa Lagi</button>
            <button type="button" disabled={checkingEligibility} onClick={confirmation === "identity" ? confirmIdentity : () => { setPackageConfirmed(true); setConfirmation(null); setCurrentStep(3); window.scrollTo({ top: 400, behavior: "smooth" }); }} className="min-h-11 rounded-xl bg-brand-primary px-4 text-sm font-bold text-white disabled:opacity-50">{checkingEligibility ? "Memeriksa…" : "Ya, Sudah Sesuai"}</button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={unpaidRegistrationOpen} onOpenChange={setUnpaidRegistrationOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6 text-center">
          <DialogHeader><DialogTitle className="font-serif text-xl text-brand-primary">Ada Pendaftaran Belum Dibayar</DialogTitle>
            <DialogDescription>Paspor ini memiliki tagihan pendaftaran yang belum menerima DP atau pelunasan. Hubungi admin untuk menyelesaikan tagihan tersebut sebelum memilih paket baru.</DialogDescription>
          </DialogHeader>
          {unpaidRegistration && <dl className="space-y-2 rounded-2xl border border-brand-primary/10 bg-brand-bg p-4 text-left text-sm">
            <div><dt className="text-xs text-slate-500">Nomor invoice</dt><dd className="break-all font-bold text-brand-primary">{unpaidRegistration.invoice_number}</dd></div>
            <div><dt className="text-xs text-slate-500">Paket pilihan</dt><dd className="font-semibold text-slate-800">{unpaidRegistration.package_name}</dd></div>
            <div><dt className="text-xs text-slate-500">Status pembayaran</dt><dd className="font-semibold text-amber-700">{unpaidRegistration.payment_status === 'pending' ? 'Belum dibayar' : unpaidRegistration.payment_status}</dd></div>
          </dl>}
          <a href={`https://wa.me/6287824111114?text=${encodeURIComponent(`Halo admin, saya mau konfirmasi pembayaran saya ${unpaidRegistration?.invoice_number || 'nomor invoice belum tersedia'} - ${unpaidRegistration?.package_name || selectedPaket?.name || 'paket Exit Qatar'} - ${unpaidRegistration?.payment_status === 'pending' ? 'Belum dibayar' : unpaidRegistration?.payment_status || 'Belum dibayar'}`)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white"><MessageCircle size={17} /> Hubungi Admin</a>
          <button type="button" onClick={() => { setUnpaidRegistrationOpen(false); navigate("/jadwal-bus"); }} className="min-h-11 rounded-xl border border-gray-200 px-4 text-sm font-bold text-brand-primary">Kembali ke Layanan</button>
        </DialogContent>
      </Dialog>
      <Dialog open={alreadyRegisteredOpen} onOpenChange={setAlreadyRegisteredOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6 text-center">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-brand-primary">Anda Sudah Mendaftar Layanan Ini</DialogTitle>
            <DialogDescription>
              Pendaftaran Exit Qatar Anda sudah dibayar dan disetujui admin. Pendaftaran aktif tidak perlu diulang.
            </DialogDescription>
          </DialogHeader>
          {registeredPackage ? (
            <div className="rounded-2xl border border-brand-primary/10 bg-brand-bg p-4 text-left">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Paket terdaftar</p>
              <p className="mt-1 font-bold text-brand-primary">{registeredPackage.package_name}</p>
              <p className="mt-1 text-sm text-slate-700">
                Keberangkatan: {formatDepartureDate(registeredPackage.departure_date ?? undefined)}
              </p>
            </div>
          ) : (
            <p className="rounded-xl bg-brand-bg p-4 text-sm text-slate-700">
              Untuk melihat rincian paket, periksa kembali tanggal lahir sesuai data pendaftaran atau hubungi admin.
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => { setAlreadyRegisteredOpen(false); navigate("/calculator"); }}
              className="min-h-11 rounded-xl bg-brand-primary px-4 text-sm font-bold text-white">
              Cek Pendaftaran
            </button>
            <button type="button" onClick={() => { setAlreadyRegisteredOpen(false); navigate("/jadwal-bus"); }}
              className="min-h-11 rounded-xl border border-gray-200 px-4 text-sm font-bold text-brand-primary">
              Kembali ke Layanan
            </button>
          </div>
        </DialogContent>
      </Dialog>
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
