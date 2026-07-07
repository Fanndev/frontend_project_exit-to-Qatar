import React, { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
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
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import usePaymentStore from "../../stores/paymentStore";
import api from "../../services/axios";
import { InternationalPhoneInput } from "../../components/guest/PhoneInput";
import { OsmAddressAutocomplete } from "../../components/guest/OsmAddressAutocomplete";

// ─── Types ───────────────────────────────────────────────────────────────────
type PaymentMethod = "cash" | "manual_transfer" | "payment_gateway";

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

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedPaket } = useBookingStore();
  const { preCheck, createData, selectPaymentMethod, isLoading } = useJamaahStore();
  const { uploadGenericProof, isLoading: isPaymentLoading } = usePaymentStore();

  // ── STEPS ──
  const [currentStep, setCurrentStep] = useState(1);

  // ── POST-REGISTER STATE ──
  const [postRegister, setPostRegister] = useState<PostRegisterState | null>(null);
  const [paymentResult, setPaymentResult] = useState<PaymentSelectResult | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  // ── STEP 1 DATA ──
  const [nik, setNik] = useState("");
  const [ktpPhoto, setKtpPhoto] = useState<File | null>(null);

  // ── STEP 2 DATA ──
  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
    domicile: "",
    profession_saudi: "",
    gender: "",
    passport_number: "",
    indonesia_address: "",
    emergency_contact_indonesia: "",
    place_of_birth: "",
    date_of_birth: "",
    lat: null as number | null,
    lng: null as number | null,
  });
  const [passportPhoto, setPassportPhoto] = useState<File | null>(null);

  // ── STEP 3: PAYMENT SELECTION ──
  const [paymentType, setPaymentType] = useState<"dp" | "full">("dp");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("manual_transfer");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false);
  const [isSelectingPayment, setIsSelectingPayment] = useState(false);

  const [error, setError] = useState<string | null>(null);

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

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const validateImage = (file: File) => {
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      setError("File harus berupa gambar (JPG, PNG, atau WEBP).");
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran file maksimal adalah 5MB untuk mencegah kegagalan unggah.");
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
    if (!formData.email) return "Email wajib diisi.";
    if (!formData.domicile) return "Kota domisili wajib diisi.";
    if (!formData.profession_saudi) return "Pekerjaan wajib diisi.";
    if (!formData.passport_number) return "Nomor paspor wajib diisi.";
    if (!formData.indonesia_address) return "Alamat Indonesia wajib diisi.";
    if (!formData.emergency_contact_indonesia) return "Kontak darurat Indonesia wajib diisi.";
    if (!passportPhoto) return "Foto Paspor wajib diunggah.";
    if (formData.date_of_birth && calculateAge(formData.date_of_birth) > 50) {
      return "Pendaftaran gagal: Batas usia maksimal adalah 50 tahun.";
    }
    return null;
  };

  const fetchBankAccounts = useCallback(async () => {
    setIsLoadingBankAccounts(true);
    try {
      const response = await api.get("/v1/payment/bank-accounts/");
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

      const result = await preCheck({ package_id: selectedPaket.id, ktp_number: nik });
      if (result) {
        setCurrentStep(2);
        window.scrollTo(0, 0);
      }
    }
    else if (currentStep === 2) {
      const err = validateStep2();
      if (err) { setError(err); return; }

      // Fetch bank accounts di sini supaya siap saat step 3
      fetchBankAccounts();
      setCurrentStep(3);
      window.scrollTo(0, 0);
    }
    else if (currentStep === 3) {
      await handleFinalizeRegistration();
    }
  };

  // ── MAIN REGISTRATION + PAYMENT SELECTION FLOW ────────────────────────────
  const handleFinalizeRegistration = async () => {
    setError(null);

    if (paymentMethod === "manual_transfer" && !transferProof) {
      setError("Bukti transfer wajib diunggah.");
      return;
    }

    if (paymentMethod === "payment_gateway") {
      const activeAmount = parseFloat((selectedPaket as any).visa_price?.toString() || selectedPaket.price?.toString() || "0");
      if (activeAmount < 10000) {
        setError("Nominal pembayaran melalui Payment Gateway minimal harus Rp 10.000.");
        return;
      }
    }

    // STEP A: Register Jamaah → dapat invoice_number
    let res;
    try {
      res = await createData({
        package_id: selectedPaket.id,
        ktp_number: nik,
        ktp_photo: ktpPhoto!,
        passport_photo: passportPhoto!,
        payment_type: "full",
        service_type: "visa_only",
        ...formData,
      });
    } catch (err: any) {
      setError(mapRegistrationError(err));
      return;
    }

    if (!res) {
      // Jika createData return undefined tanpa melempar error (karena handleApiError internal)
      setError("Pendaftaran gagal. Silakan periksa kembali data Anda.");
      return;
    }

    const invoiceData = extractInvoiceData(res);
    if (!invoiceData) {
      // Registrasi berhasil tapi tidak dapat invoice_number — tampilkan success modal biasa
      setScreen("success");
      return;
    }

    setPostRegister({
      invoiceNumber: invoiceData.invoiceNumber,
      invoiceId: invoiceData.invoiceId,
      paymentInfo: res?.data?.payment_info || res?.payment_info,
    });

    // STEP B: Select Payment Method
    setIsSelectingPayment(true);
    try {
      const selectRes = await selectPaymentMethod({
        invoice_number: invoiceData.invoiceNumber,
        payment_method: paymentMethod === "manual_transfer" ? "bank_transfer" : paymentMethod,
        payment_type: paymentType,
      });
      setIsSelectingPayment(false);

      if (!selectRes) {
        // selectPaymentMethod gagal — tampilkan success dengan info manual
        setScreen("success");
        return;
      }

      const parsed = parseSelectPaymentResponse(selectRes, paymentMethod);
      setPaymentResult(parsed);

      if (paymentMethod === "payment_gateway") {
        // Tampilkan QRIS atau VA
        setScreen("payment_view");
      } else if (paymentMethod === "manual_transfer") {
        // Tampilkan form upload bukti transfer
        if (transferProof) {
          // Upload langsung karena user sudah upload di step 3
          await handleUploadProof(invoiceData.invoiceNumber);
        } else {
          setScreen("upload_proof");
        }
      } else if (paymentMethod === "cash") {
        // Tampilkan instruksi bayar di kantor
        setScreen("payment_view");
      }
    } catch (e) {
      setIsSelectingPayment(false);
      // Meskipun selectPayment gagal, registrasi sudah sukses
      setScreen("success");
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
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
            <h4 className="text-xs font-black text-blue-900 uppercase tracking-widest mb-3">Transfer ke Rekening</h4>
            {isLoadingBankAccounts ? (
              <div className="flex items-center gap-2 text-blue-600 text-sm">
                <Loader2 size={16} className="animate-spin" /> Memuat data rekening...
              </div>
            ) : bankAccounts.length > 0 ? (
              <div className="space-y-3">
                {bankAccounts.map((account: any) => (
                  <div key={account.id} className="bg-white rounded-xl p-3 shadow-sm border border-blue-50">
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
              <p className="text-xs text-blue-600">Silakan hubungi admin untuk informasi rekening.</p>
            )}
          </div>

          {/* Upload bukti */}
          <div className="space-y-3">
            <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Bukti Transfer</label>
            <div
              className={`relative h-64 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${transferProof ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
              onClick={() => document.getElementById("transfer_proof_upload")?.click()}
            >
              {transferProof ? (
                <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                  <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 size={32} />
                  </div>
                  <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{transferProof.name}</span>
                  <button className="mt-2 text-[10px] font-black text-emerald-600/50 uppercase hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); setTransferProof(null); }}>Ganti Foto</button>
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
      manual_transfer: "Transfer Manual",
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
              <p className="text-sm text-gray-400 font-medium">Data Anda telah kami terima dan akan segera diproses.</p>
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

            <button
              onClick={() => navigate("/")}
              className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-gray-200 active:scale-[0.98] transition-all"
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
  return (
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
            <div className="bg-[#8B1E3F]/5 border border-[#8B1E3F]/10 rounded-[32px] p-6 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-black text-[#8B1E3F] bg-[#8B1E3F]/10 px-3 py-1 rounded-full uppercase tracking-wider">
                    Layanan Visa Only
                  </span>
                  <h3 className="text-lg font-extrabold text-gray-900 mt-2">{selectedPaket.name}</h3>
                  <p className="text-xs text-gray-500 mt-1">Grup/Gelombang: <span className="font-semibold text-gray-700">{selectedPaket.group}</span></p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Harga Visa</p>
                  <p className="text-lg font-black text-[#8B1E3F] mt-1">{(selectedPaket as any).visa_price ? `Rp ${Number((selectedPaket as any).visa_price).toLocaleString("id-ID")}` : "Rp 0"}</p>
                </div>
              </div>
              <div className="border-t border-[#8B1E3F]/10 pt-3">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Jadwal Keberangkatan</p>
                <p className="text-sm font-bold text-gray-800">
                  {new Date(selectedPaket.departure_date).toLocaleDateString('id-ID', {
                    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                  })}
                </p>
              </div>
              {selectedPaket.description && (
                <div className="border-t border-[#8B1E3F]/10 pt-3">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Deskripsi Layanan</p>
                  <p className="text-xs text-gray-600 leading-relaxed font-light">{selectedPaket.description}</p>
                </div>
              )}
              {selectedPaket.terms_and_conditions && (
                <div className="border-t border-[#8B1E3F]/10 pt-3">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Syarat & Ketentuan</p>
                  <div className="text-xs text-gray-600 leading-relaxed font-light whitespace-pre-line" dangerouslySetInnerHTML={{ __html: selectedPaket.terms_and_conditions }} />
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Foto KTP</label>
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
                    <button className="mt-2 text-[10px] font-black text-emerald-600/50 uppercase hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); setKtpPhoto(null); }}>Ganti Foto</button>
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
                  if (file && validateImage(file)) setKtpPhoto(file);
                }} />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor KTP (NIK)</label>
              <div className="relative">
                <CreditCard size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="320xxxxxxxxxxxxx"
                  className="w-full bg-gray-50 border-none rounded-[24px] py-5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                  value={nik}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    if (val.length <= 16) setNik(val);
                  }}
                />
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

            {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
              <AlertCircle size={14} /> {error}
            </div>}

            <button
              disabled={isLoading}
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
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nama Lengkap</label>
                <div className="relative">
                  <User size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Sesuai KTP / Paspor"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor WhatsApp</label>
                  <InternationalPhoneInput
                    value={formData.phone}
                    onChange={(val) => setFormData({ ...formData, phone: val })}
                    icon={<Phone size={18} />}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Email</label>
                  <div className="relative">
                    <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="email"
                      placeholder="email@example.com"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Kota Domisili</label>
                  <div className="relative">
                    <MapPin size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Makkah"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.domicile}
                      onChange={(e) => setFormData({ ...formData, domicile: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Pekerjaan</label>
                  <div className="relative">
                    <Briefcase size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Driver"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.profession_saudi}
                      onChange={(e) => setFormData({ ...formData, profession_saudi: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Gender */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Jenis Kelamin *</label>
                <div className="grid grid-cols-2 gap-3">
                  {[{ value: "male", label: "Laki-laki" }, { value: "female", label: "Perempuan" }].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, gender: opt.value })}
                      className={`py-4 rounded-[22px] text-sm font-bold transition-all border-2 ${formData.gender === opt.value
                        ? "bg-[#8B1E3F] text-white border-[#8B1E3F]"
                        : "bg-gray-50 text-gray-600 border-gray-100 hover:border-gray-200"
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
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Tempat Lahir</label>
                  <div className="relative">
                    <MapPin size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Jakarta"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                      value={formData.place_of_birth}
                      onChange={(e) => setFormData({ ...formData, place_of_birth: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Tanggal Lahir</label>
                  <div className="relative">
                    <CalendarDays size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-4 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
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
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Nomor Paspor *</label>
                <div className="relative">
                  <IdCard size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="A12345678"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4.5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={formData.passport_number}
                    onChange={(e) => setFormData({ ...formData, passport_number: e.target.value })}
                  />
                </div>
              </div>

              {/* Indonesia Address & Free OSM Map widget */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Alamat Indonesia *</label>
                <OsmAddressAutocomplete
                  value={formData.indonesia_address}
                  lat={formData.lat}
                  lng={formData.lng}
                  onChange={(address, lat, lng) =>
                    setFormData((prev) => ({ ...prev, indonesia_address: address, lat, lng }))
                  }
                  placeholder="Alamat lengkap di Indonesia..."
                />
              </div>

              {/* Emergency Contact */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Kontak Darurat Indonesia *</label>
                <InternationalPhoneInput
                  value={formData.emergency_contact_indonesia}
                  onChange={(val) => setFormData({ ...formData, emergency_contact_indonesia: val })}
                  placeholder="812xxxxxx"
                  icon={<Phone size={18} />}
                />
              </div>



              {/* Passport Photo */}
              <div className="space-y-3 pt-2">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Foto Paspor</label>
                <div
                  className={`relative h-44 rounded-[32px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${passportPhoto ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
                  onClick={() => document.getElementById("passport_photo")?.click()}
                >
                  {passportPhoto ? (
                    <div className="flex flex-col items-center animate-in zoom-in-95 duration-300 text-center px-6">
                      <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-3">
                        <CheckCircle2 size={24} />
                      </div>
                      <span className="text-[11px] font-black text-emerald-800 line-clamp-1">{passportPhoto.name}</span>
                      <button className="mt-1 text-[9px] font-black text-emerald-600/50 uppercase" onClick={(e) => { e.stopPropagation(); setPassportPhoto(null); }}>Ganti Foto</button>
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

        {/* STEP 3: PILIH METODE PEMBAYARAN */}
        {currentStep === 3 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="space-y-3">
              <h2 className="text-2xl font-black text-gray-900 leading-tight">Metode Pembayaran</h2>
              <p className="text-sm text-gray-400 font-medium">Tentukan tipe dan metode pembayaran paket keberangkatan Anda.</p>
            </div>

            {/* Tipe Pembayaran */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Tipe Pembayaran</label>
              <div className="grid grid-cols-2 gap-4">
                {selectedPaket.dp && parseFloat(selectedPaket.dp.toString()) > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setPaymentType("dp")}
                      className={`p-5 rounded-[28px] border text-left flex flex-col justify-between transition-all ${
                        paymentType === "dp"
                          ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-lg shadow-rose-900/15"
                          : "bg-white text-gray-700 border-gray-100 hover:bg-gray-50"
                      }`}
                    >
                      <span className="text-[10px] uppercase font-black tracking-widest opacity-85">Bayar DP</span>
                      <span className="text-lg font-black mt-4">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(selectedPaket.dp)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentType("full")}
                      className={`p-5 rounded-[28px] border text-left flex flex-col justify-between transition-all ${
                        paymentType === "full"
                          ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-lg shadow-rose-900/15"
                          : "bg-white text-gray-700 border-gray-100 hover:bg-gray-50"
                      }`}
                    >
                      <span className="text-[10px] uppercase font-black tracking-widest opacity-85">Bayar Lunas</span>
                      <span className="text-lg font-black mt-4">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(selectedPaket.price)}
                      </span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPaymentType("full")}
                    className={`col-span-2 p-5 rounded-[28px] border text-left flex flex-col justify-between transition-all bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-lg shadow-rose-900/15`}
                  >
                    <span className="text-[10px] uppercase font-black tracking-widest opacity-85">Bayar Lunas</span>
                    <span className="text-lg font-black mt-4">
                      {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(selectedPaket.price)}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Payment Method Cards */}
            <div className="space-y-3">
              {/* Payment Gateway (Temporarily disabled for verification)
              <button
                type="button"
                onClick={() => setPaymentMethod("payment_gateway")}
                className={`w-full p-5 rounded-[24px] border-2 transition-all flex items-center gap-4 text-left ${paymentMethod === "payment_gateway" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"}`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${paymentMethod === "payment_gateway" ? "bg-[#8B1E3F]/15 text-[#8B1E3F]" : "bg-orange-50 text-orange-500"}`}>
                  <QrCode size={22} />
                </div>
                <div>
                  <p className={`font-black text-sm ${paymentMethod === "payment_gateway" ? "text-[#8B1E3F]" : "text-gray-900"}`}>Payment Gateway</p>
                  <p className="text-xs text-gray-400 font-medium">QRIS atau Virtual Account via Midtrans</p>
                </div>
                {paymentMethod === "payment_gateway" && <CheckCircle2 size={20} className="text-[#8B1E3F] ml-auto shrink-0" />}
              </button>
              */}

              {/* Manual Transfer */}
              <button
                type="button"
                onClick={() => setPaymentMethod("manual_transfer")}
                className={`w-full p-5 rounded-[24px] border-2 transition-all flex items-center gap-4 text-left ${paymentMethod === "manual_transfer" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"}`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${paymentMethod === "manual_transfer" ? "bg-[#8B1E3F]/15 text-[#8B1E3F]" : "bg-blue-50 text-blue-500"}`}>
                  <Building2 size={22} />
                </div>
                <div>
                  <p className={`font-black text-sm ${paymentMethod === "manual_transfer" ? "text-[#8B1E3F]" : "text-gray-900"}`}>Transfer Manual</p>
                  <p className="text-xs text-gray-400 font-medium">Transfer ke rekening, upload bukti</p>
                </div>
                {paymentMethod === "manual_transfer" && <CheckCircle2 size={20} className="text-[#8B1E3F] ml-auto shrink-0" />}
              </button>

            </div>

            {/* Transfer Manual: tampilkan info rekening + upload bukti */}
            {paymentMethod === "manual_transfer" && (
              <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                {/* Bank Accounts */}
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                  <h4 className="text-xs font-black text-blue-900 uppercase tracking-widest mb-3">Rekening Tujuan Transfer</h4>
                  {isLoadingBankAccounts ? (
                    <div className="flex items-center gap-2 text-blue-600 text-sm">
                      <Loader2 size={16} className="animate-spin" /> Memuat data rekening...
                    </div>
                  ) : bankAccounts.length > 0 ? (
                    <div className="space-y-3">
                      {bankAccounts.map((account: any) => (
                        <div key={account.id} className="bg-white rounded-xl p-3 shadow-sm border border-blue-50">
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
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-blue-600">Tidak ada data rekening.</p>
                      <button onClick={fetchBankAccounts} className="text-xs text-blue-700 font-bold flex items-center gap-1">
                        <RefreshCw size={12} /> Muat ulang
                      </button>
                    </div>
                  )}
                </div>

                {/* Upload bukti (opsional di step ini, bisa upload setelah pendaftaran) */}
                <div className="space-y-3">
                  <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Bukti Transfer (Opsional)</label>
                  <p className="text-xs text-gray-400 ml-1">Jika belum transfer, Anda bisa upload bukti setelah mendaftar.</p>
                  <div
                    className={`relative h-52 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${transferProof ? "border-emerald-500/30 bg-emerald-50/30" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"}`}
                    onClick={() => document.getElementById("transfer_proof")?.click()}
                  >
                    {transferProof ? (
                      <div className="flex flex-col items-center animate-in zoom-in-95 duration-300">
                        <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
                          <CheckCircle2 size={32} />
                        </div>
                        <span className="text-[12px] font-black text-emerald-800 px-8 text-center line-clamp-1">{transferProof.name}</span>
                        <button className="mt-2 text-[10px] font-black text-emerald-600/50 uppercase hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); setTransferProof(null); }}>Ganti Foto</button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-center px-6">
                        <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-[#8B1E3F] mb-4">
                          <Upload size={28} />
                        </div>
                        <span className="text-[14px] font-black text-gray-900">Ketuk untuk Ambil Foto/Screenshot</span>
                      </div>
                    )}
                    <input id="transfer_proof" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && validateImage(file)) setTransferProof(file);
                    }} />
                  </div>
                </div>
              </div>
            )}

            {/* Payment Gateway Info */}
            {paymentMethod === "payment_gateway" && (
              <div className="bg-orange-50 border border-orange-100 rounded-2xl p-5 space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center gap-2 mb-1">
                  <QrCode size={16} className="text-orange-500" />
                  <p className="text-xs font-black text-orange-900 uppercase tracking-widest">Midtrans Payment</p>
                </div>
                <p className="text-sm text-orange-700 leading-relaxed">
                  Sistem akan otomatis memilihkan QRIS (≤ Rp 10jt) atau Virtual Account untuk pembayaran DP Anda.
                </p>
              </div>
            )}

            {/* Cash Info */}
            {paymentMethod === "cash" && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center gap-2 mb-1">
                  <Banknote size={16} className="text-emerald-500" />
                  <p className="text-xs font-black text-emerald-900 uppercase tracking-widest">Pembayaran Tunai</p>
                </div>
                <p className="text-sm text-emerald-700 leading-relaxed">
                  Setelah mendaftar, kunjungi kantor kami dengan membawa nomor invoice untuk menyelesaikan pembayaran.
                </p>
              </div>
            )}

            {error && <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
              <AlertCircle size={14} /> {error}
            </div>}

            <button
              disabled={isLoading || isPaymentLoading || isSelectingPayment}
              onClick={handleNextStep}
              className="w-full bg-[#8B1E3F] text-white py-5 rounded-[24px] font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xl shadow-rose-900/20 disabled:bg-gray-200 disabled:shadow-none"
            >
              {(isLoading || isPaymentLoading || isSelectingPayment)
                ? <Loader2 className="animate-spin" />
                : <>Selesaikan Pendaftaran <ChevronRight size={18} /></>
              }
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default RegisterPage;
