import React, { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  Upload,
  FileText,
  Check,
  ShieldCheck,
  Ticket,
  Calendar,
  MapPin,
  Plane,
  Clock,
  Building2,
  User,
  Phone,
  Mail,
  IdCard,
  Camera,
  Info,
  Sparkles,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import PackagePreview from "../../components/guest/PackagePreview";
import { company } from "../../config/company";
import Navbar from "../../components/guest/Navbar";
import Footer from "../../components/guest/Footer";
import { InternationalPhoneInput } from "../../components/guest/PhoneInput";
import { useBookingStore } from "../../stores/bookingStore";
import { publicApi } from "../../services/axios";
import {
  completedVisaOnlyRegistration,
  registerVisaOnly,
  type VisaOnlyRegistrationResult,
} from "../../services/visaOnlyRegistration";
import {
  prepareVisaOnlyRegistration,
  validateVisaFile,
  visaOnlyQuote,
  availableVisaOnlyPackage,
  mergeVisaPassportIdentity,
  visaOnlyFieldStep as fieldStep,
} from "../../utils/visaOnlyRegistration";
import {
  catalogFormErrors,
  catalogPriceText,
} from "../../features/package-catalog/packageCatalog";
import { formatMoney } from "../../utils/currency";
import { registrationRate } from "../../utils/guestPayment";
import { DuplicateDataModal } from "../../components/guest/DuplicateDataModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import type {
  VisaOnlyDraft,
  VisaOnlyVariant,
} from "../../types/visaOnlyRegistration";
import type { Paket } from "../../types/paket";

// ── LABELS UNTUK VALIDASI ───────────────────────────────────────────────────
const labels: Record<string, string> = {
  package: "Paket",
  variant: "Program Visa Only",
  currency: "Mata uang tagihan",
  ktp_number: "Nomor KTP (NIK)",
  include_hotel_aziziyyah: "Hotel Aziziyyah",
  full_name: "Nama lengkap (sesuai paspor)",
  gender: "Jenis kelamin",
  phone: "No. WhatsApp",
  email: "Email",
  place_of_birth: "Tempat lahir",
  date_of_birth: "Tanggal lahir",
  passport_number: "Nomor paspor",
  passport_expiry_date: "Tanggal kedaluwarsa paspor",
  passport_photo: "Foto halaman depan paspor",
  visa_application_date: "Tanggal pengajuan visa",
  visa_flight_departure_at: "Tanggal dan jam keberangkatan",
  flight_timezone: "Zona waktu penerbangan (IANA)",
  flight_number: "Nomor penerbangan",
  flight_origin: "Asal penerbangan",
  flight_destination: "Tujuan penerbangan",
  flight_ticket: "Tiket penerbangan (PDF)",
};

// ── REUSABLE FORM FIELD WRAPPER ─────────────────────────────────────────────
function FormField({
  name,
  label,
  required = false,
  errors,
  icon,
  children,
  helperText,
}: {
  name: string;
  label?: string;
  required?: boolean;
  errors: Record<string, string>;
  icon?: ReactNode;
  children: ReactNode;
  helperText?: string;
}) {
  const displayLabel = label || labels[name] || name;
  const hasError = !!errors[name];

  return (
    <div className="space-y-1.5" id={`field-${name}`}>
      <label
        id={`${name}-label`}
        htmlFor={name}
        className="text-[11px] font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5"
      >
        {icon && <span className="text-gray-400">{icon}</span>}
        <span>{displayLabel}</span>
        {required && <span className="text-brand-primary">*</span>}
      </label>
      {React.isValidElement<Record<string, unknown>>(children) &&
      typeof children.type === "string"
        ? React.cloneElement(children, {
            id: children.type === "div" ? `${name}-group` : name,
            "aria-invalid": hasError || undefined,
            "aria-describedby": hasError ? `${name}-error` : undefined,
            "aria-labelledby": `${name}-label`,
            ...(children.type === "div" ? { role: "group", tabIndex: -1 } : {}),
          })
        : children}
      {hasError ? (
        <p
          id={`${name}-error`}
          role="alert"
          className="text-xs text-rose-600 font-semibold flex items-center gap-1 pt-0.5"
        >
          <AlertCircle size={13} className="shrink-0" />
          <span>{errors[name]}</span>
        </p>
      ) : helperText ? (
        <p className="text-[11px] text-gray-400 font-medium">{helperText}</p>
      ) : null}
    </div>
  );
}

// ── DOCUMENT UPLOAD COMPONENT ───────────────────────────────────────────────
function DocumentUpload({
  name,
  file,
  disabled,
  onFile,
  errors,
}: {
  name: "passport_photo" | "flight_ticket";
  file: File | null;
  disabled: boolean;
  onFile: (file: File) => void;
  errors: Record<string, string>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isPassport = name === "passport_photo";

  return (
    <FormField
      name={name}
      errors={errors}
      required
      icon={isPassport ? <Camera size={14} /> : <FileText size={14} />}
    >
      <div
        className={`border-2 border-dashed rounded-2xl p-5 text-center transition-all ${
          file
            ? "border-emerald-300 bg-emerald-50/30"
            : errors[name]
              ? "border-rose-300 bg-rose-50/30"
              : "border-gray-200 bg-white hover:border-brand-primary/40 hover:bg-brand-primary/[0.02]"
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-2.5">
          {file ? (
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 size={24} />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-full bg-brand-primary/10 text-brand-primary flex items-center justify-center shadow-xs">
              <Upload size={22} />
            </div>
          )}

          {file ? (
            <div className="space-y-0.5 w-full min-w-0 px-2">
              <p
                title={file.name}
                className="text-sm font-bold text-gray-900 truncate max-w-full"
              >
                {file.name}
              </p>
              <p className="text-xs text-emerald-700 font-semibold">
                {(file.size / 1024 / 1024).toFixed(2)} MB • Berkas Terpilih
              </p>
            </div>
          ) : (
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-bold text-gray-800">
                {isPassport
                  ? "Unggah Foto Halaman Depan Paspor"
                  : "Unggah Tiket Pesawat (PDF)"}
              </p>
              <p className="text-[11px] text-gray-500">
                {isPassport
                  ? "Format JPG, JPEG, PNG (Maksimal 5 MB)"
                  : "Format PDF Resmi Maskapai (Maksimal 10 MB)"}
              </p>
            </div>
          )}

          <div className="pt-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-gray-300 hover:border-brand-primary hover:text-brand-primary font-bold text-xs text-gray-700 shadow-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Upload size={13} />
              <span>
                {file
                  ? "Ganti Berkas"
                  : isPassport
                    ? "Pilih Foto"
                    : "Pilih Dokumen PDF"}
              </span>
            </button>
          </div>
        </div>

        <input
          ref={inputRef}
          id={name}
          aria-label={labels[name]}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
          type="file"
          accept={
            isPassport ? "image/jpeg,image/png,image/jpg" : "application/pdf"
          }
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            if (chosen) onFile(chosen);
            event.target.value = "";
          }}
        />
      </div>
    </FormField>
  );
}

// ── INITIAL DRAFT STATE ─────────────────────────────────────────────────────
const emptyDraft = (packageId: number): VisaOnlyDraft => ({
  package: packageId,
  variant: 0,
  currency: "",
  full_name: "",
  gender: "",
  phone: "",
  email: "",
  ktp_number: "",
  passport_number: "",
  place_of_birth: "",
  date_of_birth: "",
  passport_expiry_date: "",
  passport_photo: null,
  flight_ticket: null,
  visa_application_date: "",
  flight_local_departure: "",
  flight_timezone: "Asia/Riyadh",
  flight_number: "",
  flight_origin: "",
  flight_destination: "",
  include_hotel_aziziyyah: false,
});

// ── MAIN ENTRY COMPONENT (HANDLES DIRECT NAVIGATION GRACEFULLY) ─────────────
export default function VisaRegistrationPage() {
  const booking = useBookingStore(state => state.selectedPaket);
  const [params, setParams] = useSearchParams();
  const requested = params.get("package");
  const packageId = requested === null ? booking?.id : Number(requested);
  const navigate = useNavigate();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [result, setResult] = useState<{ id: number; attempt: number; item: Paket | null; error: string | null } | null>(null);
  const validId = Number.isSafeInteger(packageId) && !!packageId && packageId > 0;
  const resolved = result?.id === packageId && result?.attempt === loadAttempt;
  const selected = resolved ? result.item : null;
  const selectedIsVisa = !!selected && selected.package_type === "visa_only" && availableVisaOnlyPackage(selected);
  const isLoadingPackage = validId && !resolved;
  const loadError = validId ? (resolved ? result.error : null) : "Pilih jadwal Visa Only terlebih dahulu dari halaman layanan.";
  useEffect(() => {
    if (!validId || !packageId) return;
    const controller = new AbortController();
    if (useBookingStore.getState().selectedPaket?.id !== packageId) useBookingStore.getState().resetBooking();
    publicApi.get(`/v1/paket/${packageId}/`, { signal: controller.signal })
      .then(response => {
        if (controller.signal.aborted) return;
        const item = response.data?.data ?? response.data;
        if (item?.id !== packageId || item.package_type !== "visa_only" || !availableVisaOnlyPackage(item))
          throw Error("Jadwal Visa Only tidak tersedia.");
        if (useBookingStore.getState().selectedPaket?.id !== item.id) useBookingStore.getState().setSelectedPaket(item);
        setResult({ id: packageId, attempt: loadAttempt, item, error: null });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ id: packageId, attempt: loadAttempt, item: null, error: "Jadwal Visa Only terpilih tidak dapat dimuat atau sudah ditutup. Coba lagi atau pilih jadwal lain." });
      });
    return () => controller.abort();
  }, [packageId, loadAttempt, validId]);
  useEffect(() => {
    if (requested === null && packageId) {
      setParams(previous => { const next = new URLSearchParams(previous); next.set("package", String(packageId)); return next; }, { replace: true });
    }
  }, [packageId, requested, setParams]);

  if (isLoadingPackage && !selectedIsVisa) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex flex-col font-sans">
        <Navbar activeKey="jadwal-bus" />
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center space-y-3">
            <Loader2
              className="animate-spin mx-auto text-brand-primary"
              size={36}
            />
            <p className="text-sm font-bold text-gray-700">
              Memuat Formulir Visa Only...
            </p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!selectedIsVisa || !selected) {
    return (
      <div className="min-h-[100dvh] bg-brand-bg flex flex-col font-sans">
        <Navbar activeKey="jadwal-bus" />
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-gray-200/80 shadow-xl text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-brand-primary flex items-center justify-center mx-auto">
              <AlertCircle size={28} />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-serif font-bold text-gray-900">
                Pilih Layanan Visa Only
              </h1>
              <p className="text-sm text-gray-600 leading-relaxed">
                {loadError ||
                  "Silakan pilih paket Visa Only terlebih dahulu dari halaman jadwal resmi kami."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoadAttempt((value) => value + 1);
              }}
              className="text-sm font-bold text-brand-primary underline"
            >
              Coba Muat Ulang
            </button>
            <button
              type="button"
              onClick={() => navigate("/jadwal-bus?tab=visa_only")}
              className="w-full bg-brand-primary hover:bg-[#72112e] text-white py-3.5 rounded-2xl font-bold text-sm transition-all shadow-md active:scale-95 cursor-pointer"
            >
              Lihat Pilihan Jadwal & Layanan
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return <VisaRegistrationForm key={selected.id} selected={selected} />;
}

// ── FORM LOGIC & UI BODY ────────────────────────────────────────────────────
function VisaRegistrationForm({ selected }: { selected: Paket }) {
  const navigate = useNavigate();
  const [pkg, setPkg] = useState<Paket | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Stepper state
  const [step, setStep] = useState(1);
  const [query, setQuery] = useSearchParams();
  const [draftData, setDraft] = useState(() => emptyDraft(selected.id));
  // Public selections follow navigation; identity and files stay in memory only.
  const draft: VisaOnlyDraft = {
    ...draftData,
    variant: query.has("variant") ? Number(query.get("variant")) || 0 : draftData.variant,
    currency: query.get("currency") === "IDR" ? "IDR" : query.get("currency") === "SAR" ? "SAR" : "",
    include_hotel_aziziyyah: query.get("hotel") === "true",
  };
  const [agreed, setAgreed] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState<VisaOnlyRegistrationResult | null>(
    () => completedVisaOnlyRegistration(selected.id),
  );
  const [uncertain, setUncertain] = useState(false);
  const saving = useRef(false);
  const active = useRef(true);
  const errorSummary = useRef<HTMLDivElement>(null);

  // Status pengecekan paspor di database & autofill
  const [isCheckingPassport, setIsCheckingPassport] = useState(false);
  const [passportLookupStatus, setPassportLookupStatus] = useState<
    "idle" | "found" | "not_found" | "error"
  >("idle");
  const [passportLookupMsg, setPassportLookupMsg] = useState<string>("");
  const passportLookup = useRef<AbortController | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Duplicate data modal state
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateMsg, setDuplicateMsg] = useState("");
  const [duplicateField, setDuplicateField] = useState("");

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      passportLookup.current?.abort();
    };
  }, []);

  // Fetch detail paket & variants
  useEffect(() => {
    const controller = new AbortController();
    setCatalogError("");
    setPkg(null);

    publicApi
      .get(`/v1/paket/${selected.id}/`, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const data = response.data?.data ?? response.data;
        if (data?.id !== selected.id || !Array.isArray(data.variants)) {
          throw Error("Katalog tidak valid.");
        }
        if (
          data.package_type !== "visa_only" ||
          !availableVisaOnlyPackage(data)
        ) {
          setCatalogError(
            "Pendaftaran layanan ini sudah ditutup atau bukan paket Visa Only. Pilih layanan yang tersedia.",
          );
          return;
        }
        setPkg(data);
        const available = (data.variants as VisaOnlyVariant[]).filter(
          (item) =>
            item.variant_type === "visa_only" &&
            item.is_active &&
            item.package === data.id &&
            [9, 12, 16, 30, 60, 90].includes(item.duration_days ?? 0),
        );
        if (!available.length) {
          setCatalogError(
            "Belum ada program Visa Only aktif dengan durasi yang valid pada layanan ini. Silakan pilih layanan lain atau hubungi operator.",
          );
        }
        setDraft((current) => ({
          ...current,
          variant: available.some((item) => item.id === current.variant)
            ? current.variant
            : (available[0]?.id ?? 0),
        }));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCatalogError("Gagal memuat program Visa Only. Silakan coba lagi.");
        }
      });

    return () => controller.abort();
  }, [selected.id, attempt]);

  const variants =
    (pkg?.variants as VisaOnlyVariant[] | undefined)?.filter(
      (item) =>
        item.variant_type === "visa_only" &&
        item.is_active &&
        item.package === pkg?.id &&
        [9, 12, 16, 30, 60, 90].includes(item.duration_days ?? 0),
    ) ?? [];
  const variant = variants.find((item) => item.id === draft.variant) ?? null;
  useEffect(() => {
    if (!query.has("variant") && variant) {
      setQuery(previous => {
        if (previous.has("variant")) return previous;
        const next = new URLSearchParams(previous);
        next.set("variant", String(variant.id));
        return next;
      }, { replace: true });
    }
  }, [query, setQuery, variant]);

  // Kalkulasi Quote Biaya
  let quote: ReturnType<typeof visaOnlyQuote> | null = null;
  let quoteError = "";
  try {
    quote = visaOnlyQuote(
      variant,
      draft.currency,
      draft.include_hotel_aziziyyah,
    );
  } catch (e) {
    quoteError = Object.values(catalogFormErrors(e)).join(" ");
  }

  let hotelRate: string | null = null;
  try {
    hotelRate = visaOnlyQuote(variant, draft.currency, true).hotel;
  } catch {
    // Abaikan jika hotel belum tersedia
  }

  // Update Field Handler
  const change = <K extends keyof VisaOnlyDraft>(
    key: K,
    value: VisaOnlyDraft[K],
  ) => {
    if (saving.current) return;
    if (key === "passport_number") {
      passportLookup.current?.abort();
      setIsCheckingPassport(false);
      setPassportLookupStatus("idle");
      setPassportLookupMsg("");
    }
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === "variant" || key === "currency" || key === "include_hotel_aziziyyah") {
      setQuery(previous => {
        const next = new URLSearchParams(previous);
        if (key === "variant") { next.delete("currency"); next.delete("hotel"); }
        const param = key === "include_hotel_aziziyyah" ? "hotel" : key;
        if (value === "" || value === false) next.delete(param); else next.set(param, String(value));
        return next;
      }, { replace: true });
    }
    const errorKey =
      key === "flight_local_departure" ? "visa_flight_departure_at" : key;
    setErrors((current) => {
      const next = { ...current };
      delete next[errorKey];
      return next;
    });
  };

  const showErrors = (next: Record<string, string>) => {
    setErrors(next);
    const first = Object.keys(next).find((key) => key !== "form");
    if (first) setStep(fieldStep(first));
    requestAnimationFrame(() => errorSummary.current?.focus());
  };

  // Upload berkas handler
  async function chooseFile(
    name: "passport_photo" | "flight_ticket",
    file: File,
  ) {
    if (saving.current) return;
    try {
      await validateVisaFile(file, name);
      if (active.current && !saving.current) change(name, file);
    } catch (failure) {
      if (active.current) {
        setErrors((current) => ({ ...current, ...catalogFormErrors(failure) }));
      }
    }
  }

  // ── PASSPORT LOOKUP DI DATABASE (AUTOFILL IDENTITAS) ───────────────────────
  const handleCheckPassport = async (passportNo?: string) => {
    const rawNo = passportNo !== undefined ? passportNo : draft.passport_number;
    const cleanNo = rawNo.replace(/\s+/g, "").toUpperCase();

    if (!cleanNo || cleanNo.length < 5) {
      setPassportLookupStatus("idle");
      setPassportLookupMsg("");
      return;
    }

    passportLookup.current?.abort();
    const controller = new AbortController();
    passportLookup.current = controller;
    const snapshot = { ...draftRef.current };
    const isCurrent = () =>
      active.current &&
      !controller.signal.aborted &&
      draftRef.current.passport_number.replace(/\s+/g, "").toUpperCase() ===
        cleanNo;
    setIsCheckingPassport(true);
    setPassportLookupStatus("idle");
    setPassportLookupMsg("");
    try {
      const response = await publicApi.post(
        "/v1/guest/jamaah-detail/",
        {
          passport_number: cleanNo,
        },
        { signal: controller.signal },
      );
      if (!isCurrent()) return;
      const found: unknown = response.data?.data;
      if (
        !found ||
        typeof found !== "object" ||
        !("passport_number" in found) ||
        found.passport_number !== cleanNo
      ) {
        throw Error("Respons pengecekan paspor tidak valid.");
      }
      setDraft((previous) =>
        mergeVisaPassportIdentity(
          previous,
          snapshot,
          found as Record<string, unknown>,
        ),
      );
      setPassportLookupStatus("found");
      setPassportLookupMsg(
        "Data ditemukan. Isian yang masih kosong telah dilengkapi; periksa kembali sesuai paspor Anda.",
      );
    } catch (failure: unknown) {
      if (!isCurrent()) return;
      const status = (failure as { response?: { status?: number } })?.response
        ?.status;
      setPassportLookupStatus(status === 404 ? "not_found" : "error");
      setPassportLookupMsg(
        status === 404
          ? "Paspor belum terdaftar. Silakan isi data diri secara manual."
          : "Pengecekan paspor belum berhasil. Anda tetap dapat mengisi data diri secara manual atau mencoba lagi.",
      );
    } finally {
      if (passportLookup.current === controller && active.current)
        setIsCheckingPassport(false);
    }
  };
  // ── SUBMISSION HANDLER ────────────────────────────────────────────────────
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving.current || !pkg || uncertain) return;
    saving.current = true;
    setPending(true);
    setErrors({});

    const version = useBookingStore.getState().bookingVersion;
    const current = () =>
      active.current && version === useBookingStore.getState().bookingVersion;

    try {
      if (!agreed) {
        showErrors({ form: "Setujui syarat dan ketentuan terlebih dahulu." });
        return;
      }

      let request;
      try {
        request = await prepareVisaOnlyRegistration(draft, pkg, variant);
      } catch (failure) {
        const all = catalogFormErrors(failure);
        const relevant = Object.fromEntries(
          Object.entries(all).filter(([key]) => fieldStep(key) <= step),
        );
        if (Object.keys(relevant).length) {
          showErrors(relevant);
          return;
        }
        if (step === 3) {
          showErrors(all);
          return;
        }
      }

      if (!current()) return;

      // Navigasi tahapan berikutnya
      if (step < 3) {
        setStep(step + 1);
        window.scrollTo({ top: 350, behavior: "smooth" });
        return;
      }

      if (!request) return;

      // Eksekusi Pendaftaran ke Server
      const result = await registerVisaOnly(request);
      if (result && active.current) {
        setCompleted(result);
        toast.success("Pendaftaran Visa Only berhasil disimpan!");
        navigate(result.paymentPath);
      }
    } catch (failure: unknown) {
      if (current()) {
        const errorData = isAxiosError<Record<string, unknown>>(failure)
          ? failure.response?.data
          : undefined;
        const msg =
          errorData?.message ||
          errorData?.detail ||
          (failure instanceof Error ? failure.message : "");

        // Deteksi jika terjadi duplikasi NIK atau Paspor
        if (
          typeof msg === "string" &&
          (msg.toLowerCase().includes("sudah terdaftar") ||
            msg.toLowerCase().includes("duplicate") ||
            msg.toLowerCase().includes("already registered"))
        ) {
          const field = msg.toLowerCase().includes("nik")
            ? "NIK"
            : msg.toLowerCase().includes("paspor")
              ? "Nomor Paspor"
              : "Data Identitas";
          setDuplicateField(field);
          setDuplicateMsg(msg);
          setDuplicateModalOpen(true);
        }

        const next =
          isAxiosError(failure) && !failure.response
            ? {
                form: "Koneksi terputus atau respons belum diterima. Isian Anda tetap tersimpan di halaman ini. Hubungi operator untuk memastikan pendaftaran sebelum mengirim ulang.",
              }
            : catalogFormErrors(failure);
        if (
          failure instanceof Error &&
          failure.message.startsWith("Respons pendaftaran tidak lengkap")
        ) {
          setUncertain(true);
        }
        if (isAxiosError(failure) && !failure.response) setUncertain(true);
        showErrors(next);
      }
    } finally {
      saving.current = false;
      if (active.current) setPending(false);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-brand-bg text-slate-800 flex flex-col font-sans overflow-x-hidden selection:bg-brand-primary selection:text-white">
      {/* ── 1. NAVBAR RESMI ── */}
      <Navbar activeKey="jadwal-bus" />

      {/* ── 2. HERO SECTION ELEGAN (KONSISTEN DENGAN REGISTER & LANDING PAGE) ── */}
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
              className="w-full h-32 sm:h-44 md:h-56 lg:h-64 object-fill object-top select-none pointer-events-none opacity-85 mix-blend-multiply"
            />
          </div>

          {/* Subtle dimming overlay & brand tint */}
          <div className="absolute inset-0 bg-black/35 pointer-events-none z-[2]" />
          <div className="absolute inset-0 bg-brand-primary/20 mix-blend-multiply pointer-events-none z-[3]" />

          {/* Soft Bottom Transition Fade ke bg-brand-bg */}
          <div className="absolute bottom-0 left-0 right-0 h-32 sm:h-44 bg-gradient-to-t from-brand-bg via-brand-bg/85 via-40% to-transparent pointer-events-none z-[4]" />
        </div>

        {/* Hero Content Container (Standard width 1280px) */}
        <div className="max-w-[1280px] w-full mx-auto px-5 sm:px-8 lg:px-12 relative z-10 py-4 sm:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Kolom Kiri: Badge, Heading, Subtitle */}
            <div className="lg:col-span-7 text-left space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[11px] sm:text-xs font-semibold tracking-wider uppercase shadow-sm">
                <div className="w-4 h-4 rounded-full bg-white/25 flex items-center justify-center text-white">
                  <Check size={11} strokeWidth={3} />
                </div>
                <span>PORTAL REGISTRASI RESMI • E-VISA TRANSIT</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[54px] font-serif font-bold text-white tracking-tight leading-[1.14] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
                Pendaftaran Visa Only
              </h1>

              <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-xl font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                Layanan pengurusan e-visa transit Qatar mandiri yang legal,
                cepat, dan transparan bersama MisyKat Group.
              </p>
            </div>

            {/* Kolom Kanan: Card Paket Terpilih */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[440px] sm:max-w-[460px] bg-brand-primary border border-white/15 rounded-[28px] p-6 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.45)] text-white backdrop-blur-md relative overflow-hidden">
                {/* Header Card */}
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wider text-white uppercase">
                    <Ticket size={13} className="text-white/80" />
                    <span>LAYANAN TERPILIH</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/jadwal-bus?tab=visa_only")}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Ganti Layanan</span>
                    <ChevronDown size={14} />
                  </button>
                </div>

                {/* Package Name & Sub-Badge */}
                <div className="mt-5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      {selected.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-gradient-down/90 border border-white/15 text-[10px] font-semibold text-white/95 uppercase">
                      Visa Only
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-white/70 mt-1.5 leading-relaxed font-light">
                    {variant?.name || "Program E-Visa Transit Qatar"}
                    {variant?.duration_days
                      ? ` (${variant.duration_days} Hari)`
                      : ""}
                  </p>
                </div>

                {/* Box Detail Fitur */}
                <div className="bg-[#380018]/90 border border-white/10 rounded-2xl p-4 mt-5 space-y-2.5 text-xs sm:text-[13px]">
                  <div className="flex items-center gap-2.5 text-white/90">
                    <ShieldCheck
                      size={15}
                      className="text-brand-gold shrink-0"
                    />
                    <span className="font-medium">
                      All-in Tanpa DP • Wajib Lunas
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-white/90">
                    <Clock size={15} className="text-brand-gold shrink-0" />
                    <span className="font-medium">
                      Pengajuan minimal 120 jam sebelum keberangkatan
                    </span>
                  </div>
                </div>

                {/* Footer Card: Estimasi Tarif */}
                <div className="border-t border-white/10 mt-5 pt-4 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest">
                      TARIF RESMI
                    </p>
                    <p className="text-xs text-white/80 font-medium mt-0.5">
                      {draft.currency
                        ? `Mata uang: ${draft.currency}`
                        : "Pilih mata uang"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl sm:text-[28px] font-bold text-brand-gold font-serif">
                      {quote
                        ? formatMoney(quote.total, draft.currency || null)
                        : variant
                          ? catalogPriceText(
                              variant as unknown as Record<string, unknown>,
                              "price",
                            )
                          : "—"}
                    </span>
                    <span className="text-xs text-white/70 font-normal ml-1.5">
                      / pengajuan
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. FLOATING STEPPER BAR (KONSISTEN & RESPONSIVE) ── */}
      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-8 lg:px-12 -mt-8 sm:-mt-10 relative z-20">
        <div className="bg-white rounded-2xl sm:rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.06)] border border-gray-100 py-3.5 sm:py-5 px-3 sm:px-10 lg:px-14">
          {/* Desktop & Tablet Stepper */}
          <div className="hidden md:flex items-center justify-between">
            {/* Step 1 */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Kembali ke tahap Paket dan NIK"
              onKeyDown={(event) => {
                if (!pending && (event.key === "Enter" || event.key === " ")) {
                  event.preventDefault();
                  setStep(1);
                }
              }}
              onClick={() => {
                if (pending) return;
                setStep(1);
                window.scrollTo({ top: 350, behavior: "smooth" });
              }}
              className="flex items-center gap-3 sm:gap-3.5 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-all ${
                  step >= 1
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {step > 1 ? <Check size={16} strokeWidth={3} /> : "1"}
              </div>
              <div className="text-left">
                <p className="text-xs sm:text-sm font-bold text-gray-900 leading-tight">
                  1. Paket & NIK
                </p>
                <p
                  className={`text-[11px] font-bold leading-tight mt-0.5 ${
                    step === 1 ? "text-[#B85D00]" : "text-emerald-700"
                  }`}
                >
                  {step === 1 ? "Sedang Diisi" : "Selesai"}
                </p>
              </div>
            </div>

            {/* Connector Line 1 */}
            <div className="flex-1 mx-4 sm:mx-8 lg:mx-12 h-[2px] rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  step >= 2 ? "bg-brand-primary w-full" : "w-0"
                }`}
              />
            </div>

            {/* Step 2 */}
            <div
              role="button"
              tabIndex={!pending && step > 2 ? 0 : -1}
              aria-disabled={pending || step < 3}
              aria-label="Kembali ke tahap Data Diri dan Paspor"
              onKeyDown={(event) => {
                if (
                  !pending &&
                  step > 2 &&
                  (event.key === "Enter" || event.key === " ")
                ) {
                  event.preventDefault();
                  setStep(2);
                }
              }}
              onClick={() => {
                if (!pending && step > 2) {
                  setStep(2);
                  window.scrollTo({ top: 350, behavior: "smooth" });
                }
              }}
              className="flex items-center gap-3 sm:gap-3.5 shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-all ${
                  step >= 2
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {step > 2 ? <Check size={16} strokeWidth={3} /> : "2"}
              </div>
              <div className="text-left">
                <p
                  className={`text-xs sm:text-sm font-bold leading-tight ${
                    step >= 2 ? "text-gray-900" : "text-gray-600"
                  }`}
                >
                  2. Data Diri & Paspor
                </p>
                <p
                  className={`text-[11px] leading-tight mt-0.5 ${
                    step === 2
                      ? "text-[#B85D00] font-bold"
                      : step > 2
                        ? "text-emerald-700 font-bold"
                        : "text-gray-400 font-medium"
                  }`}
                >
                  {step === 2
                    ? "Sedang Diisi"
                    : step > 2
                      ? "Selesai"
                      : "Selanjutnya"}
                </p>
              </div>
            </div>

            {/* Connector Line 2 */}
            <div className="flex-1 mx-4 sm:mx-8 lg:mx-12 h-[2px] rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  step >= 3 ? "bg-brand-primary w-full" : "w-0"
                }`}
              />
            </div>

            {/* Step 3 */}
            <div className="flex items-center gap-3 sm:gap-3.5 shrink-0 cursor-pointer hover:opacity-85 transition-opacity">
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-all ${
                  step >= 3
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                3
              </div>
              <div className="text-left">
                <p
                  className={`text-xs sm:text-sm font-bold leading-tight ${
                    step >= 3 ? "text-gray-900" : "text-gray-600"
                  }`}
                >
                  3. Jadwal & Tiket
                </p>
                <p
                  className={`text-[11px] leading-tight mt-0.5 ${
                    step === 3
                      ? "text-[#B85D00] font-bold"
                      : "text-gray-400 font-medium"
                  }`}
                >
                  {step === 3 ? "Sedang Diisi" : "Selanjutnya"}
                </p>
              </div>
            </div>
          </div>

          {/* Mobile Stepper (Pills row) */}
          <div className="flex md:hidden items-center justify-between gap-1">
            {[
              { num: 1, label: "Paket & NIK" },
              { num: 2, label: "Paspor" },
              { num: 3, label: "Jadwal" },
            ].map((s) => (
              <div
                key={s.num}
                role="button"
                tabIndex={s.num <= step && !pending ? 0 : -1}
                aria-disabled={pending || s.num > step}
                aria-current={step === s.num ? "step" : undefined}
                onKeyDown={(event) => {
                  if (
                    !pending &&
                    s.num <= step &&
                    (event.key === "Enter" || event.key === " ")
                  ) {
                    event.preventDefault();
                    setStep(s.num);
                  }
                }}
                onClick={() => {
                  if (!pending && s.num <= step) setStep(s.num);
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all ${
                  step === s.num
                    ? "bg-brand-primary text-white"
                    : step > s.num
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-gray-400"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                  {step > s.num ? "✓" : s.num}
                </span>
                <span className="truncate">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 4. MAIN FORM LAYOUT ──────────────────────────────────────────────── */}
      <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 relative z-20 mt-8 sm:mt-10 pb-20">
        {pkg && <PackagePreview pkg={pkg} />}
        {/* State: Selesai / Registrasi Berhasil */}
        {completed ? (
          <div className="max-w-2xl mx-auto bg-white border border-gray-200/80 rounded-3xl p-6 sm:p-10 shadow-xl text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 size={36} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-gray-900">
                Pendaftaran Berhasil Diterima!
              </h2>
              <p className="text-sm text-gray-600 max-w-md mx-auto">
                Data permohonan visa Anda telah tercatat pada sistem. Silakan
                lanjutkan ke tahap pembayaran untuk penerbitan e-visa.
              </p>
            </div>

            <div className="bg-brand-bg rounded-2xl p-5 border border-gray-200/60 max-w-md mx-auto text-left space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 font-medium">
                  Nomor Invoice:
                </span>
                <span className="font-mono font-bold text-gray-900">
                  {completed.registration.data.invoice.invoice_number}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 font-medium">
                  Total Tagihan:
                </span>
                <span className="text-base font-bold text-brand-primary font-serif">
                  {formatMoney(
                    completed.registration.data.invoice.total_amount,
                    completed.registration.data.invoice.currency,
                  )}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 font-medium">Status:</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                  Menunggu Pembayaran
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(completed.paymentPath)}
              className="w-full max-w-md mx-auto bg-brand-primary hover:bg-[#72112e] text-white py-4 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/25 transition-all active:scale-95 cursor-pointer"
            >
              <span>Lanjut ke Pembayaran</span>
              <ArrowRight size={18} />
            </button>
          </div>
        ) : catalogError ? (
          <div className="max-w-xl mx-auto bg-white border border-rose-100 rounded-3xl p-8 shadow-lg text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertCircle size={28} />
            </div>
            <p className="text-sm font-semibold text-gray-800">
              {catalogError}
            </p>
            <button
              type="button"
              onClick={() => setAttempt(attempt + 1)}
              className="px-6 py-3 bg-brand-primary text-white rounded-2xl font-bold text-sm hover:bg-[#72112e] transition-all cursor-pointer"
            >
              Coba Muat Ulang
            </button>
          </div>
        ) : !pkg ? (
          <div className="flex items-center justify-center py-20 text-gray-600 gap-2 font-medium">
            <Loader2 className="animate-spin text-brand-primary" size={24} />
            <span>Memuat rincian paket Visa Only...</span>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="space-y-8">
            <fieldset disabled={pending} className="contents">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* KOLOM KIRI (FORM FIELDS): 8 KOLOM */}
                <div className="lg:col-span-8 space-y-6">
                  {/* ── STEP 1: PAKET & IDENTITAS (NIK) ────────────────────────── */}
                  {step === 1 && (
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm space-y-7">
                      <div className="border-b border-gray-100 pb-5">
                        <div className="flex items-center gap-2 text-brand-primary font-bold text-xs uppercase tracking-wider mb-1">
                          <Ticket size={16} />
                          <span>Tahap 1 dari 3</span>
                        </div>
                        <h2 className="text-2xl font-serif font-bold text-gray-900">
                          Pilihan Program & NIK
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">
                          Tentukan program visa, mata uang tagihan, dan
                          identitas NIK Anda.
                        </p>
                      </div>

                      {/* Varian Visa Selection */}
                      <FormField
                        name="variant"
                        label="Pilih Program Visa Only"
                        required
                        errors={errors}
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                          {variants.map((item) => {
                            const isSelected = draft.variant === item.id;
                            return (
                              <label
                                key={item.id}
                                className={`flex flex-col justify-between p-5 rounded-2xl border-2 transition-all cursor-pointer relative ${
                                  isSelected
                                    ? "border-brand-primary bg-brand-primary/[0.03] ring-4 ring-brand-primary/10 shadow-xs"
                                    : "border-gray-200 bg-white hover:border-gray-300"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-bold text-sm text-gray-900 leading-snug">
                                    {item.name}
                                  </span>
                                  <input
                                    type="radio"
                                    aria-label={item.name}
                                    name="variant"
                                    value={item.id}
                                    checked={isSelected}
                                    onChange={() => {
                                      change("variant", item.id);
                                    }}
                                    className="accent-brand-primary mt-1 w-4 h-4 cursor-pointer"
                                  />
                                </div>

                                <div className="mt-3 space-y-2">
                                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                                    {item.duration_days
                                      ? `Masa Tinggal: ${item.duration_days} Hari`
                                      : "Durasi Standar"}
                                  </span>

                                  <div className="pt-1">
                                    <span className="text-base font-serif font-bold text-brand-primary block">
                                      {catalogPriceText(
                                        item as unknown as Record<
                                          string,
                                          unknown
                                        >,
                                        "price",
                                      )}
                                    </span>
                                  </div>

                                  {item.benefits &&
                                    item.benefits.length > 0 && (
                                      <ul className="text-[11px] text-gray-500 space-y-1 pt-1 border-t border-gray-100">
                                        {item.benefits.map((b, i) => (
                                          <li
                                            key={i}
                                            className="flex items-center gap-1.5"
                                          >
                                            <Check
                                              size={11}
                                              className="text-emerald-600 shrink-0"
                                            />
                                            <span>{b}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </FormField>

                      {/* Mata Uang Tagihan (Currency Selector) */}
                      <FormField
                        name="currency"
                        label="Mata Uang Tagihan"
                        required
                        errors={errors}
                        helperText="Pilih mata uang untuk penerbitan invoice resmi Anda."
                      >
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          {(["SAR", "IDR"] as const).map((curr) => {
                            const isSelected = draft.currency === curr;
                            const available = !!registrationRate(variant, curr);
                            return (
                              <button
                                key={curr}
                                type="button"
                                disabled={!available}
                                aria-pressed={isSelected}
                                onClick={() => change("currency", curr)}
                                className={`p-4 rounded-2xl border-2 font-bold text-sm text-left flex items-center justify-between transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                  isSelected
                                    ? "border-brand-primary bg-brand-primary/[0.03] text-brand-primary ring-2 ring-brand-primary/10"
                                    : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                                }`}
                              >
                                <div>
                                  <span className="block font-black text-base">
                                    {curr}
                                  </span>
                                  <span className="text-[11px] font-medium text-gray-500">
                                    {!available
                                      ? "Tarif belum tersedia"
                                      : curr === "SAR"
                                        ? "Riyal Arab Saudi"
                                        : "Rupiah Indonesia"}
                                  </span>
                                </div>
                                <div
                                  className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                                    isSelected
                                      ? "border-brand-primary bg-brand-primary text-white"
                                      : "border-gray-300"
                                  }`}
                                >
                                  {isSelected && (
                                    <Check size={12} strokeWidth={3} />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </FormField>

                      {/* Add-on: Hotel Aziziyyah */}
                      <div className="pt-1">
                        <label
                          className={`flex items-start gap-4 p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                            draft.include_hotel_aziziyyah
                              ? "border-brand-primary bg-brand-primary/[0.03] ring-2 ring-brand-primary/10"
                              : "border-gray-200 bg-white hover:border-gray-300"
                          }`}
                        >
                          <input
                            id="include_hotel_aziziyyah"
                            type="checkbox"
                            disabled={
                              !hotelRate && !draft.include_hotel_aziziyyah
                            }
                            aria-describedby="hotel-availability"
                            className="mt-1 w-4 h-4 accent-brand-primary cursor-pointer shrink-0"
                            checked={draft.include_hotel_aziziyyah}
                            onChange={(e) =>
                              change(
                                "include_hotel_aziziyyah",
                                e.target.checked,
                              )
                            }
                          />
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Building2
                                size={16}
                                className="text-brand-primary shrink-0"
                              />
                              <span className="font-bold text-sm text-gray-900">
                                Tambahkan Akomodasi Hotel Aziziyyah (Transit
                                Makkah)
                              </span>
                            </div>
                            <p className="text-xs text-gray-500">
                              Fasilitas penginapan nyaman di Aziziyyah sebelum
                              keberangkatan ke Doha.
                            </p>
                            <p
                              id="hotel-availability"
                              className="text-xs font-bold text-brand-primary pt-1"
                            >
                              {hotelRate
                                ? `+ ${formatMoney(hotelRate, draft.currency || null)}`
                                : draft.currency
                                  ? `Tarif Hotel Aziziyyah ${draft.currency} belum tersedia. Pilih tanpa hotel atau mata uang lain.`
                                  : "Pilih mata uang untuk memeriksa ketersediaan hotel."}
                            </p>
                          </div>
                        </label>
                        {errors.include_hotel_aziziyyah && (
                          <p
                            role="alert"
                            className="mt-2 text-xs text-rose-600"
                          >
                            {errors.include_hotel_aziziyyah}
                          </p>
                        )}
                      </div>

                      {/* Input NIK KTP */}
                      <FormField
                        name="ktp_number"
                        label="Nomor KTP (NIK)"
                        required
                        errors={errors}
                        icon={<IdCard size={14} />}
                        helperText="Masukkan 16 digit NIK sesuai e-KTP Republik Indonesia."
                      >
                        <input
                          id="ktp_number"
                          type="text"
                          maxLength={16}
                          inputMode="numeric"
                          placeholder="Contoh: 3201234567890001"
                          value={draft.ktp_number}
                          onChange={(e) =>
                            change(
                              "ktp_number",
                              e.target.value.replace(/\D/g, ""),
                            )
                          }
                          className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all placeholder:text-gray-400"
                        />
                      </FormField>

                      {/* Persetujuan Syarat & Ketentuan */}
                      <div className="bg-brand-bg rounded-2xl p-4.5 border border-gray-200/80 space-y-2">
                        <label className="flex items-start gap-3 cursor-pointer text-xs font-semibold text-gray-700 leading-relaxed">
                          <input
                            type="checkbox"
                            checked={agreed}
                            onChange={(e) => setAgreed(e.target.checked)}
                            className="mt-0.5 w-4 h-4 accent-brand-primary cursor-pointer shrink-0"
                          />
                          <span>
                            Saya menyatakan data yang diisi benar dan menyetujui{" "}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setIsTermsModalOpen(true);
                              }}
                              className="text-brand-primary underline font-bold hover:text-[#72112e]"
                            >
                              Syarat & Ketentuan Layanan Visa
                            </button>{" "}
                            yang berlaku di {company.brand}. <Link to="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="text-brand-primary underline">Kebijakan Privasi</Link> dan <Link to="/kebijakan-pembatalan" target="_blank" rel="noopener noreferrer" className="text-brand-primary underline">Kebijakan Pembatalan</Link>.
                          </span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* ── STEP 2: DATA DIRI & PASPOR ─────────────────────────────── */}
                  {step === 2 && (
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm space-y-7">
                      <div className="border-b border-gray-100 pb-5">
                        <div className="flex items-center gap-2 text-brand-primary font-bold text-xs uppercase tracking-wider mb-1">
                          <User size={16} />
                          <span>Tahap 2 dari 3</span>
                        </div>
                        <h2 className="text-2xl font-serif font-bold text-gray-900">
                          Data Diri & Dokumen Paspor
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">
                          Masukkan nomor paspor untuk pengecekan data otomatis
                          dari database.
                        </p>
                      </div>

                      {/* ── CEK NOMOR PASPOR DI DATABASE TERLEBIH DAHULU ── */}
                      <div className="bg-brand-primary/[0.03] border-2 border-brand-primary/20 rounded-2xl p-4 sm:p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="passport_number"
                            className="text-xs font-black text-brand-primary uppercase tracking-wider flex items-center gap-1.5"
                          >
                            <Camera size={14} />
                            <span>
                              Nomor Paspor (Kunci Pengecekan Database) *
                            </span>
                          </label>
                          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                            Prioritas Utama
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <input
                              id="passport_number"
                              type="text"
                              maxLength={20}
                              aria-invalid={!!errors.passport_number}
                              aria-describedby={
                                errors.passport_number
                                  ? "passport_number-error"
                                  : undefined
                              }
                              placeholder="Contoh: A12345678"
                              value={draft.passport_number}
                              onChange={(e) => {
                                const val = e.target.value.toUpperCase();
                                change("passport_number", val);
                                if (val.length < 5) {
                                  setPassportLookupStatus("idle");
                                  setPassportLookupMsg("");
                                }
                              }}
                              className="w-full bg-white rounded-xl py-3 px-4 text-sm font-bold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all uppercase placeholder:normal-case placeholder:text-gray-400"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={
                              isCheckingPassport ||
                              !draft.passport_number.trim()
                            }
                            onClick={() => handleCheckPassport()}
                            className="px-5 py-3 rounded-xl bg-brand-primary hover:bg-[#72112e] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 cursor-pointer shadow-xs shrink-0"
                          >
                            {isCheckingPassport ? (
                              <>
                                <Loader2 size={14} className="animate-spin" />
                                <span>Memeriksa...</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck size={14} />
                                <span>Cek Database</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Status Pengecekan Paspor */}
                        {passportLookupStatus === "found" && (
                          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                            <CheckCircle2
                              size={16}
                              className="text-emerald-600 shrink-0"
                            />
                            <span>{passportLookupMsg}</span>
                          </div>
                        )}
                        {(passportLookupStatus === "not_found" ||
                          passportLookupStatus === "error") && (
                          <div className="flex items-center gap-2 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                            <Info
                              size={16}
                              className="text-amber-600 shrink-0"
                            />
                            <span>{passportLookupMsg}</span>
                          </div>
                        )}
                        {errors.passport_number && (
                          <p
                            id="passport_number-error"
                            role="alert"
                            className="text-xs font-semibold text-rose-600"
                          >
                            {errors.passport_number}
                          </p>
                        )}
                      </div>

                      {/* Nama Lengkap */}
                      <FormField
                        name="full_name"
                        label="Nama Lengkap (Sesuai Paspor)"
                        required
                        errors={errors}
                        icon={<User size={14} />}
                        helperText="Gunakan ejaan persis seperti yang tercetak pada paspor Anda."
                      >
                        <input
                          id="full_name"
                          maxLength={200}
                          type="text"
                          placeholder="Contoh: MUHAMMAD ABDULLAH"
                          value={draft.full_name}
                          onChange={(e) =>
                            change("full_name", e.target.value.toUpperCase())
                          }
                          className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all uppercase placeholder:normal-case placeholder:text-gray-400"
                        />
                      </FormField>

                      {/* Jenis Kelamin */}
                      <FormField
                        name="gender"
                        label="Jenis Kelamin"
                        required
                        errors={errors}
                      >
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          {[
                            { val: "male", label: "Laki-laki" },
                            { val: "female", label: "Perempuan" },
                          ].map((g) => {
                            const isSelected = draft.gender === g.val;
                            return (
                              <button
                                key={g.val}
                                type="button"
                                onClick={() => change("gender", g.val)}
                                className={`p-4 rounded-2xl border-2 font-bold text-sm flex items-center justify-between transition-all cursor-pointer ${
                                  isSelected
                                    ? "border-brand-primary bg-brand-primary/[0.03] text-brand-primary ring-2 ring-brand-primary/10"
                                    : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                                }`}
                              >
                                <span>{g.label}</span>
                                <div
                                  className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                                    isSelected
                                      ? "border-brand-primary bg-brand-primary text-white"
                                      : "border-gray-300"
                                  }`}
                                >
                                  {isSelected && (
                                    <Check size={12} strokeWidth={3} />
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </FormField>

                      {/* Tempat & Tanggal Lahir */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          name="place_of_birth"
                          label="Tempat Lahir"
                          required
                          errors={errors}
                          icon={<MapPin size={14} />}
                        >
                          <input
                            id="place_of_birth"
                            maxLength={100}
                            type="text"
                            placeholder="Kota kelahiran"
                            value={draft.place_of_birth}
                            onChange={(e) =>
                              change("place_of_birth", e.target.value)
                            }
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                          />
                        </FormField>

                        <FormField
                          name="date_of_birth"
                          label="Tanggal Lahir"
                          required
                          errors={errors}
                          icon={<Calendar size={14} />}
                          helperText="Batas usia maksimal pendaftaran 50 tahun."
                        >
                          <input
                            id="date_of_birth"
                            type="date"
                            value={draft.date_of_birth}
                            onChange={(e) =>
                              change("date_of_birth", e.target.value)
                            }
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                          />
                        </FormField>
                      </div>

                      {/* No. WhatsApp & Email */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          name="phone"
                          label="No. WhatsApp Aktif"
                          required
                          errors={errors}
                          icon={<Phone size={14} />}
                          helperText="Update e-visa akan dikirimkan via WhatsApp."
                        >
                          <InternationalPhoneInput
                            id="phone"
                            aria-invalid={!!errors.phone}
                            aria-describedby={
                              errors.phone ? "phone-error" : undefined
                            }
                            value={draft.phone}
                            onChange={(value) => change("phone", value)}
                          />
                        </FormField>

                        <FormField
                          name="email"
                          label="Alamat Email (Opsional)"
                          errors={errors}
                          icon={<Mail size={14} />}
                          helperText="Salinan dokumen e-visa dikirim ke email ini."
                        >
                          <input
                            id="email"
                            maxLength={254}
                            type="email"
                            placeholder="nama@email.com"
                            value={draft.email}
                            onChange={(e) => change("email", e.target.value)}
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all placeholder:text-gray-400"
                          />
                        </FormField>
                      </div>

                      {/* Tanggal Kedaluwarsa Paspor */}
                      <FormField
                        name="passport_expiry_date"
                        label="Tanggal Kedaluwarsa Paspor"
                        required
                        errors={errors}
                        icon={<Calendar size={14} />}
                        helperText="Paspor harus aktif minimal saat tanggal penerbangan."
                      >
                        <input
                          id="passport_expiry_date"
                          type="date"
                          value={draft.passport_expiry_date}
                          onChange={(e) =>
                            change("passport_expiry_date", e.target.value)
                          }
                          className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                        />
                      </FormField>

                      {/* Upload Foto Paspor */}
                      <DocumentUpload
                        name="passport_photo"
                        file={draft.passport_photo}
                        disabled={pending}
                        onFile={(file) =>
                          void chooseFile("passport_photo", file)
                        }
                        errors={errors}
                      />
                    </div>
                  )}

                  {/* ── STEP 3: JADWAL & TIKET PENERBANGAN ──────────────────────── */}
                  {step === 3 && (
                    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200/80 shadow-sm space-y-7">
                      <div className="border-b border-gray-100 pb-5">
                        <div className="flex items-center gap-2 text-brand-primary font-bold text-xs uppercase tracking-wider mb-1">
                          <Plane size={16} />
                          <span>Tahap 3 dari 3</span>
                        </div>
                        <h2 className="text-2xl font-serif font-bold text-gray-900">
                          Jadwal & Tiket Penerbangan
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">
                          Pastikan waktu pengajuan visa minimal 120 jam sebelum
                          jam keberangkatan.
                        </p>
                      </div>

                      {/* Alert Peringatan 120 Jam */}
                      <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4.5 flex items-start gap-3 text-xs text-amber-900 leading-relaxed">
                        <Clock
                          size={18}
                          className="text-amber-700 shrink-0 mt-0.5"
                        />
                        <div>
                          <p className="font-bold">
                            Ketentuan Durasi Pengajuan Visa Transit Qatar
                          </p>
                          <p className="mt-0.5 text-amber-800">
                            Sistem imigrasi memerlukan pengajuan minimal 120 jam
                            penuh sebelum waktu keberangkatan pesawat Anda.
                          </p>
                        </div>
                      </div>

                      {/* Zona Waktu Penerbangan */}
                      <FormField
                        name="flight_timezone"
                        label="Zona Waktu Penerbangan (IANA)"
                        required
                        errors={errors}
                        icon={<Clock size={14} />}
                        helperText="Pilih zona waktu sesuai titik keberangkatan pesawat Anda."
                      >
                        <div className="space-y-2">
                          <input
                            id="flight_timezone"
                            type="text"
                            value={draft.flight_timezone}
                            onChange={(e) =>
                              change("flight_timezone", e.target.value)
                            }
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all font-mono"
                          />
                          {/* Quick select pills */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {[
                              {
                                label: "Saudi (Asia/Riyadh)",
                                val: "Asia/Riyadh",
                              },
                              {
                                label: "WIB (Asia/Jakarta)",
                                val: "Asia/Jakarta",
                              },
                              {
                                label: "WITA (Asia/Makassar)",
                                val: "Asia/Makassar",
                              },
                              {
                                label: "WIT (Asia/Jayapura)",
                                val: "Asia/Jayapura",
                              },
                            ].map((tz) => (
                              <button
                                key={tz.val}
                                type="button"
                                onClick={() =>
                                  change("flight_timezone", tz.val)
                                }
                                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                                  draft.flight_timezone === tz.val
                                    ? "bg-brand-primary text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                              >
                                {tz.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </FormField>

                      {/* Tanggal Pengajuan & Tanggal/Jam Keberangkatan */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          name="visa_application_date"
                          label="Tanggal Pengajuan Visa"
                          required
                          errors={errors}
                          icon={<Calendar size={14} />}
                        >
                          <input
                            id="visa_application_date"
                            type="date"
                            value={draft.visa_application_date}
                            onChange={(e) =>
                              change("visa_application_date", e.target.value)
                            }
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                          />
                        </FormField>

                        <FormField
                          name="visa_flight_departure_at"
                          label="Jadwal Keberangkatan Pesawat"
                          required
                          errors={errors}
                          icon={<Plane size={14} />}
                          helperText="Tanggal & jam lokal keberangkatan."
                        >
                          <input
                            id="visa_flight_departure_at"
                            type="datetime-local"
                            value={draft.flight_local_departure}
                            onChange={(e) =>
                              change("flight_local_departure", e.target.value)
                            }
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                          />
                        </FormField>
                      </div>

                      {/* Nomor Penerbangan */}
                      <FormField
                        name="flight_number"
                        label="Nomor Penerbangan"
                        required
                        errors={errors}
                        icon={<Plane size={14} />}
                        helperText="Contoh: QR959, GA980, SV816"
                      >
                        <input
                          id="flight_number"
                          type="text"
                          maxLength={30}
                          placeholder="Contoh: QR959"
                          value={draft.flight_number}
                          onChange={(e) =>
                            change(
                              "flight_number",
                              e.target.value.toUpperCase(),
                            )
                          }
                          className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all uppercase placeholder:normal-case placeholder:text-gray-400"
                        />
                      </FormField>

                      {/* Asal & Tujuan Penerbangan */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          name="flight_origin"
                          label="Bandara / Kota Asal"
                          required
                          errors={errors}
                          icon={<MapPin size={14} />}
                        >
                          <input
                            id="flight_origin"
                            type="text"
                            maxLength={100}
                            placeholder="Contoh: CGK — Jakarta"
                            value={draft.flight_origin}
                            onChange={(e) =>
                              change("flight_origin", e.target.value)
                            }
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                          />
                        </FormField>

                        <FormField
                          name="flight_destination"
                          label="Bandara / Kota Tujuan"
                          required
                          errors={errors}
                          icon={<MapPin size={14} />}
                        >
                          <input
                            id="flight_destination"
                            type="text"
                            maxLength={100}
                            placeholder="Contoh: JED — Jeddah"
                            value={draft.flight_destination}
                            onChange={(e) =>
                              change("flight_destination", e.target.value)
                            }
                            className="w-full bg-white rounded-2xl py-3.5 px-4 text-sm font-semibold text-gray-900 border border-gray-200 focus:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 transition-all"
                          />
                        </FormField>
                      </div>

                      {/* Upload Tiket Pesawat PDF */}
                      <DocumentUpload
                        name="flight_ticket"
                        file={draft.flight_ticket}
                        disabled={pending}
                        onFile={(file) =>
                          void chooseFile("flight_ticket", file)
                        }
                        errors={errors}
                      />

                      {/* Card Review Ringkasan Calon Jamaah */}
                      <div className="bg-brand-bg rounded-2xl p-5 border border-gray-200/80 space-y-3">
                        <div className="flex items-center gap-2 text-brand-primary font-bold text-xs uppercase tracking-wider">
                          <Sparkles size={14} />
                          <span>Ringkasan Permohonan Visa</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-700">
                          <div>
                            <span className="text-gray-400 block">
                              Nama Jamaah:
                            </span>
                            <span className="font-bold text-gray-900">
                              {draft.full_name || "—"}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 block">
                              Nomor Paspor:
                            </span>
                            <span className="font-bold text-gray-900 font-mono">
                              {draft.passport_number || "—"}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 block">
                              Rute Penerbangan:
                            </span>
                            <span className="font-semibold text-gray-800">
                              {(draft.flight_origin || "Asal") +
                                " → " +
                                (draft.flight_destination || "Tujuan")}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 block">
                              Nomor Penerbangan:
                            </span>
                            <span className="font-semibold text-gray-800">
                              {draft.flight_number || "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── ERROR SUMMARY NOTIFICATION CARD ───────────────────────── */}
                  {Object.keys(errors).length > 0 && (
                    <div
                      ref={errorSummary}
                      tabIndex={-1}
                      role="alert"
                      className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-xs text-rose-800 focus:outline-none space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-center gap-2 font-bold text-sm text-rose-900">
                        <AlertCircle
                          size={18}
                          className="text-rose-600 shrink-0"
                        />
                        <span>Mohon Periksa Isian Formulir</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-1 font-medium">
                        {Object.entries(errors).map(([key, msg]) => (
                          <li key={key}>
                            {labels[key] ? (
                              <button
                                type="button"
                                className="text-left underline font-bold hover:text-rose-950"
                                onClick={() => {
                                  setStep(fieldStep(key));
                                  requestAnimationFrame(() =>
                                    (
                                      document.getElementById(key) ??
                                      document.getElementById(`${key}-group`)
                                    )?.focus(),
                                  );
                                }}
                              >
                                {labels[key]}
                              </button>
                            ) : null}
                            {labels[key] ? ": " : ""}
                            {msg}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* ── NAVIGATION ACTION BUTTONS ──────────────────────────────── */}
                  <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                    {step > 1 && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          setStep(step - 1);
                          window.scrollTo({ top: 350, behavior: "smooth" });
                        }}
                        className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white border border-gray-200 hover:bg-gray-50 font-bold text-sm text-gray-700 flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs order-2 sm:order-1"
                      >
                        <ChevronLeft size={16} />
                        <span>Kembali</span>
                      </button>
                    )}

                    <button
                      type="submit"
                      disabled={
                        pending ||
                        uncertain ||
                        (step === 1 && (!agreed || !quote)) ||
                        (step === 3 && !quote)
                      }
                      className="w-full sm:flex-1 bg-brand-primary hover:bg-[#72112e] text-white py-4 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all shadow-lg shadow-brand-primary/20 active:scale-[0.99] disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none cursor-pointer order-1 sm:order-2"
                    >
                      {pending ? (
                        <>
                          <Loader2 className="animate-spin" size={18} />
                          <span>Memproses Pendaftaran...</span>
                        </>
                      ) : step === 3 ? (
                        <>
                          <span>Selesaikan & Terbitkan Invoice</span>
                          <CheckCircle2 size={18} />
                        </>
                      ) : (
                        <>
                          <span>Lanjutkan ke Tahap {step + 1}</span>
                          <ChevronRight size={18} />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* KOLOM KANAN (STICKY SUMMARY CARD): 4 KOLOM */}
                <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                  {/* Ringkasan Biaya Box */}
                  <div className="bg-white rounded-3xl p-6 border border-gray-200/80 shadow-sm space-y-5">
                    <div className="border-b border-gray-100 pb-4">
                      <span className="text-[10px] font-bold text-brand-primary uppercase tracking-widest">
                        RINCIAN BIAYA
                      </span>
                      <h3 className="text-lg font-serif font-bold text-gray-900 mt-0.5">
                        Estimasi Tagihan
                      </h3>
                    </div>

                    {quote ? (
                      <div className="space-y-3.5 text-xs">
                        <div className="flex justify-between items-center text-gray-600">
                          <span>Program Visa Only ({variant?.name})</span>
                          <span className="font-bold text-gray-900 font-mono">
                            {formatMoney(quote.base, draft.currency || null)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center text-gray-600">
                          <span>Akomodasi Hotel Aziziyyah</span>
                          <span className="font-bold text-gray-900 font-mono">
                            {draft.include_hotel_aziziyyah
                              ? formatMoney(quote.hotel, draft.currency || null)
                              : "Tidak Dipilih"}
                          </span>
                        </div>

                        <div className="border-t border-gray-100 pt-3 flex justify-between items-end">
                          <div>
                            <span className="text-gray-500 font-medium block">
                              Estimasi Total:
                            </span>
                            <span className="text-[10px] text-gray-400 font-medium">
                              {draft.currency
                                ? `Mata uang: ${draft.currency}`
                                : "Mata uang belum dipilih"}
                            </span>
                          </div>
                          <span className="text-xl sm:text-2xl font-serif font-bold text-brand-primary">
                            {formatMoney(quote.total, draft.currency || null)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-amber-50 text-amber-800 text-xs font-medium space-y-1">
                        <p className="font-bold">Pilih Varian & Mata Uang</p>
                        <p>
                          {quoteError ||
                            "Silakan lengkapi varian program dan mata uang tagihan untuk melihat tarif."}
                        </p>
                      </div>
                    )}

                    <div className="border-t border-gray-100 pt-4 space-y-2 text-[11px] text-gray-500 leading-relaxed">
                      <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                        <ShieldCheck size={14} className="shrink-0" />
                        <span>Tarif mengikuti varian yang dipilih</span>
                      </div>
                      <p>
                        Pembayaran wajib lunas tanpa sistem DP. Nilai tagihan
                        final diterbitkan resmi melalui invoice sistem.
                      </p>
                    </div>
                  </div>

                  {/* Bantuan CS & Hotline */}
                  <div className="bg-brand-bg rounded-2xl p-5 border border-gray-200/60 text-xs space-y-2">
                    <div className="flex items-center gap-2 font-bold text-gray-800">
                      <HelpCircle size={15} className="text-brand-primary" />
                      <span>Butuh Bantuan Registrasi?</span>
                    </div>
                    <p className="text-gray-500 leading-relaxed">
                      Tim customer support kami siap membantu pengecekan masa
                      aktif paspor dan persyaratan layanan Anda.
                    </p>
                    <div className="pt-1">
                      <a
                        href={company.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-brand-primary font-bold hover:underline"
                      >
                        <Phone size={13} />
                        <span>Hubungi Tim Konsultasi</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </fieldset>
          </form>
        )}
      </main>

      {/* ── 5. MODAL SYARAT & KETENTUAN ──────────────────────────────────────── */}
      <Dialog open={isTermsModalOpen} onOpenChange={setIsTermsModalOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-serif font-bold text-gray-900">
              Syarat & Ketentuan Layanan Visa Only
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Harap membaca dengan seksama sebelum melakukan pendaftaran.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-xs sm:text-sm text-gray-700 leading-relaxed pt-2">
            <div className="space-y-1">
              <h4 className="font-bold text-gray-900">1. Ketentuan Umum</h4>
              <p>
                Layanan Visa Only diperuntukkan bagi jamaah mandiri yang
                membutuhkan e-visa transit Qatar dengan kepastian jadwal
                penerbangan resmi.
              </p>
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-gray-900">
                2. Waktu Pengajuan Minimal 120 Jam
              </h4>
              <p>
                Seluruh berkas dan pendaftaran harus sudah disubmit dan lunas
                minimal 120 jam penuh sebelum waktu keberangkatan pesawat.
              </p>
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-gray-900">
                3. Validitas Dokumen Paspor
              </h4>
              <p>
                Masa berlaku paspor pemohon wajib aktif dan sah minimal hingga
                tanggal penerbangan yang diajukan.
              </p>
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-gray-900">4. Pembayaran Lunas</h4>
              <p>
                Paket Visa Only tidak memberlakukan sistem DP (Down Payment).
                Seluruh tagihan wajib dilunasi setelah invoice diterbitkan.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex justify-end">
            <button
              type="button"
              onClick={() => setIsTermsModalOpen(false)}
              className="px-6 py-2.5 rounded-xl bg-brand-primary text-white font-bold text-xs hover:bg-[#72112e] transition-all cursor-pointer"
            >
              Saya Mengerti
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── 6. MODAL DATA DUPLIKAT ───────────────────────────────────────────── */}
      <DuplicateDataModal
        open={duplicateModalOpen}
        onOpenChange={setDuplicateModalOpen}
        duplicateField={duplicateField}
        message={duplicateMsg}
        jamaahName={draft.full_name}
      />

      {/* ── 7. FOOTER RESMI ─────────────────────────────────────────────────── */}
      <Footer className="mt-auto" />
    </div>
  );
}
