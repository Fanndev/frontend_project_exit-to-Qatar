import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  Receipt, 
  CreditCard, 
  QrCode, 
  Building2, 
  Copy, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  ArrowRight,
  Loader2,
  Camera
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import { usePayment } from "../../hooks/usePayment";

const InvoiceDetailPage: React.FC = () => {
  const { currentInvoice, currentJamaah, selectedPaket } = useBookingStore();
  const { createQRIS, uploadProof, loading, error: paymentError } = usePayment();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState<"qris" | "transfer" | null>(null);
  const [paymentType, setPaymentType] = useState<"dp" | "full">("full");
  const [qrisData, setQrisData] = useState<{ ph_id: number; qr_string: string; amount: number } | null>(null);
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!currentInvoice) {
      navigate("/jadwal-bus");
    }
  }, [currentInvoice, navigate]);

  if (!currentInvoice || !currentJamaah || !selectedPaket) return null;

  const handleCreateQRIS = async () => {
    try {
      const response = await createQRIS(currentInvoice.id, paymentType);
      if (response.status) {
        setQrisData(response.data);
      }
    } catch (err) {
      console.error("QRIS Error", err);
    }
  };

  const handleUploadProof = async () => {
    if (!transferProof) return;
    try {
      await uploadProof({
        invoice_id: currentInvoice.id,
        payment_type: paymentType,
        transfer_proof: transferProof,
      });
      // Show success state or redirect
      navigate("/payment-status?method=transfer");
    } catch (err) {
      console.error("Upload Error", err);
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
        <button onClick={() => navigate("/jadwal-bus")} className="p-2 -ml-2 text-gray-500">
          <ChevronLeft size={24} />
        </button>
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
              <h2 className="text-4xl font-black text-[#111]">SR {Number(currentInvoice.total_amount).toLocaleString()}</h2>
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
              <span className="text-lg font-black text-[#111]">SR {Number(currentInvoice.total_amount).toLocaleString()}</span>
            </button>
            <button 
              onClick={() => setPaymentType("dp")}
              className={`p-6 rounded-[28px] border-2 transition-all flex flex-col gap-2 ${paymentType === "dp" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white"}`}
            >
              <span className={`text-[10px] font-black uppercase tracking-widest ${paymentType === "dp" ? "text-[#8B1E3F]" : "text-gray-400"}`}>Bayar DP</span>
              <span className="text-lg font-black text-[#111]">SR {Number(currentInvoice.dp_amount).toLocaleString()}</span>
            </button>
          </div>
        </div>

        {/* Payment Method Selection */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-[#111] px-1">Pilih Metode Pembayaran</h3>
          
          <div className="space-y-3">
            {/* QRIS */}
            <div 
              onClick={() => { setPaymentMethod("qris"); setQrisData(null); }}
              className={`p-6 rounded-[28px] border-2 cursor-pointer transition-all flex items-center justify-between ${paymentMethod === "qris" ? "border-[#8B1E3F] bg-[#8B1E3F]/5" : "border-gray-100 bg-white hover:border-gray-200"}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center">
                  <QrCode size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-[#111]">QRIS</h4>
                  <p className="text-xs text-gray-400 font-medium">Auto-verifikasi cepat</p>
                </div>
              </div>
              <ArrowRight size={20} className={paymentMethod === "qris" ? "text-[#8B1E3F]" : "text-gray-300"} />
            </div>

            {/* Bank Transfer */}
            <div 
              onClick={() => { setPaymentMethod("transfer"); setQrisData(null); }}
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
          </div>
        </div>

        {/* QRIS Display */}
        {paymentMethod === "qris" && (
          <div className="bg-white rounded-[32px] p-8 border-2 border-[#8B1E3F]/10 space-y-6 text-center animate-in slide-in-from-bottom-4 duration-500">
            {!qrisData ? (
              <button 
                onClick={handleCreateQRIS}
                disabled={loading}
                className="w-full bg-[#8B1E3F] text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="animate-spin" /> : "Generate QRIS Sekarang"}
              </button>
            ) : (
              <>
                <div className="flex flex-col items-center gap-2">
                  <h4 className="font-black text-xl text-[#111]">Scan QRIS</h4>
                  <p className="text-sm text-gray-500 font-medium">Silakan scan kode QR di bawah ini</p>
                </div>
                
                <div className="bg-white p-4 border-2 border-gray-100 rounded-3xl inline-block shadow-inner mx-auto">
                   <img 
                     src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrisData.qr_string)}`}
                     alt="QRIS"
                     className="w-48 h-48"
                   />
                </div>

                <div className="bg-orange-50 p-4 rounded-2xl flex items-center justify-center gap-3">
                  <Clock size={18} className="text-orange-500" />
                  <span className="text-sm font-bold text-orange-700">Berlaku selama 15 menit</span>
                </div>

                <button 
                  onClick={() => navigate(`/payment-status?ph_id=${qrisData.ph_id}`)}
                  className="w-full border-2 border-[#8B1E3F] text-[#8B1E3F] font-bold py-4 rounded-2xl"
                >
                  Cek Status Pembayaran
                </button>
              </>
            )}
          </div>
        )}

        {/* Bank Transfer Details */}
        {paymentMethod === "transfer" && (
          <div className="bg-white rounded-[32px] p-8 border-2 border-[#8B1E3F]/10 space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-6">
              <h4 className="font-bold text-[#111] text-center">Rekening Pembayaran</h4>
              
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
                  onChange={(e) => setTransferProof(e.target.files?.[0] || null)} 
                />
              </div>
            </div>

            <button 
              onClick={handleUploadProof}
              disabled={loading || !transferProof}
              className="w-full bg-[#8B1E3F] hover:bg-[#7a1a36] disabled:bg-gray-300 text-white font-bold py-5 rounded-[24px] text-[16px] shadow-xl shadow-maroon-900/10 transition-all flex items-center justify-center gap-3"
            >
              {loading ? <Loader2 className="animate-spin" /> : "Konfirmasi Pembayaran"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default InvoiceDetailPage;
