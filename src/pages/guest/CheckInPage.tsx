import React from "react";
import { useNavigate } from "react-router-dom";
import { 
  ChevronLeft, 
  QrCode, 
  MapPin, 
  Bus, 
  User, 
  Calendar,
  Download,
  Share2,
  Info,
  AlertCircle,
  Clock,
} from "lucide-react";
import { useBookingStore } from "../../stores/bookingStore";
import Footer from "../../components/guest/Footer";

const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "TBA";
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(date);
  } catch (e) {
    return "TBA";
  }
};

const CheckInPage: React.FC = () => {
  const { currentJamaah, selectedPaket, currentInvoice } = useBookingStore();
  const navigate = useNavigate();

  if (!currentJamaah || !selectedPaket) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">
        <QrCode size={64} className="text-gray-200 mb-4" />
        <h2 className="text-xl font-bold mb-2">Tiket Tidak Ditemukan</h2>
        <p className="text-gray-500 mb-8">Silakan selesaikan pendaftaran dan pembayaran terlebih dahulu.</p>
        <button 
          onClick={() => navigate("/jadwal-bus")}
          className="bg-[#8B1E3F] text-white px-8 py-4 rounded-2xl font-bold"
        >
          Lihat Jadwal
        </button>
      </div>
    );
  }

  // ✅ QR Token hanya valid jika disetujui (approved) oleh admin DAN invoice fully_paid
  const invoiceStatus = currentInvoice?.status || currentJamaah.invoice?.status || (currentJamaah as any).payment_status;
  const isFullyPaid = invoiceStatus === "fully_paid";
  const isApprovedStatus = currentJamaah.status && ["registered", "active", "departed", "returned"].includes(currentJamaah.status.toLowerCase());
  const hasValidQrToken = currentJamaah.qr_token && currentJamaah.qr_token !== "PENDING" && isApprovedStatus && isFullyPaid;
  // Deteksi has_visa_only dari paket — sembunyikan info bus/kursi jika iya
  const isVisaOnly = (selectedPaket as any).has_visa_only === true;

  return (
    <div className="min-h-screen bg-[#8B1E3F] pb-20">
      {/* Header */}
      <div className="px-6 pt-12 pb-6 flex items-center justify-between">
        <span
          role="button"
          onClick={() => navigate("/")}
          className="p-2 -ml-2 text-white/80 hover:bg-white/10 rounded-full transition-colors cursor-pointer flex items-center justify-center"
        >
          <ChevronLeft size={24} />
        </span>
        <h1 className="text-xl font-bold text-white">E-Ticket & Check-in</h1>
        <button className="p-2 text-white/80">
          <Share2 size={20} />
        </button>
      </div>

      <div className="px-6 space-y-6 max-w-md mx-auto">
        {/* Ticket Card */}
        <div className="bg-white rounded-[40px] overflow-hidden shadow-2xl">
          {/* Ticket Top: Info */}
          <div className="p-8 space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Nama Penumpang</p>
                <h2 className="text-xl font-bold text-[#111]">{currentJamaah.full_name}</h2>
              </div>
              <div className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                Confirmed
              </div>
            </div>

            <div className="grid grid-cols-2 gap-y-6">
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Keberangkatan</p>
                <div className="flex items-center gap-2">
                   <Calendar size={14} className="text-[#8B1E3F]" />
                   <span className="text-sm font-bold text-[#111]">
                     {formatDate(selectedPaket.departure_date)}
                   </span>
                </div>
              </div>
              {/* Sembunyikan nomor bus jika has_visa_only atau null */}
              {!isVisaOnly && currentJamaah.bus && (
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Nomor Bus</p>
                  <div className="flex items-center gap-2">
                     <Bus size={14} className="text-[#8B1E3F]" />
                     <span className="text-sm font-bold text-[#111]">Bus {currentJamaah.bus.bus_number}</span>
                  </div>
                </div>
              )}
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Grup</p>
                <div className="flex items-center gap-2">
                   <MapPin size={14} className="text-[#8B1E3F]" />
                   <span className="text-sm font-bold text-[#111] truncate">{selectedPaket.group}</span>
                </div>
              </div>
              {/* Sembunyikan nomor kursi jika has_visa_only atau null */}
              {!isVisaOnly && currentJamaah.seat_number && (
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Kursi</p>
                  <div className="flex items-center gap-2">
                     <User size={14} className="text-[#8B1E3F]" />
                     <span className="text-sm font-bold text-[#111]">{currentJamaah.seat_number}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Ticket Divider */}
          <div className="relative h-6 flex items-center">
            <div className="absolute left-0 -translate-x-3 w-6 h-6 rounded-full bg-[#8B1E3F]" />
            <div className="w-full border-t-2 border-dashed border-gray-100 mx-4" />
            <div className="absolute right-0 translate-x-3 w-6 h-6 rounded-full bg-[#8B1E3F]" />
          </div>

          {/* Ticket Bottom: QR Code */}
          <div className="p-8 pt-4 pb-12 text-center space-y-6">
            {hasValidQrToken ? (
              <div className="bg-gray-50 p-6 rounded-[32px] inline-block shadow-inner">
                 <div className="w-48 h-48 bg-white flex items-center justify-center rounded-2xl border-2 border-gray-100 overflow-hidden">
                   <img 
                     src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${currentJamaah.qr_token}`}
                     alt="Ticket QR"
                     className="w-full h-full p-2"
                   />
                 </div>
                 <p className="mt-4 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                   Token: {currentJamaah.qr_token}
                 </p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-100 rounded-[24px] p-6 flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-500 flex items-center justify-center">
                  <Clock size={28} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-black text-amber-800">QR Ticket Belum Tersedia</p>
                  <p className="text-[10px] text-amber-600/80 mt-1 leading-relaxed">
                    {currentJamaah.status === "pending_approval"
                      ? "Pendaftaran Anda sedang menunggu persetujuan (approval) oleh admin."
                      : "Tiket QR akan aktif setelah pendaftaran disetujui admin dan pembayaran lunas."}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-amber-200/50 px-3 py-1.5 rounded-full">
                  <AlertCircle size={12} className="text-amber-600" />
                  <span className="text-[10px] font-black text-amber-700 uppercase tracking-wider">Menunggu Konfirmasi Pembayaran</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-bold text-[#111]">Tunjukkan Saat Check-in</h3>
              <p className="text-xs text-gray-500 max-w-[200px] mx-auto leading-relaxed">
                Gunakan kode QR ini untuk verifikasi saat menaiki bus di titik kumpul.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-5 rounded-[24px] flex items-center justify-center gap-3 transition-all backdrop-blur-sm border border-white/10">
            <Download size={20} />
            Simpan Tiket
          </button>
        </div>

        {/* Information Box */}
        <div className="bg-blue-500/10 border border-blue-500/20 p-5 rounded-[24px] flex gap-4">
          <Info size={20} className="text-blue-400 shrink-0" />
          <p className="text-xs text-blue-100/80 leading-relaxed">
            Punya kendala? Hubungi tim lapangan kami di lokasi keberangkatan atau via WhatsApp Customer Service.
          </p>
        </div>
      </div>

      {/* --- FOOTER --- */}
      <Footer className="mt-16" />
    </div>
  );
};

export default CheckInPage;
