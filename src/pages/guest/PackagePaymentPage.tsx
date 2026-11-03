import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import {
  ChevronLeft,
  Receipt,
  Loader2,
  Building2,
  CheckCircle2,
  Copy,
  Banknote,
  AlertCircle,
  RefreshCw,
  Upload,
  Coins,
  DollarSign,
  Calculator,
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import usePaymentStore from "../../stores/paymentStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useGuestSessionStore } from "../../stores/guestSessionStore";
import { getSarRate, convertIdrToSar, convertSarToIdr } from "../../utils/currency";
import api, { publicApi } from "../../services/axios";

// "cash" dan "bayar_di_tempat" diperlakukan identik di backend maupun frontend (keduanya = tunai)
type PaymentMethodType = "bank_transfer" | "bayar_di_tempat" | "cash";
type PaymentType = "dp" | "full";

const PackagePaymentPage: React.FC = () => {
  const { invoice } = useParams<{ invoice: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedPaket } = useBookingStore();
  const { selectPaymentMethod, isLoading } = useJamaahStore();
  const { uploadGenericProof, isLoading: isPaymentLoading } = usePaymentStore();
  const { settings, fetchSettings } = useSettingsStore();
  const sessionToken = useGuestSessionStore((state) => state.sessionToken);
  const { matchNik, selectRegistration } = useGuestSessionStore();
  const [authNik, setAuthNik] = useState<string>("");
  const [isVerifyingNik, setIsVerifyingNik] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [paymentType, setPaymentType] = useState<PaymentType>("dp");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("bank_transfer");
  const [transferProof, setTransferProof] = useState<File | null>(null);

  // Custom DP & Currency State
  const [dpMode, setDpMode] = useState<"standard" | "custom">("standard");
  const [dpCurrency, setDpCurrency] = useState<"IDR" | "SAR">("IDR");
  const [customDpInput, setCustomDpInput] = useState<string>("2000000");

  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false);

  const sarRate = getSarRate(settings);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (transferProof) {
      const url = URL.createObjectURL(transferProof);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [transferProof]);

  // Handle Drag & Drop
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateImage(file)) setTransferProof(file);
    }
  };

  // Handle Paste
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      // Only handle paste if manual transfer is selected
      if (paymentMethod !== "bank_transfer") return;
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        const file = e.clipboardData.files[0];
        if (validateImage(file)) setTransferProof(file);
      }
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [paymentMethod]);

  // Fetch Bank Accounts for manual transfer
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

  useEffect(() => {
    if (paymentMethod === "bank_transfer" && bankAccounts.length === 0) {
      fetchBankAccounts();
    }
  }, [paymentMethod, bankAccounts.length, fetchBankAccounts]);

  if (!selectedPaket) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-6">
          <AlertCircle size={40} className="text-rose-500" />
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-2">Sesi Habis</h2>
        <p className="text-gray-500 mb-8 leading-relaxed">Silakan pilih kembali jadwal bus Anda untuk melihat detail pembayaran paket ini.</p>
        <button onClick={() => navigate("/jadwal-bus")} className="w-full max-w-xs bg-[#8B1E3F] text-white py-4 rounded-2xl font-bold">
          Pilih Jadwal
        </button>
      </div>
    );
  }

  const selectedVariant = location.state?.selectedVariant;
  const paymentInfo = location.state?.paymentInfo;

  const isVisaOnly = selectedPaket.has_visa_only === true;
  
  // Gunakan harga dari paymentInfo (jika ada), atau harga varian, atau harga paket
  const packagePrice = paymentInfo?.total_amount
    ? parseFloat(paymentInfo.total_amount)
    : selectedVariant 
      ? parseFloat(selectedVariant.price)
      : isVisaOnly ? (selectedPaket.visa_price ?? selectedPaket.price) : selectedPaket.price;

  // Set default payment type based on package
  useEffect(() => {
    if (isVisaOnly || selectedVariant?.variant_type === 'visa_only') {
      setPaymentType("full");
    } else {
      const dpValue = paymentInfo?.dp_amount 
        ? parseFloat(paymentInfo.dp_amount)
        : selectedVariant 
          ? parseFloat(selectedVariant.dp_amount || '0')
          : parseFloat(selectedPaket.dp?.toString() || '0');
          
      const isDpAvailable = dpValue > 0;
      if (!isDpAvailable) {
        setPaymentType("full");
      } else {
        setPaymentType("dp");
      }
    }
  }, [selectedPaket, isVisaOnly, selectedVariant, paymentInfo]);

  const validateImage = (file: File) => {
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      setError("File harus berupa gambar (JPG, PNG, atau WEBP).");
      return false;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran file maksimal adalah 2MB untuk mencegah kegagalan unggah.");
      return false;
    }
    setError(null);
    return true;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const rawStandardDp = paymentInfo?.dp_amount 
    ? parseFloat(paymentInfo.dp_amount)
    : selectedVariant 
      ? parseFloat(selectedVariant.dp_amount || '0')
      : selectedPaket.dp ? parseFloat(selectedPaket.dp.toString()) : 0;
      
  const dpValue = rawStandardDp > 0 ? rawStandardDp : 1500000;
  // DP diizinkan untuk semua metode termasuk tunai (cash / bayar_di_tempat)
  const isDpAvailable = !(isVisaOnly || selectedVariant?.variant_type === 'visa_only') && dpValue > 0;

  const parsedCustomDp = parseFloat(customDpInput.replace(/\D/g, "")) || 0;
  const customDpIdr = dpCurrency === "SAR" ? convertSarToIdr(parsedCustomDp, sarRate) : parsedCustomDp;
  const customDpSar = convertIdrToSar(customDpIdr, sarRate);

  const effectiveDpValue = dpMode === "custom" ? customDpIdr : dpValue;
  const effectiveDpSar = convertIdrToSar(effectiveDpValue, sarRate);

  const remainingAfterDp = Math.max(0, packagePrice - effectiveDpValue);
  const remainingAfterDpSar = convertIdrToSar(remainingAfterDp, sarRate);

  const handlePayment = async () => {
    setError(null);
    if (!invoice) return;

    if (paymentType === "dp" && dpMode === "custom") {
      if (customDpIdr <= 0) {
        setError("Nominal DP kustom harus lebih dari 0.");
        return;
      }
      if (customDpIdr > packagePrice) {
        setError(`Nominal DP (Rp ${customDpIdr.toLocaleString('id-ID')}) tidak boleh melebihi total tagihan.`);
        return;
      }
    }

    if (paymentMethod === "bank_transfer" && !transferProof) {
      setError("Bukti transfer wajib diunggah.");
      return;
    }

    try {
      // TUNAI: cash & bayar_di_tempat diperlakukan identik — cukup selectPaymentMethod tanpa upload bukti
      if (paymentMethod === "bayar_di_tempat" || paymentMethod === "cash") {
        // Kirim amount agar backend menggunakan nominal custom DP user, bukan dp_amount default invoice
        const tunaiAmount = paymentType === "dp" ? effectiveDpValue : packagePrice;
        const selectRes = await selectPaymentMethod({
          invoice_number: invoice,
          payment_method: paymentMethod, // kirim sesuai pilihan user
          payment_type: paymentType,
          amount: tunaiAmount,
        });
        if (!selectRes) {
          setError("Gagal memilih metode pembayaran tunai. Silakan coba lagi.");
          return;
        }

      } else {
        // TRANSFER: pilih metode + upload bukti
        // Endpoint /v1/jamaah/payment/select/ menerima: 'cash', 'manual_transfer', atau 'bayar_di_tempat'
        const selectRes = await selectPaymentMethod({
          invoice_number: invoice,
          payment_method: "manual_transfer",
          payment_type: paymentType,
        });
        if (!selectRes) {
          setError("Gagal memperbarui metode pembayaran.");
          return;
        }
        // Endpoint /v1/payment/upload-proof/ menerima: 'bank_transfer' atau 'manual_qris'
        const phId = selectRes?.data?.payment_history_id ?? (selectRes as any)?.payment_history_id;
        const uploadRes = await uploadGenericProof({
          payment_history_id: phId,
          invoice_number: invoice,
          payment_type: paymentType,
          payment_method: "bank_transfer",
          photo: transferProof!,
          amount: paymentType === "dp" ? effectiveDpValue : packagePrice,
        });
        if (!uploadRes) {
          setError("Gagal mengunggah bukti transfer.");
          return;
        }
      }
      const targetMethod = (paymentMethod === "bayar_di_tempat" || paymentMethod === "cash") ? "cash" : "transfer";
      navigate(`/payment-status?method=${targetMethod}&invoice=${encodeURIComponent(invoice)}`);
    } catch (err: any) {
      setError("Terjadi kesalahan saat memproses pembayaran.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-32">
      <div className="bg-white px-6 pt-12 pb-6 flex items-center gap-4 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <span role="button" onClick={() => navigate("/")} className="p-2 -ml-2 text-gray-500 hover:bg-gray-50 rounded-full transition-colors cursor-pointer">
          <ChevronLeft size={24} />
        </span>
        <div>
          <h1 className="text-xl font-bold text-[#111]">Pembayaran Paket</h1>
          <p className="text-xs text-gray-400">Invoice: #{invoice}</p>
        </div>
      </div>

      {!sessionToken ? (
        <div className="p-6 max-w-xl mx-auto space-y-6">
          <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-gray-100 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 bg-[#8B1E3F]/5 rounded-2xl flex items-center justify-center mx-auto text-[#8B1E3F]">
              <Receipt size={28} />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Verifikasi NIK</h2>
            <p className="text-xs text-gray-500 leading-relaxed max-w-sm mx-auto">
              Untuk melindungi kerahasiaan data pembayaran invoice #{invoice}, silakan masukkan 16 digit NIK pendaftar.
            </p>
            <div className="space-y-3 pt-2">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={16}
                placeholder="16 Digit NIK"
                value={authNik}
                onChange={(e) => {
                  setAuthNik(e.target.value.replace(/\D/g, "").slice(0, 16));
                  if (authError) setAuthError(null);
                }}
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3.5 px-4 text-center font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 focus:border-[#8B1E3F]"
              />
              {authError && (
                <p className="text-xs font-semibold text-rose-600">{authError}</p>
              )}
              <button
                type="button"
                disabled={authNik.length !== 16 || isVerifyingNik}
                onClick={async () => {
                  setIsVerifyingNik(true);
                  setAuthError(null);
                  const res = await matchNik(authNik);
                  if (res.success && res.registrations && res.registrations.length > 0) {
                    const matchedReg = res.registrations.find((r: any) => r.invoice_number === invoice) || res.registrations[0];
                    await selectRegistration(matchedReg.id);
                  } else {
                    setAuthError(res.error || "NIK tidak cocok atau tidak ditemukan.");
                  }
                  setIsVerifyingNik(false);
                }}
                className="w-full bg-[#8B1E3F] hover:bg-[#7A1A37] text-white font-bold py-3.5 rounded-2xl transition-all disabled:opacity-50"
              >
                {isVerifyingNik ? "Memverifikasi..." : "Lanjutkan Pembayaran"}
              </button>
            </div>
          </div>
        </div>
      ) : (
      <div className="p-6 max-w-xl mx-auto space-y-6">
        {error && (
          <div className="bg-rose-50 border border-rose-100 p-4 rounded-2xl flex items-start gap-3 text-rose-800 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
            <AlertCircle size={18} className="shrink-0 text-rose-500 mt-0.5" />
            <div className="flex-1 leading-relaxed">{error}</div>
          </div>
        )}

        <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#8B1E3F]/5 rounded-bl-[100px] -z-0 pointer-events-none" />

          <div className="flex justify-between items-start mb-8 relative z-10">
            <div>
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Total Harga Paket</p>
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-2">
                <h2 className="text-3xl sm:text-4xl font-black text-[#111]">Rp {Number(packagePrice).toLocaleString('id-ID')}</h2>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200 self-start sm:self-auto">
                  🇸🇦 SAR {convertIdrToSar(Number(packagePrice), sarRate).toLocaleString('id-ID')}
                </span>
              </div>
            </div>
            <div className="bg-[#8B1E3F]/10 text-[#8B1E3F] p-3 rounded-2xl">
              <Receipt size={24} />
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-dashed border-gray-200">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Paket Terpilih</span>
              <div className="text-right">
                <span className="text-sm font-bold text-[#111]">{selectedPaket.name}</span>
                {selectedVariant && (
                  <div className="text-xs text-[#8B1E3F] font-bold mt-0.5 flex items-center justify-end gap-1">
                    <span>📦</span> {selectedVariant.name}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
          {/* 1. Payment Type Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-[#111] px-1">1. Pilih Tipe Pembayaran</h3>
            <div className="grid grid-cols-2 gap-4">
              {isDpAvailable ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPaymentType("dp")}
                    className={`p-5 rounded-[28px] border-2 text-left flex flex-col justify-between transition-all ${paymentType === "dp"
                      ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-lg shadow-rose-900/15"
                      : "bg-white text-gray-700 border-gray-100 hover:bg-gray-50"
                      }`}
                  >
                    <span className="text-[10px] uppercase font-black tracking-widest opacity-85">Bayar DP</span>
                    <div className="mt-3">
                      <span className="text-lg font-black block">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(dpValue)}
                      </span>
                      <span className={`text-xs block mt-0.5 font-bold ${paymentType === 'dp' ? 'text-amber-200' : 'text-amber-700'}`}>
                        🇸🇦 SAR {convertIdrToSar(dpValue, sarRate).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentType("full")}
                    className={`p-5 rounded-[28px] border-2 text-left flex flex-col justify-between transition-all ${paymentType === "full"
                      ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-lg shadow-rose-900/15"
                      : "bg-white text-gray-700 border-gray-100 hover:bg-gray-50"
                      }`}
                  >
                    <span className="text-[10px] uppercase font-black tracking-widest opacity-85">Bayar Lunas</span>
                    <div className="mt-3">
                      <span className="text-lg font-black block">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(packagePrice)}
                      </span>
                      <span className={`text-xs block mt-0.5 font-bold ${paymentType === 'full' ? 'text-amber-200' : 'text-amber-700'}`}>
                        🇸🇦 SAR {convertIdrToSar(packagePrice, sarRate).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setPaymentType("full")}
                  className={`col-span-2 p-5 rounded-[28px] border text-left flex flex-col justify-between transition-all bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-lg shadow-rose-900/15`}
                >
                  <span className="text-[10px] uppercase font-black tracking-widest opacity-85">Bayar Lunas</span>
                  <div className="mt-3">
                    <span className="text-lg font-black block">
                      {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(packagePrice)}
                    </span>
                    <span className="text-xs text-amber-200 block mt-0.5 font-bold">
                      🇸🇦 SAR {convertIdrToSar(packagePrice, sarRate).toLocaleString('id-ID')}
                    </span>
                  </div>
                </button>
              )}
            </div>

            {/* Custom DP Config Card */}
            {paymentType === "dp" && (
              <div className="bg-white rounded-3xl p-5 border border-gray-200/80 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300 shadow-xs">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2 text-sm font-black text-gray-900">
                    <Coins size={18} className="text-[#8B1E3F]" />
                    <span>Pilihan Nominal DP</span>
                  </div>
                  <span className="text-[11px] font-bold text-gray-400">Kurs 1 SAR ≈ Rp {sarRate.toLocaleString("id-ID")}</span>
                </div>

                {/* Sub-mode Selection: Standar vs Isi Sendiri */}
                <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1.5 rounded-2xl border border-gray-200">
                  <button
                    type="button"
                    onClick={() => {
                      setDpMode("standard");
                      setDpCurrency("IDR");
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 border-2 ${
                      dpMode === "standard"
                        ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-md"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    DP Standar ({new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(dpValue)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDpMode("custom")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 border-2 ${
                      dpMode === "custom"
                        ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-md"
                        : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    ✍️ Isi Nominal Sendiri
                  </button>
                </div>

                {/* Custom Input Section */}
                {dpMode === "custom" && (
                  <div className="space-y-3 pt-1 animate-in fade-in duration-200">
                    {/* Currency Switcher */}
                    <div>
                      <label className="text-xs font-black uppercase tracking-wider text-gray-700 mb-1.5 flex items-center gap-1">
                        <DollarSign size={14} className="text-[#8B1E3F]" /> Pilih Mata Uang Transfer:
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (dpCurrency === "SAR") {
                              const num = parseFloat(customDpInput.replace(/\D/g, "")) || 0;
                              setCustomDpInput(convertSarToIdr(num, sarRate).toString());
                            }
                            setDpCurrency("IDR");
                          }}
                          className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                            dpCurrency === "IDR"
                              ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-md"
                              : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          <span className="text-sm">🇮🇩</span> Rupiah (IDR)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (dpCurrency === "IDR") {
                              const num = parseFloat(customDpInput.replace(/\D/g, "")) || 0;
                              setCustomDpInput(convertIdrToSar(num, sarRate).toString());
                            }
                            setDpCurrency("SAR");
                          }}
                          className={`py-2.5 px-3 rounded-xl border-2 text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                            dpCurrency === "SAR"
                              ? "bg-amber-600 text-white border-amber-600 shadow-md"
                              : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                          }`}
                        >
                          <span className="text-sm">🇸🇦</span> Real Saudi (SAR)
                        </button>
                      </div>
                    </div>

                    {/* Number Input */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black uppercase tracking-wider text-gray-700">
                        Nominal Yang Anda Transfer:
                      </label>
                      <div className="relative">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 font-black text-xs text-gray-600 select-none bg-gray-100 px-2 py-1 rounded-md border border-gray-200">
                          {dpCurrency === "IDR" ? "Rp" : "SAR"}
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={
                            customDpInput
                              ? (parseFloat(customDpInput.replace(/\D/g, "")) || 0).toLocaleString("id-ID")
                              : ""
                          }
                          onChange={(e) => setCustomDpInput(e.target.value.replace(/\D/g, ""))}
                          placeholder={dpCurrency === "IDR" ? "Contoh: 2.000.000" : "Contoh: 500"}
                          className="w-full pl-16 pr-4 py-3 rounded-2xl border-2 border-gray-300 focus:border-[#8B1E3F] focus:ring-4 focus:ring-[#8B1E3F]/10 text-gray-900 font-black text-base bg-white transition-all outline-none"
                        />
                      </div>
                    </div>

                    {/* Quick Preset Buttons */}
                    <div className="flex flex-wrap gap-1.5">
                      {(dpCurrency === "IDR"
                        ? [
                            { label: "Rp 1.5 Jt", val: 1500000 },
                            { label: "Rp 2.0 Jt", val: 2000000 },
                            { label: "Rp 2.5 Jt", val: 2500000 },
                            { label: "Rp 3.0 Jt", val: 3000000 },
                          ]
                        : [
                            { label: `SAR ${convertIdrToSar(1500000, sarRate)} (1.5jt)`, val: convertIdrToSar(1500000, sarRate) },
                            { label: `SAR ${convertIdrToSar(2000000, sarRate)} (2.0jt)`, val: convertIdrToSar(2000000, sarRate) },
                            { label: `SAR ${convertIdrToSar(2500000, sarRate)} (2.5jt)`, val: convertIdrToSar(2500000, sarRate) },
                            { label: `SAR ${convertIdrToSar(3000000, sarRate)} (3.0jt)`, val: convertIdrToSar(3000000, sarRate) },
                          ]
                      ).map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCustomDpInput(preset.val.toString())}
                          className={`text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 transition-all ${
                            (dpCurrency === "IDR" ? customDpIdr : customDpSar) === preset.val
                              ? "bg-[#8B1E3F] text-white border-[#8B1E3F] shadow-xs"
                              : "bg-white text-gray-800 border-gray-300 hover:bg-gray-50 hover:border-gray-400"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Calculation summary banner */}
                <div className="bg-blue-50/90 rounded-2xl p-4 border-2 border-blue-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700 font-bold">Nominal DP Dibayar:</span>
                    <span className="font-black text-blue-950 text-sm">
                      Rp {effectiveDpValue.toLocaleString('id-ID')}
                      <span className="text-amber-800 ml-1.5 font-bold text-xs">(SAR {effectiveDpSar.toLocaleString('id-ID')})</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-blue-200">
                    <span className="text-gray-700 font-bold">Sisa Tagihan Nanti:</span>
                    <span className="font-black text-rose-700 text-sm">
                      Rp {remainingAfterDp.toLocaleString('id-ID')}
                      <span className="text-amber-800 ml-1.5 font-bold text-xs">(SAR {remainingAfterDpSar.toLocaleString('id-ID')})</span>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 2. Metode Pembayaran */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-[#111] px-1">2. Metode Pembayaran</h3>
              <p className="text-xs text-gray-400 px-1 mt-1">Pilih metode pembayaran yang Anda inginkan.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {/* Option 1: Transfer Manual */}
              <button
                type="button"
                onClick={() => setPaymentMethod("bank_transfer")}
                className={`p-6 rounded-[28px] border-2 text-left flex items-start gap-4 transition-all h-full relative ${
                  paymentMethod === "bank_transfer"
                    ? "border-[#8B1E3F] bg-[#8B1E3F]/5"
                    : "bg-white border-gray-100 hover:bg-gray-50"
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  paymentMethod === "bank_transfer" ? "bg-[#8B1E3F] text-white" : "bg-gray-100 text-gray-500"
                }`}>
                  <Building2 size={22} />
                </div>
                <div className="pr-8">
                  <h4 className={`font-black text-sm ${paymentMethod === "bank_transfer" ? "text-[#8B1E3F]" : "text-gray-700"}`}>Transfer Manual Bank</h4>
                  <p className="text-xs text-gray-400 font-medium leading-relaxed mt-1">Transfer ke rekening admin, lalu upload bukti</p>
                </div>
                <div className={`absolute top-6 right-6 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  paymentMethod === "bank_transfer" ? "border-[#8B1E3F]" : "border-gray-200"
                }`}>
                  {paymentMethod === "bank_transfer" && <div className="w-2.5 h-2.5 rounded-full bg-[#8B1E3F]" />}
                </div>
              </button>

              {/* Option 2: Bayar di Tempat — mendukung DP maupun Full */}
              {!isVisaOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("bayar_di_tempat");
                    // Biarkan pilihan DP/Full tetap sesuai state sebelumnya
                    if (!isDpAvailable) setPaymentType("full");
                    Swal.fire({
                      icon: 'info',
                      title: 'Pengingat Pembayaran',
                      text: 'Anda memilih Bayar di Tempat. Silakan siapkan uang tunai dan lakukan pembayaran saat keberangkatan kepada Admin kami. Anda bisa memilih bayar DP atau lunas.',
                      confirmButtonText: 'Mengerti',
                      confirmButtonColor: '#8B1E3F',
                    });
                  }}
                  className={`p-6 rounded-[28px] border-2 text-left flex items-start gap-4 transition-all h-full relative ${
                    paymentMethod === "bayar_di_tempat"
                      ? "border-[#8B1E3F] bg-[#8B1E3F]/5"
                      : "bg-white border-gray-100 hover:bg-gray-50"
                  }`}
                >
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    paymentMethod === "bayar_di_tempat" ? "bg-[#8B1E3F] text-white" : "bg-gray-100 text-gray-500"
                  }`}>
                    <Banknote size={22} />
                  </div>
                  <div className="pr-8">
                    <h4 className={`font-black text-sm ${paymentMethod === "bayar_di_tempat" ? "text-[#8B1E3F]" : "text-gray-700"}`}>Bayar di Tempat</h4>
                    <p className="text-xs text-gray-400 font-medium leading-relaxed mt-1">Bayar tunai/cash saat keberangkatan</p>
                  </div>
                  <div className={`absolute top-6 right-6 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === "bayar_di_tempat" ? "border-[#8B1E3F]" : "border-gray-200"
                  }`}>
                    {paymentMethod === "bayar_di_tempat" && <div className="w-2.5 h-2.5 rounded-full bg-[#8B1E3F]" />}
                  </div>
                </button>
              )}
            </div>

            {/* Info: Bayar di Tempat */}
            {paymentMethod === "bayar_di_tempat" ? (
              <div className="space-y-3 animate-in fade-in duration-300">
                <div className="bg-[#8B1E3F]/5 border border-[#8B1E3F]/20 rounded-2xl px-4 py-3 flex items-start gap-3">
                  <Banknote size={18} className="text-[#8B1E3F] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-black text-[#8B1E3F]">Informasi Pembayaran di Tempat</p>
                    <p className="text-xs text-[#8B1E3F] leading-relaxed mt-0.5">
                      Silakan lakukan pembayaran tunai secara langsung pada saat keberangkatan. Mohon siapkan uang pas sebesar{" "}
                      <strong>Rp {Number(paymentType === "dp" ? effectiveDpValue : packagePrice).toLocaleString('id-ID')}</strong>{" "}agar proses pembayaran lebih cepat.
                    </p>
                  </div>
                </div>
                {paymentType === "dp" && (
                  <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 flex items-start gap-3">
                    <AlertCircle size={18} className="text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-black text-blue-700">DP Bayar di Tempat</p>
                      <p className="text-xs text-blue-600 leading-relaxed mt-0.5">
                        Anda memilih bayar DP sebesar <strong>Rp {effectiveDpValue.toLocaleString('id-ID')}</strong> secara tunai saat keberangkatan.
                        Sisa tagihan <strong>Rp {remainingAfterDp.toLocaleString('id-ID')}</strong> dapat dilunasi di lain waktu.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : paymentType === "full" && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-start gap-3">
                <Banknote size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-amber-700">Ingin bayar tunai?</p>
                  <p className="text-xs text-amber-600 leading-relaxed mt-0.5">
                    Pembayaran lunas secara tunai (cash) bisa dilakukan langsung di kantor Exit to Qatar. Hubungi admin via WhatsApp untuk info lokasi &amp; jadwal.
                  </p>
                </div>
              </div>
            )}

            {paymentType === "dp" && paymentMethod === "bank_transfer" && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 flex items-start gap-3">
                <AlertCircle size={18} className="text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-blue-700">Pembayaran DP via Transfer</p>
                  <p className="text-xs text-blue-600 leading-relaxed mt-0.5">
                    Setelah transfer DP, upload bukti di bawah ini untuk diverifikasi admin.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bank Transfer Details Section */}
          {paymentMethod === "bank_transfer" && (
            <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300 bg-white p-6 rounded-[28px] border border-gray-100 mt-4">
              <div className="bg-[#FAFAFA] border border-gray-100 rounded-2xl p-4">
                <h4 className="text-xs font-black text-gray-900 uppercase tracking-widest mb-3">Rekening Tujuan Transfer</h4>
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
                          <button onClick={() => copyToClipboard(account.account_number)} className="text-[#FFFFFF]">
                            {copiedText === account.account_number ? <CheckCircle2 size={14} className="text-emerald-500" /> : <Copy size={14} />}
                          </button>
                        </div>
                        <p className="text-[10px] text-gray-400 uppercase mt-0.5">{account.account_holder_name}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-rose-600">Tidak ada data rekening.</p>
                    <button onClick={fetchBankAccounts} className="text-xs text-gray-700 font-bold flex items-center gap-1">
                      <RefreshCw size={12} /> Muat ulang
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <label className="text-[11px] font-black text-gray-400 uppercase tracking-widest ml-1">Unggah Bukti Transfer *</label>
                <p className="text-xs text-gray-400 ml-1">Wajib diunggah untuk verifikasi pembayaran.</p>
                <div
                  className={`relative h-64 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${dragActive ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : transferProof ? "border-[#8B1E3F]/30 bg-black/5 text-[#8B1E3F]" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"
                    }`}
                  onClick={() => document.getElementById("transfer_proof")?.click()}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  {previewUrl ? (
                    <div className="absolute inset-0 w-full h-full flex flex-col group">
                      <img src={previewUrl} alt="Transfer Proof" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="bg-white text-gray-900 text-[11px] font-bold px-4 py-2 rounded-full shadow-lg">Ganti Foto</span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center px-6">
                      <div className="w-16 h-16 rounded-3xl bg-white shadow-sm flex items-center justify-center text-[#8B1E3F] mb-4 group-hover:scale-110 transition-transform">
                        <Upload size={28} />
                      </div>
                      <span className="text-[14px] font-black text-gray-900">Ketuk, Drag, atau Paste (Ctrl+V) Screenshot</span>
                      <p className="text-[10px] text-gray-400 mt-2">Mendukung JPG, PNG, WEBP (Maks 2MB)</p>
                    </div>
                  )}
                  <input id="transfer_proof" type="file" accept="image/jpeg,image/png,image/webp,image/jpg" className="hidden" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && validateImage(file)) setTransferProof(file);
                    if (e.target) e.target.value = '';
                  }} />
                </div>
              </div>
            </div>
          )}
        </div>
        {error && (
          <div className="bg-rose-50 text-rose-600 text-[11px] font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100">
            <AlertCircle size={14} /> {error}
          </div>
        )}

        {/* Action Area */}
        <div className="pt-6">
          <button
            onClick={handlePayment}
            disabled={isLoading || isPaymentLoading}
            className="w-full bg-[#8B1E3F] hover:bg-[#7A1A37] text-white font-black py-5 rounded-[28px] transition-all shadow-xl shadow-rose-900/20 active:scale-95 flex items-center justify-center gap-3 disabled:opacity-70 disabled:active:scale-100"
          >
            {isLoading || isPaymentLoading ? (
              <>
                <Loader2 className="animate-spin" size={24} />
                <span>Memproses Pembayaran...</span>
              </>
            ) : (
              <span>Selesaikan Pembayaran</span>
            )}
          </button>
        </div>
      </div>
      )}
    </div>


  );
};

export default PackagePaymentPage;
