import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import usePaymentStore from "../../stores/paymentStore";
import api from "../../services/axios";

type PaymentMethodType = "cash" | "bank_transfer" | "payment_gateway";
type PaymentType = "dp" | "full";

const PackagePaymentPage: React.FC = () => {
  const { invoice } = useParams<{ invoice: string }>();
  const navigate = useNavigate();
  const { selectedPaket } = useBookingStore();
  const { selectPaymentMethod, isLoading } = useJamaahStore();
  const { uploadGenericProof, isLoading: isPaymentLoading } = usePaymentStore();

  const [paymentType, setPaymentType] = useState<PaymentType>("dp");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("payment_gateway");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [isLoadingBankAccounts, setIsLoadingBankAccounts] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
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

  // Set default payment type based on package
  useEffect(() => {
    if (selectedPaket) {
      const isDpAvailable = selectedPaket.dp ? parseFloat(selectedPaket.dp.toString()) > 0 : false;
      if (!isDpAvailable) {
        setPaymentType("full");
      }
    }
  }, [selectedPaket]);

  // Fetch Bank Accounts for manual transfer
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

  const handlePayment = async () => {
    setError(null);
    if (!invoice) return;

    if (paymentMethod === "bank_transfer" && !transferProof) {
      setError("Bukti transfer wajib diunggah.");
      return;
    }

    if (paymentMethod === "payment_gateway") {
      const activeAmount = parseFloat(paymentType === "dp" ? (selectedPaket.dp?.toString() || "0") : (selectedPaket.price?.toString() || "0"));
      if (activeAmount < 10000) {
        setError("Nominal pembayaran melalui Payment Gateway minimal harus Rp 10.000.");
        return;
      }
    }

    try {
      // Step 1: Select payment method
      const selectRes = await selectPaymentMethod({
        invoice_number: invoice,
        payment_method: paymentMethod,
        payment_type: paymentType,
      });

      if (paymentMethod === "payment_gateway" && selectRes && selectRes.data && selectRes.data.redirect_url) {
        window.location.href = selectRes.data.redirect_url;
        return;
      }

      // Step 2: Upload proof if manual transfer
      if (paymentMethod === "bank_transfer" && transferProof) {
        const uploadRes = await uploadGenericProof({
          invoice_number: invoice,
          payment_type: paymentType,
          payment_method: "bank_transfer",
          photo: transferProof,
        });

        if (!uploadRes) {
          setError("Gagal mengunggah bukti transfer. Silakan coba lagi.");
          return;
        }
      }

      // Done
      navigate("/invoice-detail");
    } catch (err: any) {
      console.error("Payment Error", err);
      setError("Terjadi kesalahan saat memproses pembayaran. Silakan coba lagi.");
    }
  };

  const isDpAvailable = selectedPaket.dp && parseFloat(selectedPaket.dp.toString()) > 0;

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-32">
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center gap-4 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <span
          role="button"
          onClick={() => navigate("/")}
          className="p-2 -ml-2 text-gray-500 hover:bg-gray-50 rounded-full transition-colors cursor-pointer flex items-center justify-center"
        >
          <ChevronLeft size={24} />
        </span>
        <div>
          <h1 className="text-xl font-bold text-[#111]">Pembayaran Paket</h1>
          <p className="text-xs text-gray-400 font-medium">#{invoice}</p>
        </div>
      </div>

      <div className="p-6 space-y-8 max-w-2xl mx-auto">
        {/* Invoice Summary Card */}
        <div className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#8B1E3F]/5 rounded-bl-[100px] -mr-8 -mt-8" />
          
          <div className="flex justify-between items-start mb-8 relative z-10">
            <div>
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Total Harga Paket</p>
              <h2 className="text-4xl font-black text-[#111]">Rp {Number(selectedPaket.price).toLocaleString('id-ID')}</h2>
            </div>
            <div className="bg-[#8B1E3F]/10 text-[#8B1E3F] p-3 rounded-2xl">
              <Receipt size={24} />
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-dashed border-gray-200">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Paket Terpilih</span>
              <span className="text-sm font-bold text-[#111]">{selectedPaket.name}</span>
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
                    className={`p-5 rounded-[28px] border-2 text-left flex flex-col justify-between transition-all ${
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
                    className={`p-5 rounded-[28px] border-2 text-left flex flex-col justify-between transition-all ${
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

          {/* 2. Payment Method Selection */}
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-bold text-[#111] px-1">2. Pilih Metode Pembayaran</h3>
            </div>
            <div className="space-y-3">
              {/* Payment Gateway */}
              <div
                onClick={() => setPaymentMethod("payment_gateway")}
                className={`p-5 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${
                  paymentMethod === "payment_gateway" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    paymentMethod === "payment_gateway" ? "bg-[#8B1E3F] text-white" : "bg-orange-50 text-orange-500"
                  }`}>
                    <Receipt size={22} />
                  </div>
                  <div>
                    <h4 className={`font-black text-sm ${
                      paymentMethod === "payment_gateway" ? "text-[#8B1E3F]" : "text-gray-900"
                    }`}>Payment Gateway</h4>
                    <p className="text-xs text-gray-400 font-medium">QRIS / VA (Midtrans)</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  paymentMethod === "payment_gateway" ? "border-[#8B1E3F]" : "border-gray-200"
                }`}>
                  {paymentMethod === "payment_gateway" && <div className="w-3 h-3 rounded-full bg-[#8B1E3F]" />}
                </div>
              </div>

              {/* Transfer Manual */}
              <div
                onClick={() => setPaymentMethod("bank_transfer")}
                className={`p-5 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${
                  paymentMethod === "bank_transfer" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    paymentMethod === "bank_transfer" ? "bg-[#8B1E3F] text-white" : "bg-blue-50 text-blue-500"
                  }`}>
                    <Building2 size={22} />
                  </div>
                  <div>
                    <h4 className={`font-black text-sm ${
                      paymentMethod === "bank_transfer" ? "text-[#8B1E3F]" : "text-gray-900"
                    }`}>Transfer Manual Bank</h4>
                    <p className="text-xs text-gray-400 font-medium">Transfer ke rekening admin</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  paymentMethod === "bank_transfer" ? "border-[#8B1E3F]" : "border-gray-200"
                }`}>
                  {paymentMethod === "bank_transfer" && <div className="w-3 h-3 rounded-full bg-[#8B1E3F]" />}
                </div>
              </div>

              {/* Cash */}
              <div
                onClick={() => setPaymentMethod("cash")}
                className={`p-5 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${
                  paymentMethod === "cash" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                    paymentMethod === "cash" ? "bg-[#8B1E3F] text-white" : "bg-emerald-50 text-emerald-500"
                  }`}>
                    <Banknote size={22} />
                  </div>
                  <div>
                    <h4 className={`font-black text-sm ${
                      paymentMethod === "cash" ? "text-[#8B1E3F]" : "text-gray-900"
                    }`}>Pembayaran Tunai</h4>
                    <p className="text-xs text-gray-400 font-medium">Bayar di kantor</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  paymentMethod === "cash" ? "border-[#8B1E3F]" : "border-gray-200"
                }`}>
                  {paymentMethod === "cash" && <div className="w-3 h-3 rounded-full bg-[#8B1E3F]" />}
                </div>
              </div>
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
                    className={`relative h-64 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${
                      dragActive ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : transferProof ? "border-[#8B1E3F]/30 bg-black/5 text-[#8B1E3F]" : "border-gray-100 bg-gray-50 hover:bg-gray-100/50"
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
                        <p className="text-[10px] text-gray-400 mt-2">Mendukung JPG, PNG, WEBP (Maks 5MB)</p>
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
      </div>
    </div>
  );
};

export default PackagePaymentPage;
