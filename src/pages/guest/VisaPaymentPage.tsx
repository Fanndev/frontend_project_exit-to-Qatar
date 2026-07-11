import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  Receipt, 
  Loader2,
  Camera,
  Building2,
  CheckCircle2,
  Copy,
  Landmark,
} from "lucide-react";
import useVisaStore from "../../stores/useVisaStore";

type PaymentMethodType = "manual_transfer" | "payment_gateway";
type PaymentType = "dp" | "full" | "lunas";

const VisaPaymentPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentVisa, getPublicVisaDetail, payVisa, isLoading } = useVisaStore();

  const [paymentType, setPaymentType] = useState<PaymentType>("lunas");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("payment_gateway");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [manualAmount, setManualAmount] = useState<string>("");
  const [copiedText, setCopiedText] = useState<string | null>(null);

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
      setTransferProof(e.dataTransfer.files[0]);
    }
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (paymentMethod !== "manual_transfer") return;
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        setTransferProof(e.clipboardData.files[0]);
      }
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [paymentMethod]);

  useEffect(() => {
    if (id) {
      getPublicVisaDetail(id);
    }
  }, [id, getPublicVisaDetail]);

  if (isLoading && !currentVisa) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <Loader2 className="animate-spin text-[#8B1E3F]" size={48} />
      </div>
    );
  }

  if (!currentVisa) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9FA] p-6 text-center space-y-4">
        <h2 className="text-2xl font-black text-gray-900">Visa Tidak Ditemukan</h2>
        <button onClick={() => navigate("/")} className="bg-[#8B1E3F] text-white px-6 py-3 rounded-xl font-bold">Kembali ke Beranda</button>
      </div>
    );
  }

  const isPaid = currentVisa.payment_status === "paid" || currentVisa.payment_status === "partial" && currentVisa.payment_method;

  const requiresProof = paymentMethod === "manual_transfer";
  const requiresAmount = paymentMethod === "manual_transfer";

  const handlePayment = async () => {
    if (requiresProof && !transferProof) {
      return;
    }
    
    // Auto-calculate the amount to be sent silently to fulfill backend requirements
    let calculatedAmount: string | number = (paymentType === "full" || paymentType === "lunas") ? currentVisa.visa_price : currentVisa.visa_dp;

    if (paymentMethod === "manual_transfer") {
      calculatedAmount = manualAmount || activeAmount;
    }
    
    try {
      const res = await payVisa(id as string, {
        payment_type: paymentType,
        payment_method: paymentMethod === "manual_transfer" ? "bank_transfer" : paymentMethod,
        // Send amount only if the backend requires it for the selected method
        amount: requiresAmount ? calculatedAmount : undefined,
        payment_proof: requiresProof ? transferProof : undefined,
      });
      
      if (paymentMethod === "payment_gateway" && res && res.data && res.data.redirect_url) {
        window.location.href = res.data.redirect_url;
        return;
      }
      
      // Reload data to show success state
      await getPublicVisaDetail(id as string);
    } catch (err) {
      console.error("Payment Error", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const activeAmount = (paymentType === "full" || paymentType === "lunas") ? currentVisa.visa_price : currentVisa.visa_dp;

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
          <h1 className="text-xl font-bold text-[#111]">Pembayaran Visa</h1>
          <p className="text-xs text-gray-400 font-medium">#{id}</p>
        </div>
      </div>

      <div className="p-6 space-y-8 max-w-2xl mx-auto">
        {/* Invoice Summary Card */}
        <div className="bg-white rounded-[32px] p-8 shadow-sm border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#8B1E3F]/5 rounded-bl-[100px] -mr-8 -mt-8" />
          
          <div className="flex justify-between items-start mb-8 relative z-10">
            <div>
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Total Biaya Visa</p>
              <h2 className="text-4xl font-black text-[#111]">Rp {Number(currentVisa.visa_price).toLocaleString('id-ID')}</h2>
            </div>
            <div className="bg-[#8B1E3F]/10 text-[#8B1E3F] p-3 rounded-2xl">
              <Receipt size={24} />
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-dashed border-gray-200">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Pemohon</span>
              <span className="text-sm font-bold text-[#111]">{currentVisa.full_name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">No Paspor</span>
              <span className="text-sm font-bold text-[#111]">{currentVisa.passport_number}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Gelombang</span>
              <span className="text-sm font-bold text-[#111]">{currentVisa.wave_name} - {currentVisa.package_name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-500">Status Pembayaran</span>
              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                currentVisa.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-600' :
                currentVisa.payment_status === 'partial' ? 'bg-amber-100 text-amber-600' :
                'bg-rose-100 text-rose-600'
              }`}>
                {currentVisa.payment_status}
              </span>
            </div>
          </div>
        </div>

        {isPaid ? (
          <div className="bg-white rounded-[32px] p-8 border border-emerald-100 shadow-sm text-center space-y-4 animate-in slide-in-from-bottom-4 duration-500">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-black text-[#111]">Pembayaran Dalam Proses / Lunas</h3>
            <p className="text-sm text-gray-500 font-medium leading-relaxed">
              Kami telah menerima informasi pembayaran Anda. Jika status masih belum lunas sepenuhnya, mohon tunggu verifikasi dari tim kami.
            </p>
            <button 
              onClick={() => navigate("/")}
              className="mt-4 w-full bg-gray-950 hover:bg-gray-900 transition-colors text-white font-bold py-4 rounded-2xl"
            >
              Kembali ke Beranda
            </button>
          </div>
        ) : (
          <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            {/* 1. Payment Type Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-[#111] px-1">1. Pilih Nominal Pembayaran</h3>
              <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={() => setPaymentType("lunas")}
                  className={`p-6 rounded-[28px] border-2 transition-all flex flex-col gap-2 text-left ${paymentType === "lunas" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-300"}`}
                >
                  <span className={`text-[10px] font-black uppercase tracking-widest ${paymentType === "lunas" ? "text-[#8B1E3F]" : "text-gray-400"}`}>Bayar Lunas</span>
                  <span className="text-lg font-black text-[#111]">Rp {Number(currentVisa.visa_price).toLocaleString('id-ID')}</span>
                </button>
              </div>
            </div>

            {/* 2. Payment Method Selection */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-[#111] px-1">2. Pilih Metode Pembayaran</h3>
              </div>
              {/* Visa Only: Only digital payment channels — no Cash option */}
              <div className="space-y-3">
                {/* Transfer Bank Manual */}
                <div
                  onClick={() => setPaymentMethod("manual_transfer")}
                  className={`p-5 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${
                    paymentMethod === "manual_transfer" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      paymentMethod === "manual_transfer" ? "bg-[#8B1E3F] text-white" : "bg-blue-50 text-blue-500"
                    }`}>
                      <Landmark size={22} />
                    </div>
                    <div>
                      <h4 className={`font-black text-sm ${
                        paymentMethod === "manual_transfer" ? "text-[#8B1E3F]" : "text-gray-900"
                      }`}>Transfer Manual</h4>
                      <p className="text-xs text-gray-400 font-medium">Kirim ke rekening, upload bukti transfer</p>
                    </div>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === "manual_transfer" ? "border-[#8B1E3F]" : "border-gray-200"
                  }`}>
                    {paymentMethod === "manual_transfer" && <div className="w-3 h-3 rounded-full bg-[#8B1E3F]" />}
                  </div>
                </div>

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
                      <p className="text-xs text-gray-400 font-medium">Bayar instan via QRIS / VA (Midtrans)</p>
                    </div>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    paymentMethod === "payment_gateway" ? "border-[#8B1E3F]" : "border-gray-200"
                  }`}>
                    {paymentMethod === "payment_gateway" && <div className="w-3 h-3 rounded-full bg-[#8B1E3F]" />}
                  </div>
                </div>

                {/* Notice: Cash is disabled for Visa Only */}
                <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-100 rounded-[20px]">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-500 flex items-center justify-center shrink-0">
                    <Building2 size={16} />
                  </div>
                  <p className="text-xs font-medium text-amber-700 leading-relaxed">
                    Pembayaran <strong>tunai (cash)</strong> tidak tersedia untuk layanan Visa Only.
                    Gunakan Transfer atau Payment Gateway di atas.
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Instruction & Upload Area */}
            <div className="bg-white rounded-[32px] p-8 border-2 border-[#8B1E3F]/10 space-y-8">
              
              {/* Method Instructions */}
              {paymentMethod === "manual_transfer" && (
                <div className="space-y-6">
                  <h4 className="font-bold text-[#111] text-center">Instruksi Transfer Bank</h4>
                  
                  <div className="text-center space-y-2">
                    <p className="text-sm text-gray-500 font-medium">Silakan transfer dengan nominal berikut:</p>
                    <div className="bg-gray-50 px-8 py-4 rounded-3xl inline-block font-black text-2xl text-[#8B1E3F]">
                      Rp {Number(activeAmount).toLocaleString('id-ID')}
                    </div>
                  </div>

                  <div className="p-6 bg-gray-50 rounded-3xl space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Bank</span>
                      <span className="font-black text-[#111]">BANK SYARIAH INDONESIA</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Nomor Rekening</span>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-[#111] text-lg">7123456789</span>
                        <button onClick={() => copyToClipboard("7123456789")} className="text-[#8B1E3F] p-1">
                          {copiedText === "7123456789" ? <CheckCircle2 size={18} className="text-emerald-500" /> : <Copy size={18} />}
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Atas Nama</span>
                      <span className="font-black text-[#111]">MISYKAT TOUR & TRAVEL</span>
                    </div>
                  </div>
                  <div className="pt-2">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-widest block mb-2 ml-1">Nominal yang Ditransfer (Termasuk Kode Unik Jika Ada)</label>
                    <input 
                      type="number" 
                      value={manualAmount}
                      onChange={(e) => setManualAmount(e.target.value)}
                      placeholder={`Contoh: ${Number(activeAmount) + 12}`}
                      className="w-full px-5 py-4 rounded-[20px] border-2 border-gray-100 focus:border-[#8B1E3F] focus:ring-4 focus:ring-[#8B1E3F]/10 outline-none font-bold text-gray-900 transition-all"
                    />
                  </div>
                </div>
              )}

{/* Cash option removed for Visa Only — digital channels only */}

              {/* Upload Proof Area - Conditionally Rendered */}
              {(paymentMethod === "manual_transfer") && (
                <div className="space-y-4 pt-6 border-t border-gray-100">
                  <h4 className="font-bold text-sm text-gray-700">Upload Bukti Pembayaran</h4>
                  <div 
                    className={`relative h-64 rounded-[40px] border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer ${
                      dragActive ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : transferProof ? "border-[#8B1E3F]/30 bg-black/5 text-[#8B1E3F]" : "border-gray-200 bg-gray-50 hover:border-[#8B1E3F]/30"
                    }`}
                    onClick={() => document.getElementById("proof")?.click()}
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
                          <Camera size={28} />
                        </div>
                        <span className="text-[14px] font-black text-gray-900">Ketuk, Drag, atau Paste (Ctrl+V) Screenshot</span>
                        <p className="text-[10px] text-gray-400 mt-2">Mendukung JPG, PNG, WEBP (Maks 5MB)</p>
                      </div>
                    )}
                    <input 
                      id="proof" 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => {
                        setTransferProof(e.target.files?.[0] || null);
                        if (e.target) e.target.value = '';
                      }} 
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button 
                onClick={handlePayment}
                disabled={isLoading || (paymentMethod === "manual_transfer" && !transferProof)}
                className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-maroon-900/10 transition-all flex items-center justify-center gap-3"
              >
                {isLoading ? (
                  <Loader2 className="animate-spin" />
                ) : "DAFTAR SEKARANG"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VisaPaymentPage;

