import React, { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ChevronLeft,
  ChevronRight,
  Camera,
  CheckCircle2,
  Loader2,
  AlertCircle,
  CreditCard,
  User,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Upload,
  IdCard,
  Copy,
  ShieldCheck,
  Building2,
  Banknote,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { parseRegistrationError } from "../../utils/registrationError";
import DuplicateDataModal from "../../components/guest/DuplicateDataModal";
import { useGuestSessionStore } from "../../stores/guestSessionStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import usePaymentStore from "../../stores/paymentStore";
import api, { publicApi } from "../../services/axios";
import { InternationalPhoneInput } from "../../components/guest/PhoneInput";
import { OsmAddressAutocomplete } from "../../components/guest/OsmAddressAutocomplete";
import { useBookingStore } from "../../stores/bookingStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { getSarRate, convertIdrToSar } from "../../utils/currency";

// ─── Error mapping backend → pesan UI ────────────────────────────────────────
const mapRegistrationError = (err: any): string => {
  const raw =
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.response?.data?.ktp_number?.[0] ||
    err?.response?.data?.non_field_errors?.[0] ||
    err?.message ||
    "Terjadi kesalahan. Silakan coba lagi.";

  const lower = typeof raw === "string" ? raw.toLowerCase() : "";
  if (lower.includes("ktp") && (lower.includes("already") || lower.includes("terdaftar") || lower.includes("duplicate") || lower.includes("exist")))
    return "NIK ini sudah terdaftar pada paket yang dipilih. Hubungi admin jika Anda merasa ini keliru.";
  if (lower.includes("kuota") || lower.includes("quota") || lower.includes("penuh") || lower.includes("full"))
    return "Kuota paket ini sudah penuh. Silakan pilih paket lain.";
  if (lower.includes("aktif") || lower.includes("active") || lower.includes("not active") || lower.includes("inactive"))
    return "Paket ini sedang tidak aktif. Silakan pilih paket lain.";
  if (lower.includes("bus") && lower.includes("full"))
    return "Bus yang tersedia sudah penuh untuk paket ini.";
  return typeof raw === "string" ? raw : "Terjadi kesalahan. Silakan coba lagi.";
};

// ─── Types ───────────────────────────────────────────────────────────────────
type PaymentMethod = "cash" | "bank_transfer" | "payment_gateway";

// State setelah registrasi berhasil
interface PostRegisterState {
  invoiceNumber: string;
  invoiceId: number;
  paymentOptions?: any[];
  paymentInfo?: any;
}

// State setelah selectPaymentMethod berhasil
interface PaymentSelectResult {
  method: PaymentMethod;
  // QRIS
  qrString?: string;
  paymentHistoryId?: number;
  // VA
  vaNumber?: string;
  vaBank?: string;
  // Manual / Cash
  bankAccounts?: any[];
  instruction?: string;
}

const VisaRegistrationPage: React.FC = () => {
  const navigate = useNavigate();
  const { preCheck, createData, selectPaymentMethod, isLoading } = useJamaahStore();
  const { uploadGenericProof, isLoading: isPaymentLoading } = usePaymentStore();
  const { settings, fetchSettings } = useSettingsStore();

  const sarRate = getSarRate(settings);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // ── PACKAGES STATE ──
  const { selectedPaket } = useBookingStore();

  // ── STEPS ──
  const [currentStep, setCurrentStep] = useState(1);

  // ── POST-REGISTER STATE ──
  const [postRegister, setPostRegister] = useState<PostRegisterState | null>(null);
  const [paymentResult, setPaymentResult] = useState<PaymentSelectResult | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [blacklistModalOpen, setBlacklistModalOpen] = useState(false);
  const [blacklistMsg, setBlacklistMsg] = useState("");
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateMsg, setDuplicateMsg] = useState("");
  const [duplicateField, setDuplicateField] = useState("");

  // ── STEP 1 DATA ──
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [nik, setNik] = useState("");
  const [ktpPhoto, setKtpPhoto] = useState<File | null>(null);
  const [isExtractingKTP, setIsExtractingKTP] = useState(false);

  // ── STEP 2 DATA ──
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
    lat: null as number | null,
    lng: null as number | null,
  });
  const [passportPhoto, setPassportPhoto] = useState<File | null>(null);
  const [passportPhotoEndorse, setPassportPhotoEndorse] = useState<File | null>(null);
  const [flightTicket, setFlightTicket] = useState<File | null>(null);

  // ── STEP 3: PAYMENT SELECTION ──
  const [paymentType, setPaymentType] = useState<"dp" | "full">("dp");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("bank_transfer");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<any | null>(null);

  useEffect(() => {
    if (selectedPaket && selectedPaket.variants && selectedPaket.variants.length > 0 && !selectedVariant) {
      setSelectedVariant(selectedPaket.variants[0]);
    }
  }, [selectedPaket, selectedVariant]);

  useEffect(() => {
    if (selectedPaket) {
      const isDpAvailable = selectedPaket.dp ? parseFloat(selectedPaket.dp.toString()) > 0 : false;
      if (!isDpAvailable) {
        setPaymentType("full");
      }
    }
  }, [selectedPaket]);

  // ── SCREENS ──
  // "form"         → steps 1, 2, 3
  // "payment_view" → tampilkan QR / VA / Cash instruksi
  // "upload_proof" → untuk manual_transfer: upload bukti setelah tahu invoice_number
  // "success"      → pembayaran/pendaftaran selesai
  const [screen, setScreen] = useState<"form" | "payment_view" | "upload_proof" | "success">("form");

  if (!selectedPaket) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-6">
          <AlertCircle size={40} className="text-rose-500" />
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-2">Sesi Habis</h2>
        <p className="text-gray-500 mb-8 leading-relaxed">Silakan pilih kembali layanan Anda.</p>
        <button onClick={() => navigate("/jadwal-bus")} className="w-full max-w-xs bg-[#8B1E3F] text-white py-4 rounded-2xl font-bold">
          Pilih Layanan
        </button>
      </div>
    );
  }

  if (!selectedPaket.is_open) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center p-6 text-center">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-sm border border-rose-100">
           <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
           <h2 className="text-lg font-black text-gray-900 uppercase tracking-tight">Pendaftaran Ditutup</h2>
           <p className="text-sm text-gray-500 mt-2 leading-relaxed">
             Pendaftaran <span className="font-bold text-gray-800">Visa Only</span> untuk layanan ini telah ditutup. Silakan cek layanan lainnya.
           </p>
           <button onClick={() => navigate("/jadwal-bus")} className="mt-6 w-full bg-[#8B1E3F] text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest hover:bg-[#72112e] transition-colors">
             Kembali
           </button>
        </div>
      </div>
    );
  }





  const formatPrice = (value: string | number) => {
    const num = typeof value === "string" ? parseFloat(value) : value;
    if (isNaN(num)) return "Rp 0";
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0
    }).format(num);
  };

  // ── Helpers ──────────────────────────────────────────────────────────────────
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

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const validateStep1 = () => {
    if (!selectedPaket) return "Silakan pilih paket terlebih dahulu.";
    if (!ktpPhoto) return "Foto KTP wajib diunggah.";
    if (!nik || nik.length !== 16) return "Nomor KTP (NIK) harus 16 digit.";
    return null;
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

  const validateStep2 = () => {
    if (!formData.full_name) return "Nama lengkap wajib diisi.";
    if (!formData.gender) return "Jenis kelamin wajib dipilih.";
    if (!formData.phone) return "Nomor WhatsApp wajib diisi.";
    if (!formData.passport_number) return "Nomor paspor wajib diisi.";
    if (!formData.emergency_contact_indonesia) return "Nomor kontak darurat wajib diisi.";
    if (!passportPhoto) return "Foto Paspor wajib diunggah.";
    if (!flightTicket) return "Tiket PP (Penerbangan) wajib diunggah.";
    if (formData.date_of_birth && calculateAge(formData.date_of_birth) > 50) {
      return "Pendaftaran gagal: Batas usia maksimal adalah 50 tahun.";
    }
    return null;
  };

  const fetchBankAccounts = useCallback(async () => {
    setIsLoadingBankAccounts(true);
    try {
      const response = await publicApi.get("/v1/payment/bank-accounts/");
      const data = response.data?.data ?? response.data?.results ?? (Array.isArray(response.data) ? response.data : []);
      setBankAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch bank accounts", err);
    } finally {
      setIsLoadingBankAccounts(false);
    }
  }, []);

  // ── Extract invoice data ─────────────
  const extractInvoiceData = (res: any): { invoiceNumber: string; invoiceId: number } | null => {
    const invoiceNumber =
      res?.data?.invoice_number ||
      res?.data?.invoice?.invoice_number ||
      res?.invoice?.invoice_number ||
      res?.invoice_number ||
      res?.payment_info?.invoice_number;

    const invoiceId =
      res?.data?.invoice_id ||
      res?.data?.invoice?.id ||
      res?.invoice?.id ||
      res?.invoice_id ||
      res?.payment_info?.invoice_id;

    if (invoiceNumber && invoiceId) {
      return { invoiceNumber, invoiceId };
    }
    if (invoiceNumber) {
      return { invoiceNumber, invoiceId: invoiceId || 0 };
    }
    return null;
  };

  // ── Parse response dari selectPaymentMethod ────────────────────────────────
  const parseSelectPaymentResponse = (res: any, method: PaymentMethod): PaymentSelectResult => {
    const data = res?.data ?? res;
    if (method === "payment_gateway") {
      const qrisData = data?.payment_history?.actions?.find((a: any) => a.name === "generate-qr-code");
      if (qrisData?.url) {
        return { method, qrString: qrisData.url, paymentHistoryId: data?.payment_history?.id };
      }
      const vaData = data?.payment_history?.va_numbers?.[0] || data?.va_numbers?.[0];
      if (vaData?.va_number) {
        return { method, vaNumber: vaData.va_number, vaBank: vaData.bank };
      }
    }
    return { method, bankAccounts: data?.bank_accounts, instruction: data?.instruction };
  };

  // ── SUBMIT REGISTRATION ───────────────────────────────────────────
  const handleRegister = async () => {
    if (!selectedPaket || !passportPhoto) return;
    setError(null);

    try {
      // 1. Submit data pendaftaran ke POST /v1/jamaah/
      let regRes;
      try {
        regRes = await createData({
          package_id: selectedPaket.id,
          full_name: formData.full_name,
          ktp_number: nik,
          phone: formData.phone,
          email: formData.email,
          domicile: formData.domicile,
          profession_saudi: formData.profession_saudi,
          passport_photo: passportPhoto,
          passport_photo_endorse: passportPhotoEndorse || undefined,
          ktp_photo: ktpPhoto || undefined,
          flight_ticket: flightTicket || undefined,
          payment_type: "full", // Default, will select actual payment_type on payment page
          gender: formData.gender,
          passport_number: formData.passport_number,

          place_of_birth: formData.place_of_birth || undefined,
          date_of_birth: formData.date_of_birth || undefined,
          social_media_link: formData.social_media_link || undefined,
          emergency_contact_indonesia: formData.emergency_contact_indonesia || undefined,
          service_type: "visa_only",
          variant_id: selectedVariant?.id || undefined,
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
        return;
      }

      if (!regRes) return;

      const invoiceData = extractInvoiceData(regRes);
      if (!invoiceData) {
        setError("Registrasi berhasil, tetapi gagal mendapatkan nomor invoice.");
        return;
      }

      setPostRegister({
        invoiceNumber: invoiceData.invoiceNumber,
        invoiceId: invoiceData.invoiceId,
        paymentInfo: regRes?.data?.payment_info || regRes?.payment_info,
      });

      // Auto-create guest session in-memory before payment redirect
      const createdJamaahId = regRes?.data?.id || regRes?.jamaah?.id || regRes?.id;
      try {
        const matchRes = await useGuestSessionStore.getState().matchNik(nik);
        if (matchRes.success) {
          const targetId = createdJamaahId || matchRes.registrations?.[0]?.id;
          if (targetId) {
            await useGuestSessionStore.getState().selectRegistration(targetId);
          }
        }
      } catch (e) {
        console.warn("Could not auto-start guest session", e);
      }

      navigate(`/package-payment/${invoiceData.invoiceNumber}`, {
        state: {
          paymentInfo: regRes?.data?.payment_info || regRes?.payment_info,
          selectedVariant: selectedVariant
        }
      });
    } catch (err: any) {
      console.error(err);
      setError(mapRegistrationError(err) || "Pendaftaran gagal. Silakan coba lagi.");
    }
  };

  // ── UPLOAD BUKTI TRANSFER ─────────────────────────────────────────────────
  const handleUploadProof = async (invoiceNumber?: string) => {
    const invNum = invoiceNumber || postRegister?.invoiceNumber;
    if (!invNum || !transferProof) return;

    const uploadRes = await uploadGenericProof({
      invoice_number: invNum,
      payment_type: paymentType,
      payment_method: "bank_transfer",
      photo: transferProof,
    });

    if (uploadRes) {
      setScreen("success");
    } else {
      setError("Gagal mengunggah bukti transfer. Silakan coba lagi.");
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: PAYMENT VIEW (QRIS / VA / CASH)
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen === "payment_view" && paymentResult && selectedPaket) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] pb-32">
        <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 z-30 border-b border-gray-50">
          <button onClick={() => setScreen("form")} className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 transition-all active:scale-90">
            <ChevronLeft size={20} />
          </button>
          <div className="text-center">
            <h1 className="text-lg font-black text-gray-900 uppercase tracking-tight">Pembayaran</h1>
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">{selectedPaket.name}</p>
          </div>
          <div className="w-10" />
        </div>

        <div className="max-w-xl mx-auto px-6 mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white rounded-[32px] p-6 border border-gray-100 shadow-sm">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">No. Invoice</p>
            <p className="text-base font-black text-gray-900 font-mono">{postRegister?.invoiceNumber || "—"}</p>
          </div>

          {paymentResult.method === "payment_gateway" && paymentResult.qrString && (
            <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm text-center space-y-6">
              <div>
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Scan QR Code Berikut</p>
                <p className="text-sm text-gray-500">QRIS via Midtrans — berlaku 60 menit</p>
              </div>
              <div className="flex justify-center">
                <div className="p-4 bg-white rounded-2xl border-2 border-[#8A1538]/10 shadow-sm">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(paymentResult.qrString)}`}
                    alt="QR Code Pembayaran"
                    className="w-48 h-48 rounded-xl"
                  />
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                <p className="text-xs font-bold text-amber-700 text-center">
                  Setelah pembayaran berhasil, status akan diperbarui otomatis.
                </p>
              </div>
              <button
                onClick={() => setScreen("success")}
                className="w-full bg-[#8A1538] hover:bg-[#7a1a36] text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest"
              >
                Saya Sudah Bayar
              </button>
            </div>
          )}

          {paymentResult.method === "payment_gateway" && !paymentResult.qrString && paymentResult.vaNumber && (
            <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm space-y-6">
              <div className="text-center">
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Virtual Account</p>
                {paymentResult.vaBank && (
                  <p className="text-sm font-bold text-gray-600 uppercase">{paymentResult.vaBank}</p>
                )}
              </div>
              <div className="bg-gray-50 rounded-2xl p-6 text-center">
                <p className="text-xs text-gray-400 font-bold mb-2">Nomor Virtual Account</p>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl font-black text-gray-900 font-mono tracking-widest">{paymentResult.vaNumber}</span>
                  <button onClick={() => copyToClipboard(paymentResult.vaNumber!)} className="text-[#8A1538]">
                    {isCopied ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Copy size={20} />}
                  </button>
                </div>
              </div>
              <button
                onClick={() => setScreen("success")}
                className="w-full bg-[#8A1538] text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest"
              >
                Saya Sudah Transfer
              </button>
            </div>
          )}

          {paymentResult.method === "payment_gateway" && !paymentResult.qrString && !paymentResult.vaNumber && (
            <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm text-center space-y-4">
              <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto text-orange-500">
                <AlertCircle size={32} />
              </div>
              <h3 className="font-black text-lg text-gray-900">Permintaan Pembayaran Diterima</h3>
              <p className="text-sm text-gray-500">Pembayaran Anda sedang diproses. Admin akan menghubungi Anda melalui WhatsApp.</p>
              <button onClick={() => setScreen("success")} className="w-full bg-[#8A1538] text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest">
                Lanjutkan
              </button>
            </div>
          )}

          {paymentResult.method === "cash" && (
            <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm text-center space-y-6">
              <div className="w-16 h-16 bg-[#8A1538]/10 rounded-full flex items-center justify-center mx-auto">
                <Banknote size={32} className="text-[#8A1538]" />
              </div>
              <h3 className="font-black text-lg text-gray-900">Pembayaran Tunai (Cash)</h3>
              <p className="text-sm text-gray-500 leading-relaxed">
                Silakan lakukan pembayaran secara tunai di kantor kami dengan menyebutkan nomor invoice di atas.
              </p>
              <button onClick={() => setScreen("success")} className="w-full bg-[#8A1538] text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest">
                Selesai & Lihat Invoice
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: UPLOAD PROOF (TRANSFER MANUAL)
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen === "upload_proof" && selectedPaket) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] pb-32">
        <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 z-30 border-b border-gray-50">
          <button onClick={() => setScreen("form")} className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 transition-all active:scale-90">
            <ChevronLeft size={20} />
          </button>
          <div className="text-center">
            <h1 className="text-lg font-black text-gray-900 uppercase tracking-tight">Kirim Bukti</h1>
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">{selectedPaket.name}</p>
          </div>
          <div className="w-10" />
        </div>

        <div className="max-w-xl mx-auto px-6 mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white rounded-[32px] p-6 border border-gray-100 shadow-sm">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">No. Invoice</p>
            <p className="text-base font-black text-gray-900 font-mono">{postRegister?.invoiceNumber || "—"}</p>
          </div>

          <div className="bg-white rounded-[32px] p-6 border border-gray-100 shadow-sm space-y-4">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Rekening Transfer</h3>
            {isLoadingBankAccounts ? (
              <div className="py-4 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin" /> Memuat data rekening...
              </div>
            ) : bankAccounts.length > 0 ? (
              <div className="space-y-3">
                {bankAccounts.map((account: any) => (
                  <div key={account.id} className="bg-white rounded-xl p-3 shadow-sm border border-rose-50">
                    <p className="text-xs text-gray-500 font-bold">{account.display_bank_name || account.bank_name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm font-black text-gray-900 tracking-wider">{account.account_number}</p>
                      <button onClick={() => copyToClipboard(account.account_number)} className="text-[#8A1538]">
                        {isCopied ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      </button>
                    </div>
                    <p className="text-[10px] text-gray-400 uppercase mt-0.5">{account.account_holder_name}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-rose-600">Silakan hubungi admin untuk informasi rekening.</p>
            )}
          </div>

          <div className="space-y-3">
            <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Bukti Transfer</label>
            <div
              className={`relative h-64 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${transferProof ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
              onClick={() => document.getElementById("transfer_proof_upload")?.click()}
            >
              {transferProof ? (
                <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 rounded-full bg-[#8A1538] text-white flex items-center justify-center mb-4 shadow-lg shadow-rose-900/20">
                    <CheckCircle2 size={32} />
                  </div>
                  <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{transferProof.name}</span>
                  <button className="mt-2 text-[10px] font-black text-emerald-600/50 uppercase hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); setTransferProof(null); }}>Ganti Foto</button>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center px-6">
                  <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-[#8A1538] mb-4">
                    <Upload size={28} />
                  </div>
                  <span className="text-[14px] font-black text-gray-900">Ketuk untuk Upload Bukti</span>
                </div>
              )}
              <input id="transfer_proof_upload" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && validateImage(file)) setTransferProof(file);
              }} />
            </div>
          </div>

          {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
            <AlertCircle size={14} /> {error}
          </div>}

          <button
            disabled={!transferProof || isPaymentLoading}
            onClick={() => handleUploadProof()}
            className="w-full bg-[#8A1538] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/20 disabled:bg-gray-200 disabled:shadow-none"
          >
            {isPaymentLoading ? <Loader2 className="animate-spin" /> : <>Kirim Bukti Transfer <ChevronRight size={18} /></>}
          </button>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: SUCCESS
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen === "success") {
    return (
      <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center p-6">
        <div className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl animate-in zoom-in-95 duration-300 relative overflow-hidden">
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shadow-inner">
              <CheckCircle2 size={44} />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-gray-900">Pendaftaran Berhasil!</h3>
              <p className="text-sm text-gray-400 font-medium">Data Visa Anda telah kami terima dan akan segera diproses.</p>
            </div>

            <div className="w-full bg-gray-50 rounded-3xl p-6 space-y-4 text-left border border-gray-100">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Nama</span>
                <span className="text-sm font-bold text-gray-900">{formData.full_name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">NIK</span>
                <span className="text-sm font-bold text-gray-900">{nik}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No. Invoice</span>
                <span className="text-sm font-bold text-[#8A1538] font-mono">{postRegister?.invoiceNumber}</span>
              </div>
            </div>

            <button
              onClick={() => navigate("/")}
              className="w-full bg-[#8A1538] text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: FORM (STEPS 1, 2, 3)
  // ─────────────────────────────────────────────────────────────────────────────

  const renderBenefitText = (text: string) => {
    const regex = /(tiket pesawat|pesawat pp|pesawat)/gi;
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? <span key={i} className="font-extrabold text-gray-900">{part}</span> : part
    );
  };

  return (
    <>
    <div className="min-h-screen bg-[#FDFDFD] pb-32 font-sans selection:bg-[#8A1538] selection:text-white">
      {/* Navbar Header */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 z-30 border-b border-gray-50/80">
        <button
          onClick={() => {
            if (currentStep > 1) {
              setCurrentStep(currentStep - 1);
              window.scrollTo(0, 0);
            } else {
              navigate("/");
            }
          }}
          className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 transition-all active:scale-90"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <h1 className="text-lg font-black text-gray-900 uppercase tracking-tight">Pendaftaran</h1>
          <p className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-widest">Visa Only</p>
        </div>
        <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-xs font-black text-[#8A1538]">
          {currentStep}/3
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-xl mx-auto px-6 mt-8 space-y-8">
        {/* Step Progress Indicators */}
        <div className="flex gap-2">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`h-2 flex-1 rounded-full transition-all duration-500 ${
                step <= currentStep ? "bg-[#8A1538] w-full" : "bg-gray-100"
              }`}
            />
          ))}
        </div>

        {/* STEP 1: PILIH PAKET & VERIFIKASI KTP */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-gray-900">Verifikasi NIK & KTP</h2>
              <p className="text-xs text-gray-400 font-medium leading-relaxed">
                Silakan verifikasi data Anda untuk paket pilihan Anda.
              </p>
            </div>

            {selectedPaket && (
              <div className="bg-[#FDFBF7] border border-[#F5F1EB] rounded-3xl p-5 space-y-3 overflow-hidden">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500 font-semibold">Layanan Visa</span>
                  <span className="text-sm font-black text-[#8A1538]">{selectedPaket.name}</span>
                </div>
                <div className="flex justify-between items-center border-t border-gray-100 pt-3">
                  <span className="text-xs text-gray-500 font-semibold">{selectedVariant ? "Harga Paket" : "Mulai Dari"}</span>
                  <span className="text-sm font-black text-[#8A1538]">{formatPrice(selectedVariant ? selectedVariant.price : (selectedPaket.visa_price || selectedPaket.price))}</span>
                </div>
                {selectedPaket.dp && parseFloat(selectedPaket.dp.toString()) > 0 && (
                  <div className="flex justify-between items-center border-t border-gray-100 pt-3">
                    <span className="text-xs text-gray-500 font-semibold">Minimal Pembayaran DP</span>
                    <span className="text-sm font-black text-gray-900">{formatPrice(selectedPaket.dp)}</span>
                  </div>
                )}
                {selectedPaket.description && (
                  <div className="border-t border-gray-100 pt-4 overflow-hidden">
                    <span className="text-xs text-gray-500 font-semibold block mb-2">Deskripsi Layanan</span>
                    <p className="text-sm text-gray-700 leading-relaxed font-normal break-words whitespace-pre-wrap w-full max-w-full overflow-hidden">{selectedPaket.description}</p>
                  </div>
                )}
                {selectedPaket.terms_and_conditions && (
                  <div className="border-t border-gray-100 pt-4 overflow-hidden w-full max-w-full">
                    <span className="text-xs text-gray-500 font-semibold block mb-2">Syarat & Ketentuan</span>
                    <div className="text-sm text-gray-700 leading-relaxed font-normal whitespace-normal break-words w-full max-w-full [&>p]:mb-2 [&>ul]:list-disc [&>ul]:ml-4 [&>ol]:list-decimal [&>ol]:ml-4 [&_*]:whitespace-normal [&_*]:break-words [&_*]:max-w-full" dangerouslySetInnerHTML={{ __html: selectedPaket.terms_and_conditions }} />
                  </div>
                )}
              </div>
            )}

            {/* Pilihan Program Card */}
            {selectedPaket?.variants && selectedPaket.variants.length > 0 && (
              <div className="space-y-3 mt-2">
                <p className="text-sm font-bold text-gray-900 uppercase tracking-wider">Pilih Program</p>
                <div className="space-y-3">
                  {selectedPaket.variants.map((v: any) => (
                    <div
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      className={`relative overflow-hidden rounded-[20px] border-2 ${selectedVariant?.id === v.id ? 'border-[#8A1538] bg-white ring-4 ring-[#8A1538]/10' : 'border-gray-200 bg-white hover:border-[#8A1538]/40'} p-5 cursor-pointer transition-all shadow-sm`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <span className="inline-block px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold uppercase tracking-wider rounded-md mb-2">{v.variant_type === 'visa_only' ? 'Visa Only' : 'Full Package'}</span>
                          <h4 className="text-lg font-extrabold text-gray-900 leading-tight">{v.name}</h4>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selectedVariant?.id === v.id ? 'border-[#8A1538] bg-[#8A1538]' : 'border-gray-300'}`}>
                          {selectedVariant?.id === v.id && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                        </div>
                      </div>

                      <div className="flex flex-col md:flex-row justify-between gap-4 mt-4 pt-4 border-t border-dashed border-gray-200">
                        <div className="flex-1">
                          {v.benefits && (
                            <ul className="text-sm text-gray-800 space-y-3 font-medium">
                              {(Array.isArray(v.benefits) ? v.benefits : (v.benefits ? String(v.benefits).split('\n') : [])).filter(Boolean).map((benefit: string, idx: number) => {
                                const cleanText = benefit.replace(/^[\s\-\*\•]+/, '').trim();
                                if (!cleanText) return null;
                                return (
                                  <li key={idx} className="flex items-start gap-3">
                                    {cleanText.toLowerCase().includes('tidak') || cleanText.toLowerCase().includes('tanpa') ? (
                                      <div className="mt-0.5 bg-gray-100 rounded-full p-0.5">
                                        <svg className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                      </div>
                                    ) : (
                                      <div className="mt-0.5 bg-green-50 rounded-full p-0.5">
                                        <svg className="w-3.5 h-3.5 text-green-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                      </div>
                                    )}
                                    <span className="leading-snug">{renderBenefitText(cleanText)}</span>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                        <div className="text-left md:text-right flex-shrink-0 bg-gray-50 md:bg-transparent p-3 md:p-0 rounded-xl">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Total Harga</p>
                          <div className="flex flex-col md:items-end gap-1">
                            <p className="text-xl font-black text-[#8A1538]">{formatPrice(v.price)}</p>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80">
                              🇸🇦 SAR {convertIdrToSar(Number(v.price), sarRate).toLocaleString('id-ID')}
                            </span>
                          </div>
                          {v.dp_amount ? (
                            <p className="text-xs text-gray-500 font-bold mt-1.5">
                              Bisa DP: {formatPrice(v.dp_amount)}{" "}
                              <span className="text-amber-700 font-semibold">(SAR {convertIdrToSar(Number(v.dp_amount), sarRate).toLocaleString('id-ID')})</span>
                            </p>
                          ) : (
                            <p className="text-xs text-green-600 font-bold mt-1">Tanpa DP (Lunas)</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Checkbox Persetujuan Syarat & Ketentuan */}
            <div className="flex items-start gap-3 p-5 bg-[#8A1538]/5 border border-[#8A1538]/10 rounded-[28px] mt-4">
              <input
                type="checkbox"
                id="terms_agree"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-1 w-4 h-4 text-[#8A1538] border-gray-200 rounded focus:ring-[#8A1538] cursor-pointer"
              />
              <label htmlFor="terms_agree" className="text-xs text-gray-700 font-bold leading-relaxed cursor-pointer select-none">
                Saya telah membaca, memahami, dan menyetujui semua <span className="text-[#8A1538]">Syarat & Ketentuan</span> yang berlaku untuk pendaftaran ini.
              </label>
            </div>

            {agreedToTerms ? (
              <div className="space-y-6 pt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                {/* Input NIK */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Nomor KTP (NIK)</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-500 group-focus-within:text-[#8A1538] transition-colors">
                      <IdCard size={18} />
                    </div>
                    <input
                      type="text"
                      maxLength={16}
                      placeholder="Masukkan 16 digit NIK Anda"
                      value={nik}
                      onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))}
                      className="w-full bg-white rounded-[24px] py-4 pl-14 pr-6 text-sm font-bold text-gray-900 placeholder:text-gray-450 border border-gray-300 focus:outline-none focus:border-[#8A1538] transition-all"
                    />
                  </div>
                </div>

                {/* Upload KTP */}
                <div className="space-y-2">
                  <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1 flex items-center gap-2">
                    Foto KTP
                  </label>
                  <div
                    className={`relative h-56 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${
                      ktpPhoto ? "border-[#8A1538]/30 bg-amber-50/20 text-[#8A1538]" : "border-gray-300 bg-gray-50 hover:bg-gray-100/50"
                    }`}
                    onClick={() => document.getElementById("ktp_photo_upload")?.click()}
                  >
                    {ktpPhoto ? (
                      <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                        <div className="w-14 h-14 rounded-full bg-[#8A1538] text-white flex items-center justify-center mb-3 shadow-lg shadow-rose-900/20">
                          <CheckCircle2 size={26} />
                        </div>
                        <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{ktpPhoto.name}</span>
                        <button
                          type="button"
                          className="mt-2 px-3.5 py-1.5 bg-[#8A1538] text-white rounded-xl text-[10px] font-bold uppercase min-h-0 border-none hover:bg-[#72112e] transition-all active:scale-95"
                          onClick={(e) => {
                            e.stopPropagation();
                            setKtpPhoto(null);
                            setNik("");
                          }}
                        >
                          Ganti Foto
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center px-6">
                        <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[#8A1538] mb-3">
                          <Camera size={24} />
                        </div>
                        <span className="text-[13px] font-black text-gray-900">Ambil atau Unggah Foto KTP</span>
                        <span className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Format JPG, PNG, WEBP</span>
                      </div>
                    )}
                    <input
                      id="ktp_photo_upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && validateImage(file)) {
                           setKtpPhoto(file);
                           // Auto-generate 16-digit unique dummy NIK for backend
                           const ts = Date.now().toString();
                           const rand = Math.floor(100 + Math.random() * 900).toString();
                           setNik((ts + rand).slice(0, 16));
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center border border-dashed border-gray-200 rounded-[28px] bg-gray-50/50">
                <ShieldCheck className="mx-auto text-gray-400 mb-2" size={32} />
                <p className="text-xs font-bold text-gray-500">Persetujuan Diperlukan</p>
                <p className="text-[11px] text-gray-400 mt-1">Harap centang persetujuan Syarat & Ketentuan di atas untuk mengisi formulir pendaftaran.</p>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: DATA DIRI & PASPOR */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-gray-900">Data Diri & Paspor</h2>
              <p className="text-xs text-gray-400 font-medium">Lengkapi biodata dan paspor Anda sesuai dokumen resmi.</p>
            </div>

            {/* Nama Lengkap */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Nama Lengkap (Sesuai Paspor)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-500">
                  <User size={18} />
                </div>
                <input
                  type="text"
                  placeholder="Masukkan nama lengkap Anda"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full bg-white rounded-[24px] py-4 pl-14 pr-6 text-sm font-bold text-gray-900 placeholder:text-gray-450 border border-gray-300 focus:outline-none focus:border-[#8A1538]"
                />
              </div>
            </div>

            {/* Gender */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Jenis Kelamin</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, gender: "male" })}
                  className={`py-4 rounded-[20px] font-bold text-sm border transition-all ${
                    formData.gender === "male"
                      ? "bg-[#8A1538] text-white border-[#8A1538] shadow-lg shadow-rose-900/15"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  Laki-laki
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, gender: "female" })}
                  className={`py-4 rounded-[20px] font-bold text-sm border transition-all ${
                    formData.gender === "female"
                      ? "bg-[#8A1538] text-white border-[#8A1538] shadow-lg shadow-rose-900/15"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  Perempuan
                </button>
              </div>
            </div>

            {/* Lahir */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Tempat Lahir</label>
                <input
                  type="text"
                  placeholder="Kota Lahir"
                  value={formData.place_of_birth}
                  onChange={(e) => setFormData({ ...formData, place_of_birth: e.target.value })}
                  className="w-full bg-white rounded-[24px] py-4 px-6 text-sm font-bold text-gray-900 placeholder:text-gray-450 border border-gray-300 focus:outline-none focus:border-[#8A1538]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Tanggal Lahir</label>
                <input
                  type="date"
                  value={formData.date_of_birth}
                  onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                  className="w-full bg-white rounded-[24px] py-4 px-6 text-sm font-bold text-gray-900 border border-gray-300 focus:outline-none focus:border-[#8A1538]"
                />
              </div>
            </div>

            {/* Kontak */}
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">No. WhatsApp</label>
                <InternationalPhoneInput
                  value={formData.phone}
                  onChange={(val) => setFormData({ ...formData, phone: val })}
                />
              </div>
            </div>

            {/* Nomor Paspor */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Nomor Paspor</label>
              <input
                type="text"
                placeholder="A1234567"
                value={formData.passport_number}
                onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
                className="w-full bg-white rounded-[24px] py-4 px-6 text-sm font-bold text-gray-900 placeholder:text-gray-450 border border-gray-300 focus:outline-none focus:border-[#8A1538]"
              />
            </div>

            {/* Instagram */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Instagram (Username - Opsional)</label>
              <input
                type="text"
                placeholder="@username"
                value={formData.social_media_link}
                onChange={(e) => setFormData({ ...formData, social_media_link: e.target.value })}
                className="w-full bg-white rounded-[24px] py-4 px-6 text-sm font-bold text-gray-900 placeholder:text-gray-450 border border-gray-300 focus:outline-none focus:border-[#8A1538]"
              />
            </div>

            {/* Kontak Darurat */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Kontak Darurat (WhatsApp) *</label>
                <InternationalPhoneInput
                  value={formData.emergency_contact_indonesia}
                  onChange={(val) => setFormData({ ...formData, emergency_contact_indonesia: val })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Hubungan Keluarga *</label>
                <input
                  type="text"
                  placeholder="Contoh: Ibu, Kakak, Suami"
                  value={formData.emergency_relation}
                  onChange={(e) => setFormData({ ...formData, emergency_relation: e.target.value })}
                  className="w-full bg-white rounded-[24px] py-4 px-6 text-sm font-bold text-gray-900 placeholder:text-gray-455 border border-gray-300 focus:outline-none focus:border-[#8A1538]"
                />
              </div>
            </div>



            {/* Upload Paspor & Endorse */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Foto Halaman Depan Paspor *</label>
                <div
                  className={`relative h-56 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${
                    passportPhoto ? "border-[#8A1538]/30 bg-amber-50/20 text-[#8A1538]" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"
                  }`}
                  onClick={() => document.getElementById("passport_photo_upload")?.click()}
                >
                  {passportPhoto ? (
                    <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                      <div className="w-14 h-14 rounded-full bg-[#8A1538] text-white flex items-center justify-center mb-3 shadow-lg shadow-rose-900/20">
                        <CheckCircle2 size={26} />
                      </div>
                      <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{passportPhoto.name}</span>
                      <button
                        type="button"
                        className="mt-2 px-3.5 py-1.5 bg-[#8A1538] text-white rounded-xl text-[10px] font-bold uppercase min-h-0 border-none hover:bg-[#72112e] transition-all active:scale-95"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPassportPhoto(null);
                        }}
                      >
                        Ganti Foto
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center px-6">
                      <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[#8A1538] mb-3">
                        <Camera size={24} />
                      </div>
                      <span className="text-[13px] font-black text-gray-900">Ambil/Unggah Paspor</span>
                      <span className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Format JPG, PNG, WEBP</span>
                    </div>
                  )}
                  <input
                    id="passport_photo_upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && validateImage(file)) setPassportPhoto(file);
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Halaman Endorse Paspor (Opsional)</label>
                <div
                  className={`relative h-56 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${
                    passportPhotoEndorse ? "border-[#8A1538]/30 bg-amber-50/20 text-[#8A1538]" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"
                  }`}
                  onClick={() => document.getElementById("passport_endorse_upload")?.click()}
                >
                  {passportPhotoEndorse ? (
                    <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                      <div className="w-14 h-14 rounded-full bg-[#8A1538] text-white flex items-center justify-center mb-3 shadow-lg shadow-rose-900/20">
                        <CheckCircle2 size={26} />
                      </div>
                      <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{passportPhotoEndorse.name}</span>
                      <button
                        type="button"
                        className="mt-2 px-3.5 py-1.5 bg-[#8A1538] text-white rounded-xl text-[10px] font-bold uppercase min-h-0 border-none hover:bg-[#72112e] transition-all active:scale-95"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPassportPhotoEndorse(null);
                        }}
                      >
                        Ganti Foto
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center px-6">
                      <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-gray-400 mb-3">
                        <Camera size={24} />
                      </div>
                      <span className="text-[13px] font-black text-gray-900">Unggah Halaman Endorse</span>
                      <span className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Format JPG, PNG, WEBP</span>
                    </div>
                  )}
                  <input
                    id="passport_endorse_upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && validateImage(file)) setPassportPhotoEndorse(file);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Upload Tiket PP */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Upload Tiket PP (PDF Only) *</label>
              <div
                className={`relative h-44 rounded-[32px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${
                  flightTicket ? "border-[#8A1538]/30 bg-amber-50/20 text-[#8A1538]" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"
                }`}
                onClick={() => document.getElementById("flight_ticket_upload")?.click()}
              >
                {flightTicket ? (
                  <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                    <div className="w-12 h-12 rounded-full bg-[#8A1538] text-white flex items-center justify-center mb-3 shadow-lg shadow-rose-900/20">
                      <CheckCircle2 size={22} />
                    </div>
                    <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{flightTicket.name}</span>
                    <button
                      type="button"
                      className="mt-2 px-3.5 py-1.5 bg-[#8A1538] text-white rounded-xl text-[10px] font-bold uppercase min-h-0 border-none hover:bg-[#72112e] transition-all active:scale-95"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFlightTicket(null);
                      }}
                    >
                      Ganti Tiket
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center px-6">
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-gray-400 mb-3">
                      <Upload size={20} />
                    </div>
                    <span className="text-[13px] font-black text-gray-900">Unggah Tiket PP (PDF)</span>
                    <span className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-wider">Format PDF (Maks 10MB)</span>
                  </div>
                )}
                <input
                  id="flight_ticket_upload"
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.type !== "application/pdf") {
                        setError("Tiket PP harus berformat PDF.");
                        return;
                      }
                      if (file.size > 10 * 1024 * 1024) {
                        setError("Ukuran file maksimal adalah 10MB.");
                        return;
                      }
                      setFlightTicket(file);
                      setError(null);
                    }
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        {error && (
          <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100 mt-4">
            <AlertCircle size={14} /> {error}
          </div>
        )}

        <button
          onClick={async () => {
            setError(null);
            if (currentStep === 1) {
              const err = validateStep1();
              if (err) { setError(err); return; }

              try {
                const checkResult = await preCheck({
                  package_id: selectedPaket!.id,
                  ktp_number: nik,
                });
                if (checkResult) {
                  setCurrentStep(2);
                  window.scrollTo(0, 0);
                }
              } catch (err: any) {
                const parsed = parseRegistrationError(err);
                if (parsed.isBlacklist) {
                  setBlacklistMsg(parsed.message);
                  setBlacklistModalOpen(true);
                } else if (parsed.isDuplicate) {
                  setDuplicateMsg(parsed.message);
                  setDuplicateField(parsed.duplicateField || "NIK / No. KTP");
                  setDuplicateModalOpen(true);
                  setError(parsed.message);
                } else {
                  setError(parsed.message);
                }
              }
            } else if (currentStep === 2) {
              const err = validateStep2();
              if (err) { setError(err); return; }
              
              await handleRegister();
            }
          }}
          disabled={isLoading || (currentStep === 1 && !agreedToTerms) || (currentStep === 2 && formData.date_of_birth ? calculateAge(formData.date_of_birth) > 50 : false)}
          className="w-full bg-[#8A1538] hover:bg-[#7a1a36] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/10 disabled:bg-gray-200 disabled:shadow-none mt-6"
        >
          {isLoading ? (
            <Loader2 className="animate-spin" />
          ) : currentStep === 2 ? (
            <>Selesaikan Pendaftaran <CheckCircle2 size={18} /></>
          ) : (
            <>Lanjutkan <ChevronRight size={18} /></>
          )}
        </button>
      </div>
    </div>

    <Dialog open={blacklistModalOpen} onOpenChange={setBlacklistModalOpen}>
      <DialogContent className="sm:max-w-md rounded-[32px] p-6">
        <DialogHeader className="flex flex-col items-center text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-red-600 animate-bounce">
            <ShieldAlert size={36} />
          </div>
          <DialogTitle className="text-xl font-bold text-gray-900">Pendaftaran Ditolak</DialogTitle>
          <DialogDescription className="text-sm text-gray-600 font-medium leading-relaxed px-2">
            {blacklistMsg || "Identitas Anda (NIK/Paspor) terdaftar dalam sistem blacklist kami. Anda tidak dapat melakukan pendaftaran paket."}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 flex flex-col space-y-3">
          <p className="text-xs text-gray-400 text-center">
            Jika Anda merasa ini keliru, silakan hubungi admin kami untuk proses klarifikasi atau pembukaan blokir.
          </p>
          <div
            role="button"
            onClick={() => setBlacklistModalOpen(false)}
            className="w-full py-3.5 bg-[#8A1538] hover:bg-[#72112e] text-white rounded-[16px] font-bold text-center transition-colors cursor-pointer text-sm"
          >
            Saya Mengerti
          </div>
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
    </>
  );
};

export default VisaRegistrationPage;
