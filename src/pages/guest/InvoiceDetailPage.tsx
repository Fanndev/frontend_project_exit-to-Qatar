import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  Receipt,
  ArrowRight,
  Loader2,
  Camera,
  Building2,
  CheckCircle2,
  Copy,
  AlertCircle,
  RefreshCw,
  Banknote,
  MapPin,
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { useJamaahStore } from "../../stores/useJamaahStore";
import { usePayment } from "../../hooks/usePayment";
import api from "../../services/axios";
import { toast } from "react-toastify";

const InvoiceDetailPage: React.FC = () => {
  const { currentInvoice, currentJamaah, selectedPaket } = useBookingStore();
  const { selectPaymentMethod } = useJamaahStore();
  const { uploadProof, loading } = usePayment();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState<"payment_gateway" | "transfer" | "cash" | null>(null);
  const [paymentType, setPaymentType] = useState<"dp" | "full">("full");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [isLoadingBanks, setIsLoadingBanks] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [penjemputanAddress, setPenjemputanAddress] = useState("");

  const fetchBankAccounts = useCallback(async () => {
    setIsLoadingBanks(true);
    try {
      const response = await api.get("/v1/payment/bank-accounts/");
      const data = response.data?.data ?? response.data?.results ?? (Array.isArray(response.data) ? response.data : []);
      setBankAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch bank accounts", err);
    } finally {
      setIsLoadingBanks(false);
    }
  }, []);

  useEffect(() => {
    if (!currentInvoice) {
      navigate("/jadwal-bus");
    }
  }, [currentInvoice, navigate]);

  if (!currentInvoice || !currentJamaah || !selectedPaket) return null;

  const handleCreatePaymentGateway = async () => {
    try {
      const response = await selectPaymentMethod({
        invoice_number: currentInvoice.invoice_number,
        payment_method: "payment_gateway",
        payment_type: paymentType
      });
      if (response && response.data && response.data.redirect_url) {
        window.location.href = response.data.redirect_url;
      }
    } catch (err) {
      console.error("Payment Gateway Error", err);
    }
  };

  // 2MB Guard — mencegah HTTP 413
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran file maksimal adalah 2MB untuk mencegah kegagalan unggah.");
      return;
    }
    setUploadError(null);
    setTransferProof(file);
  };

  const handleUploadProof = async () => {
    if (!transferProof) return;
    setUploadError(null);
    try {
      await uploadProof({
        invoice_id: currentInvoice.id,
        payment_type: paymentType,
        transfer_proof: transferProof,
      });
      navigate("/payment-status?method=transfer");
    } catch (err: any) {
      console.error("Upload Error", err);
      setUploadError(err?.response?.data?.message || "Gagal upload bukti transfer. Silakan coba lagi.");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-32">
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center gap-4 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <span
          role="button"
          onClick={() => navigate("/jadwal-bus")}
          className="p-2 -ml-2 text-gray-500 hover:bg-gray-50 rounded-full transition-colors cursor-pointer flex items-center justify-center"
        >
          <ChevronLeft size={24} />
        </span>
        <div>
          <h1 className="text-xl font-bold text-[#111]">Pembayaran</h1>
          <p className="text-xs text-gray-400 font-medium">{currentInvoice.invoice_number}</p>
        </div>
      </div>

      <div className="p-6 space-y-8 max-w-2xl mx-auto">
        {/* Invoice Summary Card */}
        <div className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#8B1E3F]/5 rounded-bl-[100px] -mr-8 -mt-8" />
          
          <div className="flex justify-between items-start mb-8 relative z-10">
            <div>
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Total Tagihan</p>
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-2">
                <h2 className="text-3xl sm:text-4xl font-black text-[#111]">Rp {Number(currentInvoice.total_amount).toLocaleString("id-ID")}</h2>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200 self-start sm:self-auto">
                  🇸🇦 SAR {Math.round(Number(currentInvoice.total_amount) / 4200).toLocaleString('id-ID')}
                </span>
              </div>
            </div>
            <div className="bg-[#8B1E3F]/10 text-[#8B1E3F] p-3 rounded-2xl">
              <Receipt size={24} />
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-dashed border-gray-200">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Jamaah</span>
              <span className="text-sm font-bold text-[#111]">{currentJamaah.full_name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Paket</span>
              <span className="text-sm font-bold text-[#111]">{selectedPaket.name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Status</span>
              <span className="bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                {currentInvoice.status.replace("_", " ")}
              </span>
            </div>
          </div>
        </div>

        {/* Payment Type Selection */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-[#111] px-1">Pilih Nominal Pembayaran</h3>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => setPaymentType("full")}
              className={`p-6 rounded-[28px] border-2 transition-all flex flex-col gap-2 ${paymentType === "full" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white"}`}
            >
              <span className={`text-[10px] font-black uppercase tracking-widest ${paymentType === "full" ? "text-[#8B1E3F]" : "text-gray-400"}`}>Bayar Lunas</span>
              <span className="text-lg font-black text-[#111]">Rp {Number(currentInvoice.remaining_amount ?? currentInvoice.total_amount).toLocaleString("id-ID")}</span>
              <span className="text-xs font-bold text-amber-700">🇸🇦 SAR {Math.round(Number(currentInvoice.remaining_amount ?? currentInvoice.total_amount) / 4200).toLocaleString('id-ID')}</span>
            </button>
            <button 
              onClick={() => setPaymentType("dp")}
              className={`p-6 rounded-[28px] border-2 transition-all flex flex-col gap-2 ${paymentType === "dp" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white"}`}
            >
              <span className={`text-[10px] font-black uppercase tracking-widest ${paymentType === "dp" ? "text-[#8B1E3F]" : "text-gray-400"}`}>
                {(currentInvoice.total_amount - (currentInvoice.remaining_amount ?? currentInvoice.total_amount)) >= currentInvoice.dp_amount ? "Bayar Sebagian" : "Bayar DP"}
              </span>
              <span className="text-lg font-black text-[#111]">Rp {Number(currentInvoice.dp_amount).toLocaleString("id-ID")}</span>
              <span className="text-xs font-bold text-amber-700">🇸🇦 SAR {Math.round(Number(currentInvoice.dp_amount) / 4200).toLocaleString('id-ID')}</span>
            </button>
          </div>
        </div>

        {/* Payment Method Selection */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-[#111] px-1">Pilih Metode Pembayaran</h3>
          
          <div className="space-y-3">
            {/* Payment Gateway */}
            <div 
              onClick={() => { setPaymentMethod("payment_gateway"); }}
              className={`p-6 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${paymentMethod === "payment_gateway" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center">
                  <Receipt size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-[#111]">Payment Gateway</h4>
                  <p className="text-xs text-gray-400 font-medium">Pembayaran Otomatis via Midtrans</p>
                </div>
              </div>
              <ArrowRight size={20} className={paymentMethod === "payment_gateway" ? "text-[#8B1E3F]" : "text-gray-300"} />
            </div>

            {/* Bank Transfer */}
            <div 
              onClick={() => { setPaymentMethod("transfer"); fetchBankAccounts(); }}
              className={`p-6 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${paymentMethod === "transfer" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center">
                  <Building2 size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-[#111]">Transfer Bank</h4>
                  <p className="text-xs text-gray-400 font-medium">Upload bukti transfer manual</p>
                </div>
              </div>
              <ArrowRight size={20} className={paymentMethod === "transfer" ? "text-[#8B1E3F]" : "text-gray-300"} />
            </div>

            {/* Cash — only visible for full payment (Logic A: hidden when DP) */}
            {paymentType === "full" && (
              <div 
                onClick={() => setPaymentMethod("cash")}
                className={`p-6 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${paymentMethod === "cash" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
                    <Banknote size={24} />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#111]">Cash / Tunai</h4>
                    <p className="text-xs text-gray-400 font-medium">Bayar tunai di kantor Exit to Qatar</p>
                  </div>
                </div>
                <ArrowRight size={20} className={paymentMethod === "cash" ? "text-[#8B1E3F]" : "text-gray-300"} />
              </div>
            )}
          </div>
        </div>

        {/* Payment Gateway Display */}
        {paymentMethod === "payment_gateway" && (
          <div className="bg-white rounded-[32px] p-8 border-2 border-[#8B1E3F]/10 space-y-6 text-center animate-in slide-in-from-bottom-4 duration-500">
            <button 
              onClick={handleCreatePaymentGateway}
              className="w-full bg-[#8B1E3F] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
            >
              Lanjutkan ke Pembayaran
            </button>
          </div>
        )}

        {/* Bank Transfer Details */}
        {paymentMethod === "transfer" && (
          <div className="bg-white rounded-[32px] p-8 border-2 border-[#8B1E3F]/10 space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-6">
              <h4 className="font-bold text-[#111] text-center">Rekening Pembayaran</h4>
              
              {isLoadingBanks ? (
                <div className="flex items-center justify-center gap-2 text-gray-500 py-4">
                  <Loader2 size={16} className="animate-spin" />
                  <span className="text-sm">Memuat rekening...</span>
                </div>
              ) : bankAccounts.length > 0 ? (
                <div className="space-y-3">
                  {bankAccounts.map((account: any) => (
                    <div key={account.id} className="p-5 bg-gray-50 rounded-3xl space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Bank</span>
                        <span className="font-black text-[#111] text-sm">
                          {account.bank_name === "other" ? account.custom_bank_name : (account.display_bank_name || account.bank_name)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Nomor Rekening</span>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-[#111] text-base font-mono">{account.account_number}</span>
                          <button onClick={() => copyToClipboard(account.account_number)} className="text-[#8B1E3F] p-1">
                            {isCopied ? <CheckCircle2 size={18} className="text-emerald-500" /> : <Copy size={18} />}
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Atas Nama</span>
                        <span className="font-black text-[#111] text-sm">{account.account_holder_name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-4">
                  <p className="text-sm text-gray-400">Tidak ada rekening tersedia.</p>
                  <button onClick={fetchBankAccounts} className="text-xs text-blue-600 font-bold flex items-center gap-1 hover:underline">
                    <RefreshCw size={12} /> Muat Ulang
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-sm text-gray-700">Upload Bukti Transfer</h4>
              <div 
                className={`h-40 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${transferProof ? "border-emerald-200 bg-emerald-50" : "border-gray-200 bg-gray-50 hover:border-[#8B1E3F]/30"}`}
                onClick={() => document.getElementById("proof")?.click()}
              >
                {transferProof ? (
                  <>
                    <CheckCircle2 size={32} className="text-emerald-500 mb-2" />
                    <span className="text-xs font-bold text-emerald-700 px-4 text-center truncate w-full">{transferProof.name}</span>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-gray-400 mb-2 shadow-sm">
                      <Camera size={20} />
                    </div>
                    <span className="text-xs font-bold text-gray-400">Klik untuk upload bukti</span>
                  </>
                )}
                <input 
                  id="proof" 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
              </div>
            </div>

            {uploadError && (
              <div className="flex items-center gap-2 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold p-3 rounded-2xl">
                <AlertCircle size={14} />
                {uploadError}
              </div>
            )}

            <button 
              onClick={handleUploadProof}
              disabled={loading || !transferProof}
              className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] disabled:bg-gray-300 text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-maroon-900/10 transition-all flex items-center justify-center gap-3"
            >
              {loading ? <Loader2 className="animate-spin" /> : "Konfirmasi Pembayaran"}
            </button>
          </div>
        )}
        {/* Cash: Penjemputan Accordion (Logic C) */}
        {paymentMethod === "cash" && (
          <div className="bg-white rounded-[32px] p-8 border-2 border-[#8B1E3F]/10 space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
                <Banknote size={20} />
              </div>
              <div>
                <h4 className="font-bold text-[#111]">Pembayaran Tunai</h4>
                <p className="text-xs text-gray-400 font-medium">Tim kami akan menghubungi Anda untuk konfirmasi.</p>
              </div>
            </div>

            {/* Penjemputan Address - mandatory */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[11px] font-black text-gray-500 uppercase tracking-widest">
                <MapPin size={14} className="text-[#8B1E3F]" />
                Alamat Penjemputan *
              </label>
              <textarea
                rows={3}
                placeholder="Masukkan alamat lengkap untuk penjemputan pembayaran..."
                value={penjemputanAddress}
                onChange={(e) => setPenjemputanAddress(e.target.value)}
                className="w-full bg-gray-50 rounded-[20px] py-4 px-5 text-sm font-medium text-gray-900 placeholder:text-gray-300 border border-gray-100 focus:outline-none focus:border-[#8B1E3F]/40 focus:ring-2 focus:ring-[#8B1E3F]/10 resize-none transition-all"
              />
              {!penjemputanAddress.trim() && (
                <p className="text-[11px] text-rose-500 font-bold flex items-center gap-1 ml-1">
                  <AlertCircle size={12} /> Alamat penjemputan wajib diisi untuk pembayaran tunai.
                </p>
              )}
            </div>

            <button
              disabled={!penjemputanAddress.trim()}
              className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] disabled:bg-gray-200 disabled:shadow-none text-white font-bold py-5 rounded-[24px] text-[15px] shadow-xl shadow-rose-900/10 transition-all flex items-center justify-center gap-3"
              onClick={() => {
                // Cash is confirmed — typically navigate to a confirmation screen or call an API
                // For now we route to payment-status
                if (penjemputanAddress.trim()) {
                  navigate("/payment-status?method=cash");
                }
              }}
            >
              Konfirmasi Pembayaran Tunai
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default InvoiceDetailPage;
