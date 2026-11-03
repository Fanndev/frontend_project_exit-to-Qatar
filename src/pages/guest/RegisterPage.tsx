import React, { useState, useEffect, useCallback } from "react";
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
  ShieldCheck,
  IdCard,
  CalendarDays,
  Copy,
  Building2,
  QrCode,
  Banknote,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import usePaymentStore from "../../stores/paymentStore";
import api, { publicApi } from "../../services/axios";
import { InternationalPhoneInput } from "../../components/guest/PhoneInput";
import { useSettingsStore } from "../../stores/settingsStore";
import { useGuestSessionStore } from "../../stores/guestSessionStore";
import { getSarRate, convertIdrToSar } from "../../utils/currency";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { parseRegistrationError } from "../../utils/registrationError";
import DuplicateDataModal from "../../components/guest/DuplicateDataModal";

// ─── Types ───────────────────────────────────────────────────────────────────
type PaymentMethod = "cash" | "bank_transfer" | "payment_gateway";

// State setelah registrasi berhasil
interface PostRegisterState {
  invoiceNumber: string;
  invoiceId?: number;
  totalAmount?: number;
  dpAmount?: number;
  remainingAmount?: number;
  dueDate?: string;
  jamaahName?: string;
  paymentInfo?: any;
}

// State setelah selectPaymentMethod berhasil
interface PaymentSelectResult {
  method?: string;
  paymentMethod?: string;
  paymentType?: string;
  amount?: number;
  invoiceNumber?: string;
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

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedPaket } = useBookingStore();
  const { preCheck, createData, selectPaymentMethod, isLoading } = useJamaahStore();
  const { uploadGenericProof, isLoading: isPaymentLoading } = usePaymentStore();
  const { settings, fetchSettings } = useSettingsStore();

  const sarRate = getSarRate(settings);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // ── STEPS ──
  const [currentStep, setCurrentStep] = useState(1);

  // ── POST-REGISTER STATE ──
  const [postRegister, setPostRegister] = useState<PostRegisterState | null>(null);
  const [paymentResult, setPaymentResult] = useState<PaymentSelectResult | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // ── STEP 1 DATA ──
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [nik, setNik] = useState("");
  const [ktpPhoto, setKtpPhoto] = useState<File | null>(null);
  const [isExtractingKTP, setIsExtractingKTP] = useState(false);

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

  // ── STEP 3: PAYMENT SELECTION ──
  const [paymentType, setPaymentType] = useState<"dp" | "full">("dp");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("bank_transfer");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false);
  const [isSelectingPayment, setIsSelectingPayment] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [blacklistModalOpen, setBlacklistModalOpen] = useState(false);
  const [blacklistMsg, setBlacklistMsg] = useState("");
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateMsg, setDuplicateMsg] = useState("");
  const [duplicateField, setDuplicateField] = useState("");
  const [selectedVariant, setSelectedVariant] = useState<any | null>(null);

  React.useEffect(() => {
    if (selectedPaket && selectedPaket.variants && selectedPaket.variants.length > 0 && !selectedVariant) {
      setSelectedVariant(selectedPaket.variants[0]);
    }
  }, [selectedPaket, selectedVariant]);

  // ── SCREENS ──
  // "form"         → steps 1, 2, 3
  // "payment_view" → tampilkan QR / VA / Cash instruksi
  // "upload_proof" → untuk manual_transfer: upload bukti setelah tahu invoice_number
  // "success"      → pembayaran/pendaftaran selesai
  const [screen, setScreen] = useState<"form" | "payment_view" | "upload_proof" | "success">("form");

  React.useEffect(() => {
    if (selectedPaket) {
      const isDpAvailable = selectedPaket.dp ? parseFloat(selectedPaket.dp.toString()) > 0 : false;
      if (!isDpAvailable) {
        setPaymentType("full");
      }
    }
  }, [selectedPaket]);

  if (!selectedPaket) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-6">
          <AlertCircle size={40} className="text-rose-500" />
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-2">Sesi Habis</h2>
        <p className="text-gray-500 mb-8 leading-relaxed">Silakan pilih kembali jadwal bus Anda.</p>
        <button onClick={() => navigate("/jadwal-bus")} className="w-full max-w-xs bg-[#8B1E3F] text-white py-4 rounded-2xl font-bold">
          Pilih Jadwal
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
            Pendaftaran <span className="font-bold text-gray-800">Full Package</span> untuk paket ini telah ditutup. Silakan pilih paket keberangkatan lain.
          </p>
          <button onClick={() => navigate("/jadwal-bus")} className="mt-6 w-full bg-[#8B1E3F] text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest hover:bg-[#72112e] transition-colors">
            Kembali ke Jadwal
          </button>
        </div>
      </div>
    );
  }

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

  // ── Extract invoice data dari berbagai format response backend ─────────────
  const extractInvoiceData = (res: any): { invoiceNumber: string; invoiceId: number } | null => {
    // Coba berbagai letak invoice_number yang mungkin dikembalikan backend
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
    // Jika hanya dapat invoice_number saja
    if (invoiceNumber) {
      return { invoiceNumber, invoiceId: invoiceId || 0 };
    }
    return null;
  };

  // ── Parse response dari selectPaymentMethod ────────────────────────────────
  const parseSelectPaymentResponse = (res: any, method: PaymentMethod): PaymentSelectResult => {
    const data = res?.data ?? res;
    return {
      method,
      // QRIS
      qrString: data?.qr_string || data?.gateway_qr_string || data?.qr_code,
      paymentHistoryId: data?.payment_history_id || data?.payment_history?.id || data?.id,
      // VA
      vaNumber: data?.va_number || data?.account_number || data?.virtual_account_number,
      vaBank: data?.bank_code || data?.bank || data?.bank_name,
      // Instruction / Bank info
      instruction: data?.instruction || data?.message,
      bankAccounts: data?.bank_accounts || data?.bank_account ? [data.bank_account] : undefined,
    };
  };

  // ── STEP NAVIGATION ──────────────────────────────────────────────────────────
  const handleNextStep = async () => {
    setError(null);

    if (currentStep === 1) {
      const err = validateStep1();
      if (err) { setError(err); return; }

      try {
        const result = await preCheck({ package_id: selectedPaket.id, ktp_number: nik });
        if (result) {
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
    }
    else if (currentStep === 2) {
      const err = validateStep2();
      if (err) { setError(err); return; }

      await handleFinalizeRegistration();
    }
  };

  // ── MAIN REGISTRATION FLOW ────────────────────────────
  const handleFinalizeRegistration = async () => {
    setError(null);

    // STEP A: Register Jamaah → dapat invoice_number
    let res;
    try {
      res = await createData({
        package_id: selectedPaket.id,
        ktp_number: nik,
        ktp_photo: ktpPhoto!,
        passport_photo: passportPhoto!,
        payment_type: "full", // Will be overridden in payment page, setting default here
        service_type: "full_package",
        variant_id: selectedVariant?.id || undefined,
        ...formData,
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

    if (!res) {
      setError("Pendaftaran gagal. Silakan periksa kembali data Anda.");
      return;
    }

    const invoiceData = extractInvoiceData(res);
    if (!invoiceData) {
      // Registrasi berhasil tapi tidak dapat invoice_number — fallback redirect home
      navigate("/");
      return;
    }

    setPostRegister({
      invoiceNumber: invoiceData.invoiceNumber,
      invoiceId: invoiceData.invoiceId,
      paymentInfo: res?.data?.payment_info || res?.payment_info,
    });

    // Auto-create guest session in-memory before payment redirect
    const createdJamaahId = res?.data?.id || res?.jamaah?.id || res?.id;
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

    // Redirect to Payment Page
    navigate(`/package-payment/${invoiceData.invoiceNumber}`, {
      state: {
        paymentInfo: res?.data?.payment_info || res?.payment_info,
        selectedVariant: selectedVariant
      }
    });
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

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: PAYMENT VIEW (QRIS / VA / CASH)
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen === "payment_view" && paymentResult) {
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

          {/* Invoice info */}
          <div className="bg-white rounded-[32px] p-6 border border-gray-100 shadow-sm">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">No. Invoice</p>
            <p className="text-base font-black text-gray-900 font-mono">{postRegister?.invoiceNumber || "—"}</p>
          </div>

          {/* PAYMENT GATEWAY: QRIS */}
          {paymentResult.method === "payment_gateway" && paymentResult.qrString && (
            <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm text-center space-y-6">
              <div>
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Scan QR Code Berikut</p>
                <p className="text-sm text-gray-500">QRIS via Midtrans — berlaku 60 menit</p>
              </div>
              <div className="flex justify-center">
                <div className="p-4 bg-white rounded-2xl border-2 border-[#8B1E3F]/10 shadow-sm">
                  {/* Render QR string sebagai image menggunakan API QR */}
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(paymentResult.qrString)}`}
                    alt="QR Code Pembayaran"
                    className="w-48 h-48 rounded-xl"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                <p className="text-xs font-bold text-amber-700 text-center">
                  Setelah pembayaran berhasil, status akan diperbarui otomatis via webhook Midtrans.
                </p>
              </div>
              <button
                onClick={() => setScreen("success")}
                className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest"
              >
                Saya Sudah Bayar
              </button>
            </div>
          )}

          {/* PAYMENT GATEWAY: Virtual Account */}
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
                  <button onClick={() => copyToClipboard(paymentResult.vaNumber!)} className="text-[#8B1E3F]">
                    {isCopied ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Copy size={20} />}
                  </button>
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                <p className="text-xs font-bold text-blue-700 text-center">
                  Transfer sesuai nominal DP Anda ke nomor VA di atas. Status akan diperbarui otomatis setelah pembayaran berhasil.
                </p>
              </div>
              <button
                onClick={() => setScreen("success")}
                className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest"
              >
                Saya Sudah Transfer
              </button>
            </div>
          )}

          {/* PAYMENT GATEWAY: Tidak ada QR / VA — tampilkan success */}
          {paymentResult.method === "payment_gateway" && !paymentResult.qrString && !paymentResult.vaNumber && (
            <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm text-center space-y-4">
              <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto">
                <QrCode size={32} className="text-orange-500" />
              </div>
              <h3 className="font-black text-lg text-gray-900">Permintaan Pembayaran Diterima</h3>
              <p className="text-sm text-gray-500">Pembayaran Anda sedang diproses. Admin akan menghubungi Anda melalui WhatsApp.</p>
              <button onClick={() => setScreen("success")} className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest">
                Lanjutkan
              </button>
            </div>
          )}

          {/* CASH: Instruksi bayar di kantor */}
          {paymentResult.method === "cash" && (
            <div className="bg-white rounded-[32px] p-8 border border-gray-100 shadow-sm text-center space-y-6">
              <div className="w-16 h-16 bg-[#8B1E3F]/10 rounded-full flex items-center justify-center mx-auto">
                <Banknote size={32} className="text-[#8B1E3F]" />
              </div>
              <div>
                <h3 className="font-black text-xl text-gray-900 mb-2">Bayar di Kantor</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Silakan kunjungi kantor kami untuk menyelesaikan pembayaran secara tunai. Bawa bukti nomor invoice Anda.
                </p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4 text-left space-y-2">
                <div className="flex justify-between">
                  <span className="text-xs font-black text-gray-400 uppercase tracking-widest">No. Invoice</span>
                  <span className="text-xs font-bold text-gray-900 font-mono">{postRegister?.invoiceNumber}</span>
                </div>
              </div>
              {paymentResult.instruction && (
                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                  <p className="text-xs font-bold text-amber-700">{paymentResult.instruction}</p>
                </div>
              )}
              <button onClick={() => setScreen("success")} className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest">
                Mengerti
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: UPLOAD PROOF (setelah register berhasil, manual_transfer, belum ada bukti)
  // ─────────────────────────────────────────────────────────────────────────────
  if (screen === "upload_proof") {
    return (
      <div className="min-h-screen bg-[#FDFDFD] pb-32">
        <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 z-30 border-b border-gray-50">
          <button onClick={() => setScreen("form")} className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 transition-all active:scale-90">
            <ChevronLeft size={20} />
          </button>
          <div className="text-center">
            <h1 className="text-lg font-black text-gray-900 uppercase tracking-tight">Upload Bukti Transfer</h1>
          </div>
          <div className="w-10" />
        </div>

        <div className="max-w-xl mx-auto px-6 mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Bank Accounts */}
          <div className="bg-[#FAFAFA] border border-gray-100 rounded-2xl p-4">
            <h4 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-3">Transfer ke Rekening</h4>
            {isLoadingBankAccounts ? (
              <div className="flex items-center gap-2 text-gray-600 text-sm">
                <Loader2 size={16} className="animate-spin" /> Memuat data rekening...
              </div>
            ) : bankAccounts.length > 0 ? (
              <div className="space-y-3">
                {bankAccounts.map((account: any) => (
                  <div key={account.id} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                    <p className="text-xs text-gray-500 font-bold">
                      {account.bank_name === "other" ? account.custom_bank_name : (account.display_bank_name || account.bank_name)}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm font-black text-gray-900 tracking-wider">{account.account_number}</p>
                      <button onClick={() => copyToClipboard(account.account_number)} className="text-[#8B1E3F]">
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

          {/* Upload bukti */}
          <div className="space-y-3">
            <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Bukti Transfer</label>
            <div
              className={`relative h-64 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${transferProof ? "border-[#8B1E3F]/30 bg-amber-50/20 text-[#8B1E3F]" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
              onClick={() => document.getElementById("transfer_proof_upload")?.click()}
            >
              {transferProof ? (
                <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 rounded-full bg-[#8B1E3F] text-white flex items-center justify-center mb-4 shadow-lg shadow-rose-900/20">
                    <CheckCircle2 size={32} />
                  </div>
                  <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{transferProof.name}</span>
                  <button type="button" className="mt-2 px-3.5 py-1.5 bg-[#FAFAFA] text-white rounded-xl text-[10px] font-bold uppercase min-h-0 border-none hover:bg-[#72112e] transition-all active:scale-95" onClick={(e) => { e.stopPropagation(); setTransferProof(null); }}>Ganti Foto</button>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center px-6">
                  <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-[#8B1E3F] mb-4">
                    <Upload size={28} />
                  </div>
                  <span className="text-[14px] font-black text-gray-900">Ketuk untuk Upload Bukti Transfer</span>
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
            className="w-full bg-[#8B1E3F] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/20 disabled:bg-gray-200 disabled:shadow-none"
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
    const methodLabel = {
      cash: "Cash (Bayar di Kantor)",
      bank_transfer: "Transfer Manual Bank",
      payment_gateway: "Payment Gateway (Midtrans)",
    }[paymentMethod];

    return (
      <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center p-6">
        <div className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl animate-in zoom-in-95 duration-300 relative overflow-hidden">
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shadow-inner">
              <CheckCircle2 size={44} />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-gray-900">Pendaftaran Berhasil!</h3>
              <p className="text-sm text-gray-400 font-medium leading-relaxed">
                Pendaftaran Anda sedang menunggu verifikasi admin setelah pembayaran diterima.
              </p>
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
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">WhatsApp</span>
                <span className="text-sm font-bold text-gray-900">{formData.phone}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Paket</span>
                <span className="text-sm font-bold text-[#8B1E3F]">{selectedPaket.name}</span>
              </div>
              {postRegister?.invoiceNumber && (
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No. Invoice</span>
                  <span className="text-xs font-bold text-gray-900 font-mono">{postRegister.invoiceNumber}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Metode</span>
                <span className="text-xs font-bold text-gray-700">{methodLabel}</span>
              </div>
            </div>

            {selectedPaket?.whatsapp_group && (
              <a
                href={selectedPaket.whatsapp_group}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#25D366] hover:bg-[#1fb85e] text-white py-4 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-green-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5"
              >
                <Users size={18} />
                Gabung Grup WhatsApp
              </a>
            )}

            <button
              onClick={() => navigate("/")}
              className="w-full bg-gray-900 hover:bg-black text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-gray-200 active:scale-[0.98] transition-all"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: FORM (Steps 1, 2, 3)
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
      <div className="min-h-screen bg-[#FDFDFD] pb-32">
        {/* HEADER */}
        <div className="bg-white px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 z-30 border-b border-gray-50">
          <button onClick={() => currentStep > 1 ? setCurrentStep(currentStep - 1) : navigate(-1)} className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 transition-all active:scale-90">
            <ChevronLeft size={20} />
          </button>
          <div className="text-center">
            <h1 className="text-lg font-black text-gray-900 uppercase tracking-tight">Pendaftaran</h1>
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-widest">{selectedPaket.name}</p>
          </div>
          <div className="w-10" />
        </div>

        <div className="max-w-xl mx-auto px-6 mt-8">

          {/* STEPPER PROGRESS */}
          <div className="flex gap-2 mb-10">
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 1 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 2 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${currentStep >= 3 ? "bg-[#8B1E3F]" : "bg-gray-100"}`} />
          </div>

          {/* STEP 1: KTP UPLOAD & NIK CHECK */}
          {currentStep === 1 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-3">
                <h2 className="text-2xl font-black text-gray-900 leading-tight">Verifikasi Identitas</h2>
                <p className="text-sm text-gray-400 font-medium">Unggah foto KTP dan masukkan NIK Anda untuk memulai pendaftaran.</p>
              </div>

              {/* Detail Paket Card */}
              <div className="bg-[#8B1E3F]/5 border border-[#8B1E3F]/10 rounded-[32px] p-6 space-y-4 overflow-hidden">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-black text-[#8B1E3F] bg-[#8B1E3F]/10 px-3 py-1 rounded-full uppercase tracking-wider">
                      Layanan Full Paket
                    </span>
                    <h3 className="text-lg font-extrabold text-gray-900 mt-2">{selectedVariant?.name || selectedPaket.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">Grup/Gelombang: <span className="font-semibold text-gray-700">{selectedPaket.group}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Harga Paket</p>
                    <p className="text-lg font-black text-[#8B1E3F] mt-1">{(selectedVariant?.price || selectedPaket.price) ? `Rp ${Number(selectedVariant?.price || selectedPaket.price).toLocaleString("id-ID")}` : "Rp 0"}</p>
                  </div>
                </div>
                <div className="border-t border-[#8B1E3F]/10 pt-3">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Jadwal Keberangkatan</p>
                  <p className="text-sm font-bold text-gray-800">
                    {new Date(selectedPaket.departure_date).toLocaleDateString('id-ID', {
                      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                    })}
                  </p>
                </div>
                {/* Rute Perjalanan */}
                <div className="border-t border-[#8B1E3F]/10 pt-3">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Rute Perjalanan</p>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Asal", value: "Aziziyyah, Makkah", icon: <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg> },
                      { label: "Destinasi", value: "Doha, Qatar", icon: <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
                      { label: "Tujuan", value: "Aziziyyah, Makkah", icon: <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8B1E3F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg> },
                    ].map(({ label, value, icon }) => (
                      <div key={label} className="text-center p-3 bg-white rounded-xl border border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
                        <div className="flex justify-center mb-1">{icon}</div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
                        <p className="text-[11px] font-black text-gray-800 leading-tight">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                {selectedPaket.description && (
                  <div className="border-t border-[#8B1E3F]/10 pt-4">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Deskripsi Layanan</p>
                    <p className="text-sm text-gray-700 leading-relaxed font-normal" style={{ wordBreak: "normal", overflowWrap: "break-word", whiteSpace: "pre-wrap" }}>{selectedPaket.description}</p>
                  </div>
                )}
                {selectedPaket.terms_and_conditions && selectedPaket.terms_and_conditions.trim() && (
                  <div className="border-t border-[#8B1E3F]/10 pt-4">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Syarat &amp; Ketentuan</p>
                    <div
                      className="text-sm text-gray-700 leading-[1.8] font-normal [&>p]:mb-3 [&>ul]:list-disc [&>ul]:ml-5 [&>ul]:mb-3 [&>ol]:list-decimal [&>ol]:ml-5 [&>ol]:mb-3 [&>li]:mb-1 [&>h1]:font-bold [&>h2]:font-bold [&>h3]:font-bold [&>h3]:mb-2 [&>hr]:my-4 [&>hr]:border-gray-200"
                      style={{ wordBreak: "normal", overflowWrap: "break-word" }}
                      dangerouslySetInnerHTML={{ __html: selectedPaket.terms_and_conditions }}
                    />
                  </div>
                )}
              </div>

              {/* Pilihan Program Card */}
              {selectedPaket?.variants && selectedPaket.variants.length > 0 && (
                <div className="space-y-3 mt-6">
                  <p className="text-sm font-bold text-gray-900 uppercase tracking-wider">Pilih Program</p>
                  <div className="space-y-3">
                    {selectedPaket.variants.map((v: any) => (
                      <div
                        key={v.id}
                        onClick={() => setSelectedVariant(v)}
                        className={`relative overflow-hidden rounded-[20px] border-2 ${selectedVariant?.id === v.id ? 'border-[#8B1E3F] bg-white ring-4 ring-[#8B1E3F]/10' : 'border-gray-200 bg-white hover:border-[#8B1E3F]/40'} p-5 cursor-pointer transition-all shadow-sm`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="inline-block px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold uppercase tracking-wider rounded-md mb-2">{v.variant_type === 'visa_only' ? 'Visa Only' : 'Full Package'}</span>
                            <h4 className="text-lg font-extrabold text-gray-900 leading-tight">{v.name}</h4>
                          </div>
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${selectedVariant?.id === v.id ? 'border-[#8B1E3F] bg-[#8B1E3F]' : 'border-gray-300'}`}>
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
                              <p className="text-xl font-black text-[#8B1E3F]">Rp {Number(v.price).toLocaleString('id-ID')}</p>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80">
                                🇸🇦 SAR {convertIdrToSar(Number(v.price), sarRate).toLocaleString('id-ID')}
                              </span>
                            </div>
                            {v.dp_amount ? (
                              <p className="text-xs text-gray-500 font-bold mt-1.5">
                                Bisa DP: Rp {Number(v.dp_amount).toLocaleString('id-ID')}{" "}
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
              <div className="flex items-start gap-3 p-5 bg-[#8B1E3F]/5 border border-[#8B1E3F]/10 rounded-[28px] mt-4">
                <input
                  type="checkbox"
                  id="terms_agree"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 text-[#8B1E3F] border-gray-200 rounded focus:ring-[#8B1E3F] cursor-pointer"
                />
                <label htmlFor="terms_agree" className="text-xs text-gray-700 font-bold leading-relaxed cursor-pointer select-none">
                  Saya telah membaca, memahami, dan menyetujui semua{" "}
                  <span
                    className="text-[#8B1E3F] underline cursor-pointer hover:text-[#72112e]"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsTermsModalOpen(true);
                    }}
                  >
                    Syarat & Ketentuan
                  </span>{" "}
                  yang berlaku untuk pendaftaran ini.
                </label>
              </div>

              {/* Modal Syarat & Ketentuan */}
              <Dialog open={isTermsModalOpen} onOpenChange={setIsTermsModalOpen}>
                <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto rounded-[32px] p-6">
                  <DialogHeader className="border-b pb-4 mb-4">
                    <DialogTitle className="text-lg font-bold text-gray-900">Syarat & Ketentuan</DialogTitle>
                    <DialogDescription className="text-xs text-gray-400">
                      Harap baca dan pahami syarat & ketentuan pendaftaran di bawah ini.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="text-sm text-gray-700 leading-relaxed space-y-3 whitespace-normal font-normal break-words w-full max-w-full [&>p]:mb-2 [&>ul]:list-disc [&>ul]:ml-4 [&>ol]:list-decimal [&>ol]:ml-4 [&_*]:whitespace-normal [&_*]:break-words [&_*]:max-w-full">
                    {selectedPaket.terms_and_conditions ? (
                      <div dangerouslySetInnerHTML={{ __html: selectedPaket.terms_and_conditions }} />
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <p className="font-bold text-gray-900 text-sm mb-1">1. Ketentuan Umum</p>
                          <p>Pendaftaran ini berlaku untuk paket perjalanan/layanan yang telah Anda pilih. Data yang diisi harus sah dan sesuai dengan kartu identitas resmi (KTP & Paspor).</p>
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm mb-1">2. Dokumen Persyaratan</p>
                          <p>Jamaah wajib mengunggah dokumen KTP dan Paspor yang masih berlaku (minimal 6 bulan sebelum masa berlaku habis).</p>
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm mb-1">3. Metode & Kebijakan Pembayaran</p>
                          <p>Pembayaran dapat diselesaikan secara lunas atau melalui pembayaran DP (Down Payment) sesuai opsi yang dipilih. Batas waktu pembayaran mengikuti tenggat invoice yang diterbitkan.</p>
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm mb-1">4. Pembatalan & Pengembalian Dana</p>
                          <p>Pembatalan pendaftaran tunduk pada biaya administrasi dan kebijakan pembatalan yang ditentukan oleh pihak penyelenggara.</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex gap-3 border-t pt-4">
                    <button
                      onClick={() => {
                        setAgreedToTerms(true);
                        setIsTermsModalOpen(false);
                      }}
                      className="flex-1 bg-[#8B1E3F] text-white py-3 rounded-2xl text-xs font-bold uppercase tracking-wider active:scale-95 transition-all"
                    >
                      Setuju & Terima
                    </button>
                    <button
                      onClick={() => setIsTermsModalOpen(false)}
                      className="px-6 py-3 border border-gray-200 text-gray-600 rounded-2xl text-xs font-bold uppercase tracking-wider active:scale-95 transition-all"
                    >
                      Tutup
                    </button>
                  </div>
                </DialogContent>
              </Dialog>

              {agreedToTerms ? (
                <div className="space-y-6 pt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  {/* Upload KTP */}
                  <div className="space-y-3">
                    <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                      Unggah Foto KTP 
                    </label>
                    <div
                      className={`relative h-56 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${ktpPhoto ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
                      onClick={() => document.getElementById("ktp_photo")?.click()}
                    >
                      {ktpPhoto ? (
                        <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                          <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
                            <CheckCircle2 size={32} />
                          </div>
                          <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{ktpPhoto.name}</span>
                          <button type="button" className="mt-2 px-3.5 py-1.5 bg-[#8B1E3F] text-white rounded-xl text-[10px] font-bold uppercase min-h-0 border-none hover:bg-[#72112e] transition-all active:scale-95" onClick={(e) => { e.stopPropagation(); setKtpPhoto(null); setNik(""); }}>Ganti Foto</button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center text-center px-6">
                          <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-[#8B1E3F] mb-4">
                            <Camera size={28} />
                          </div>
                          <span className="text-[14px] font-black text-gray-900">Ketuk untuk Ambil Foto KTP</span>
                          <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-tighter">Pastikan data terlihat jelas</p>
                        </div>
                      )}
                      <input id="ktp_photo" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && validateImage(file)) {
                           setKtpPhoto(file);
                           // Auto-generate 16-digit unique dummy NIK for backend
                           const ts = Date.now().toString();
                           const rand = Math.floor(100 + Math.random() * 900).toString();
                           setNik((ts + rand).slice(0, 16));
                        }
                      }} />
                    </div>
                  </div>

                  <div className="bg-[#F8FAFC] rounded-[28px] p-5 flex gap-4 border border-slate-100">
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-sm">
                      <ShieldCheck size={20} className="text-blue-500" />
                    </div>
                    <p className="text-[11px] text-slate-500 font-bold leading-relaxed">
                      Pengecekan NIK diperlukan untuk memastikan Anda belum terdaftar pada paket <span className="text-gray-900">"{selectedPaket.name}"</span>.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center border border-dashed border-gray-200 rounded-[28px] bg-gray-50/50">
                  <ShieldCheck className="mx-auto text-gray-400 mb-2" size={32} />
                  <p className="text-xs font-bold text-gray-500">Persetujuan Diperlukan</p>
                  <p className="text-[11px] text-gray-400 mt-1">Harap centang persetujuan Syarat & Ketentuan di atas untuk mengisi formulir pendaftaran.</p>
                </div>
              )}

              {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
                <AlertCircle size={14} /> {error}
              </div>}

              <button
                disabled={isLoading || !agreedToTerms}
                onClick={handleNextStep}
                className="w-full bg-gray-900 text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-gray-200 disabled:bg-gray-200"
              >
                {isLoading ? <Loader2 className="animate-spin" /> : <>Validasi Identitas <ChevronRight size={18} /></>}
              </button>
            </div>
          )}

          {/* STEP 2: COMPLETE DATA & PASSPORT */}
          {currentStep === 2 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="space-y-3">
                <h2 className="text-2xl font-black text-gray-900 leading-tight">Lengkapi Data</h2>
                <p className="text-sm text-gray-400 font-medium">Lengkapi informasi diri dan unggah paspor untuk keperluan manifes.</p>
              </div>

              <div className="space-y-5">
                {/* Nama Lengkap */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Nama Lengkap</label>
                  <div className="relative">
                    <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Sesuai KTP / Paspor"
                      className="w-full bg-white border border-gray-300 rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-500"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Nomor WhatsApp</label>
                    <InternationalPhoneInput
                      value={formData.phone}
                      onChange={(val) => setFormData({ ...formData, phone: val })}
                      icon={<Phone size={18} />}
                    />
                  </div>
                </div>

                {/* Gender */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Jenis Kelamin *</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[{ value: "male", label: "Laki-laki" }, { value: "female", label: "Perempuan" }].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, gender: opt.value })}
                        className={`py-4 rounded-[22px] text-sm font-bold transition-all border-2 ${formData.gender === opt.value
                          ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                          : "bg-white text-gray-700 border-gray-300 hover:border-gray-400"
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Birth Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Tempat Lahir</label>
                    <div className="relative">
                      <MapPin size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" />
                      <input
                        type="text"
                        placeholder="Jakarta"
                        className="w-full bg-white border border-gray-300 rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-500"
                        value={formData.place_of_birth}
                        onChange={(e) => setFormData({ ...formData, place_of_birth: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Tanggal Lahir</label>
                    <div className="relative">
                      <CalendarDays size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" />
                      <input
                        type="date"
                        className="w-full bg-white border border-gray-300 rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-500"
                        value={formData.date_of_birth}
                        onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                      />
                    </div>
                    {formData.date_of_birth && calculateAge(formData.date_of_birth) > 50 && (
                      <p className="text-xs font-bold text-[#8B1E3F] mt-1">
                        Pendaftaran gagal: Batas usia maksimal adalah 50 tahun.
                      </p>
                    )}
                  </div>
                </div>

                {/* Passport Number */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Nomor Paspor *</label>
                  <div className="relative">
                    <IdCard size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      type="text"
                      placeholder="A12345678"
                      className="w-full bg-white border border-gray-300 rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-500"
                      value={formData.passport_number}
                      onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
                    />
                  </div>
                </div>

                {/* Media Sosial */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">Link Media Sosial (Instagram/Facebook/dll - Opsional)</label>
                  <div className="relative">
                    <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      type="text"
                      placeholder="https://instagram.com/username"
                      className="w-full bg-white border border-gray-300 rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-500"
                      value={formData.social_media_link}
                      onChange={(e) => setFormData({ ...formData, social_media_link: e.target.value })}
                    />
                  </div>
                </div>

                {/* Kontak Darurat */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-600 uppercase tracking-widest ml-1">
                    Kontak Darurat (Indonesia) *
                  </label>
                  <p className="text-[10px] text-gray-400 ml-1 -mt-0.5">Nomor WhatsApp keluarga/kerabat yang dapat dihubungi</p>
                  <InternationalPhoneInput
                    value={formData.emergency_contact_indonesia}
                    onChange={(val) => setFormData({ ...formData, emergency_contact_indonesia: val })}
                    icon={<Phone size={18} />}
                  />
                </div>

                {/* Passport Photo */}
                <div className="space-y-3 pt-2">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Foto Paspor</label>
                  <div
                    className={`relative h-44 rounded-[32px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${passportPhoto ? "border-[#8B1E3F]/30 bg-amber-50/20 text-[#8B1E3F]" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
                    onClick={() => document.getElementById("passport_photo")?.click()}
                  >
                    {passportPhoto ? (
                      <div className="flex flex-col items-center animate-in zoom-in-95 duration-300 text-center px-6">
                        <div className="w-12 h-12 rounded-full bg-[#8B1E3F] text-white flex items-center justify-center mb-3 shadow-lg shadow-rose-900/20">
                          <CheckCircle2 size={24} />
                        </div>
                        <span className="text-[11px] font-black text-emerald-800 line-clamp-1">{passportPhoto.name}</span>
                        <button type="button" className="mt-2 px-3.5 py-1.5 bg-[#8B1E3F] text-white rounded-xl text-[9px] font-bold uppercase min-h-0 border-none hover:bg-[#72112e] transition-all active:scale-95" onClick={(e) => { e.stopPropagation(); setPassportPhoto(null); }}>Ganti Foto</button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center px-6">
                        <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-gray-400 mb-3">
                          <Upload size={20} />
                        </div>
                        <span className="text-[13px] font-black text-gray-900">Upload Foto Paspor</span>
                      </div>
                    )}
                    <input id="passport_photo" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && validateImage(file)) setPassportPhoto(file);
                    }} />
                  </div>
                </div>
              </div>

              {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100 mt-4">
                <AlertCircle size={14} /> {error}
              </div>}

              <button
                disabled={isLoading || (formData.date_of_birth ? calculateAge(formData.date_of_birth) > 50 : false)}
                onClick={handleNextStep}
                className="w-full bg-[#8B1E3F] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/20 disabled:bg-gray-200 disabled:shadow-none mt-6"
              >
                {isLoading ? <Loader2 className="animate-spin" /> : <>Lanjut ke Pembayaran <ChevronRight size={18} /></>}
              </button>
            </div>
          )}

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
              className="w-full py-3.5 bg-red-700 hover:bg-red-800 text-white rounded-[16px] font-bold text-center transition-colors cursor-pointer text-sm"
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

export default RegisterPage;
