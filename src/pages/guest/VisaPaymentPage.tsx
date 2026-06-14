import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  Receipt, 
  ArrowRight,
  Loader2,
  Camera,
  Building2,
  CheckCircle2,
  Copy,
} from "lucide-react";
import useVisaStore from "../../stores/useVisaStore";

const VisaPaymentPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { currentVisa, getPublicVisaDetail, payVisa, isLoading } = useVisaStore();

  const [paymentType, setPaymentType] = useState<"dp" | "full">("full");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [isCopied, setIsCopied] = useState(false);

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

  const handleUploadProof = async () => {
    if (!transferProof || !amount) return;
    try {
      await payVisa(id as string, {
        payment_type: paymentType,
        payment_method: "manual_transfer",
        amount: amount,
        payment_proof: transferProof,
      });
      // Sukses, muat ulang data untuk melihat status baru
      getPublicVisaDetail(id as string);
    } catch (err) {
      console.error("Upload Error", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, "");
    setAmount(rawValue);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-32">
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-6 flex items-center gap-4 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <button onClick={() => navigate("/")} className="p-2 -ml-2 text-gray-500">
          <ChevronLeft size={24} />
        </button>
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
              className="mt-4 w-full bg-gray-900 text-white font-bold py-4 rounded-2xl"
            >
              Kembali ke Beranda
            </button>
          </div>
        ) : (
          <>
            {/* Payment Type Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-[#111] px-1">Pilih Nominal Pembayaran</h3>
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setPaymentType("full")}
                  className={`p-6 rounded-[28px] border-2 transition-all flex flex-col gap-2 ${paymentType === "full" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white"}`}
                >
                  <span className={`text-[10px] font-black uppercase tracking-widest ${paymentType === "full" ? "text-[#8B1E3F]" : "text-gray-400"}`}>Bayar Lunas</span>
                  <span className="text-lg font-black text-[#111]">Rp {Number(currentVisa.visa_price).toLocaleString('id-ID')}</span>
                </button>
                <button 
                  onClick={() => setPaymentType("dp")}
                  className={`p-6 rounded-[28px] border-2 transition-all flex flex-col gap-2 ${paymentType === "dp" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white"}`}
                >
                  <span className={`text-[10px] font-black uppercase tracking-widest ${paymentType === "dp" ? "text-[#8B1E3F]" : "text-gray-400"}`}>Bayar DP</span>
                  <span className="text-lg font-black text-[#111]">Rp {Number(currentVisa.visa_dp).toLocaleString('id-ID')}</span>
                </button>
              </div>
            </div>

            {/* Bank Transfer Details */}
            <div className="bg-white rounded-[32px] p-8 border-2 border-[#8B1E3F]/10 space-y-8 animate-in slide-in-from-bottom-4 duration-500">
              <div className="space-y-6">
                <h4 className="font-bold text-[#111] text-center">Transfer Bank Manual</h4>
                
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
                        {isCopied ? <CheckCircle2 size={18} className="text-emerald-500" /> : <Copy size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Atas Nama</span>
                    <span className="font-black text-[#111]">MISYKAT TOUR & TRAVEL</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-sm text-gray-700">Nominal yang Ditransfer</h4>
                <div className="relative">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 font-bold">Rp</span>
                  <input 
                    type="text" 
                    placeholder="Masukkan nominal transfer"
                    className="w-full bg-gray-50 border-none rounded-[22px] py-4 pl-14 pr-6 outline-none focus:ring-2 focus:ring-[#8B1E3F]/20 transition-all font-bold text-gray-900 placeholder:text-gray-300"
                    value={amount ? Number(amount).toLocaleString('id-ID') : ''}
                    onChange={handleAmountChange}
                  />
                </div>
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
                      <span className="text-xs font-bold text-gray-400">Klik untuk upload bukti (Wajib)</span>
                    </>
                  )}
                  <input 
                    id="proof" 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={(e) => setTransferProof(e.target.files?.[0] || null)} 
                  />
                </div>
              </div>

              <button 
                onClick={handleUploadProof}
                disabled={isLoading || !transferProof || !amount}
                className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] disabled:bg-gray-300 text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-maroon-900/10 transition-all flex items-center justify-center gap-3"
              >
                {isLoading ? <Loader2 className="animate-spin" /> : "Konfirmasi Pembayaran"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default VisaPaymentPage;
