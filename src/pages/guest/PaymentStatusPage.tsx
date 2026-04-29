import React, { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Loader2, 
  ArrowRight,
  MessageCircle,
  Home,
  QrCode
} from "lucide-react";
import { paymentService } from "../../services/payment.service";
import { useBookingStore } from "../../stores/bookingStore";

const PaymentStatusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentJamaah, resetBooking } = useBookingStore();
  
  const phId = searchParams.get("ph_id");
  const method = searchParams.get("method"); // "transfer"
  
  const [status, setStatus] = useState<"pending" | "success" | "failed" | "expired">("pending");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (method === "transfer") {
      setStatus("pending");
      setLoading(false);
      return;
    }

    if (!phId) {
      navigate("/jadwal-bus");
      return;
    }

    let interval: any;

    const checkStatus = async () => {
      try {
        const response = await paymentService.getQRISStatus(Number(phId));
        if (response.status) {
          setStatus(response.data.status);
          if (response.data.status !== "pending") {
            setLoading(false);
            clearInterval(interval);
          }
        }
      } catch (err) {
        console.error("Status check error", err);
      }
    };

    checkStatus();
    interval = setInterval(checkStatus, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, [phId, method, navigate]);

  const handleFinish = () => {
    resetBooking();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">
      {status === "pending" && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500">
          <div className="w-24 h-24 rounded-[32px] bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
            {method === "transfer" ? <Clock size={48} /> : <Loader2 size={48} className="animate-spin" />}
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#111]">
              {method === "transfer" ? "Menunggu Verifikasi" : "Menunggu Pembayaran"}
            </h2>
            <p className="text-gray-500 max-w-xs mx-auto">
              {method === "transfer" 
                ? "Bukti transfer Anda sedang diverifikasi oleh admin. Kami akan memberitahu Anda via WhatsApp setelah diverifikasi." 
                : "Silakan selesaikan pembayaran di aplikasi mobile banking Anda."}
            </p>
          </div>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500">
          <div className="w-24 h-24 rounded-[32px] bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#111]">Pembayaran Berhasil!</h2>
            <p className="text-gray-500 max-w-xs mx-auto">
              Selamat! Pembayaran Anda telah kami terima. Detail keberangkatan dan tiket QR telah dikirim ke WhatsApp Anda.
            </p>
          </div>
          
          <div className="pt-8 space-y-4 w-full max-w-xs">
            <Link 
              to="/check-in"
              className="flex items-center justify-between w-full bg-[#8B1E3F] text-white p-6 rounded-[28px] font-bold shadow-xl shadow-maroon-900/10"
            >
              <div className="flex items-center gap-3">
                <QrCode size={20} />
                <span>Lihat Tiket QR</span>
              </div>
              <ArrowRight size={20} />
            </Link>
            
            <button 
              onClick={handleFinish}
              className="flex items-center justify-center gap-2 w-full text-gray-400 font-bold py-4 hover:text-[#111] transition-colors"
            >
              <Home size={18} />
              Kembali ke Beranda
            </button>
          </div>
        </div>
      )}

      {status === "failed" && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500">
          <div className="w-24 h-24 rounded-[32px] bg-red-50 text-red-500 flex items-center justify-center mx-auto">
            <XCircle size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#111]">Pembayaran Gagal</h2>
            <p className="text-gray-500 max-w-xs mx-auto">
              Maaf, terjadi kendala saat memproses pembayaran Anda. Silakan hubungi admin kami.
            </p>
          </div>
          <div className="pt-8 w-full max-w-xs">
            <a 
              href="https://wa.me/628123456789"
              className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white p-6 rounded-[28px] font-bold shadow-xl shadow-green-900/10"
            >
              <MessageCircle size={20} />
              Hubungi WhatsApp Admin
            </a>
          </div>
        </div>
      )}

      {/* Background decoration */}
      <div className="fixed bottom-0 left-0 w-full overflow-hidden opacity-[0.03] pointer-events-none">
         <h1 className="text-[20vw] font-black text-[#8B1E3F] whitespace-nowrap -mb-10">EXIT BY MISYKAT</h1>
      </div>
    </div>
  );
};

export default PaymentStatusPage;
