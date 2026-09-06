import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  ArrowRight,
  MessageCircle,
  Home,
  QrCode,
  RefreshCw,
  AlertCircle,
  WifiOff,
} from "lucide-react";
import usePaymentStore from "../../stores/paymentStore";
import { useBookingStore } from "../../stores/bookingStore";

// ─── Polling Config ───────────────────────────────────────────────────────────
const POLL_INTERVAL_MS = 5_000;  // 5 detik
const MAX_POLL_ATTEMPTS = 36;    // 36 × 5s = 3 menit maksimal

const PaymentStatusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resetBooking } = useBookingStore();
  const { getQRISStatus } = usePaymentStore();

  const phId = searchParams.get("ph_id");
  const method = searchParams.get("method"); // "transfer" | "cash" | "bayar_di_tempat"
  const invoiceNumber = searchParams.get("invoice");

  const [status, setStatus] = useState<"pending" | "success" | "failed" | "expired">("pending");
  const [pollingExhausted, setPollingExhausted] = useState(false);
  const [isManualChecking, setIsManualChecking] = useState(false);
  const [pollCount, setPollCount] = useState(0);

  // ─── Refs for cleanup ─────────────────────────────────────────────────────
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const attemptsRef = useRef(0);
  const isActiveRef = useRef(true); // Guard untuk komponen sudah unmount

  // ─── Core Poll Function ───────────────────────────────────────────────────
  const doPoll = useCallback(async () => {
    if (!isActiveRef.current || !phId) return;

    // Buat AbortController baru untuk request ini
    abortRef.current = new AbortController();

    try {
      const response = await getQRISStatus(Number(phId));

      if (!isActiveRef.current) return; // Komponen sudah unmount saat request jalan

      if (response) {
        const newStatus = response.status;
        setStatus(newStatus);
        attemptsRef.current += 1;
        setPollCount(attemptsRef.current);

        // Hentikan polling jika status sudah final
        if (newStatus === "success" || newStatus === "failed" || newStatus === "expired") {
          return;
        }
      }
    } catch (err: any) {
      if (!isActiveRef.current) return;
      // Jika error karena abort, tidak perlu rekursif lagi
      if (err?.name === "AbortError") return;
      console.error("Status check error", err);
    }

    // Cek apakah sudah mencapai limit
    attemptsRef.current += 1;
    setPollCount(attemptsRef.current);

    if (attemptsRef.current >= MAX_POLL_ATTEMPTS) {
      setPollingExhausted(true);
      return; // ✅ STOP — tidak rekursif lagi
    }

    // Jadwalkan poll berikutnya
    if (isActiveRef.current) {
      timeoutRef.current = setTimeout(doPoll, POLL_INTERVAL_MS);
    }
  }, [phId, getQRISStatus]);

  // ─── Kick-off Polling ─────────────────────────────────────────────────────
  useEffect(() => {
    if (method === "transfer" || method === "cash" || method === "bayar_di_tempat") {
      setStatus("pending");
      return;
    }
    if (!phId) {
      navigate("/jadwal-bus");
      return;
    }

    isActiveRef.current = true;
    attemptsRef.current = 0;
    setPollingExhausted(false);

    // Kick off dengan delay kecil agar DOM mount stabil
    timeoutRef.current = setTimeout(doPoll, 1000);

    return () => {
      // ✅ Cleanup: batalkan timeout dan in-flight request
      isActiveRef.current = false;
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [phId, method, navigate, doPoll]);

  // ─── Manual Re-check ──────────────────────────────────────────────────────
  const handleManualCheck = async () => {
    if (!phId || isManualChecking) return;
    setIsManualChecking(true);
    setPollingExhausted(false);
    attemptsRef.current = 0;
    try {
      const response = await getQRISStatus(Number(phId));
      if (response) setStatus(response.status);
    } catch (err) {
      console.error("Manual status check error", err);
    } finally {
      setIsManualChecking(false);
      // Jika masih pending, restart polling dari awal
      if (status === "pending") {
        timeoutRef.current = setTimeout(doPoll, POLL_INTERVAL_MS);
      }
    }
  };

  const handleFinish = () => {
    resetBooking();
    navigate("/");
  };

  // ─── Progress Bar (visual indicator polling) ──────────────────────────────
  const pollProgress = Math.min((pollCount / MAX_POLL_ATTEMPTS) * 100, 100);

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center">

      {/* ── PENDING STATE ── */}
      {status === "pending" && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500 w-full max-w-sm">
          <div className="w-24 h-24 rounded-[32px] flex items-center justify-center mx-auto">
            {method === "cash" || method === "bayar_di_tempat" ? (
              <div className="w-24 h-24 rounded-[32px] bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 size={48} />
              </div>
            ) : method === "transfer" ? (
              <div className="w-24 h-24 rounded-[32px] bg-orange-50 text-orange-500 flex items-center justify-center">
                <Clock size={48} />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-[32px] bg-orange-50 text-orange-500 flex items-center justify-center">
                <Loader2 size={48} className="animate-spin" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#111]">
              {method === "cash" || method === "bayar_di_tempat"
                ? "Pendaftaran Berhasil!"
                : method === "transfer"
                ? "Menunggu Verifikasi Pembayaran"
                : "Menunggu Pembayaran"}
            </h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm leading-relaxed">
              {method === "cash" || method === "bayar_di_tempat"
                ? "Pilihan Bayar di Tempat Anda telah berhasil dicatat. Silakan lakukan pembayaran tunai saat keberangkatan dengan menunjukkan nomor invoice Anda."
                : method === "transfer"
                ? "Bukti transfer Anda telah berhasil dikirim dan sedang diverifikasi oleh admin. Kami akan memberitahu Anda via WhatsApp setelah diverifikasi."
                : "Silakan selesaikan pembayaran di aplikasi mobile banking Anda."}
            </p>
          </div>

          {/* Invoice Number Box */}
          {invoiceNumber && (
            <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 text-center space-y-1">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">
                Nomor Invoice
              </span>
              <span className="text-base font-black text-gray-900 font-mono tracking-wider">
                {invoiceNumber}
              </span>
            </div>
          )}

          {/* Action buttons for manual transfer and cash */}
          {(method === "transfer" || method === "cash" || method === "bayar_di_tempat") && (
            <div className="pt-2 space-y-3 w-full">
              <a
                href={`https://wa.me/628123456789?text=${encodeURIComponent(
                  `Halo Admin, saya sudah menyelesaikan pendaftaran paket dengan nomor invoice ${invoiceNumber || ""}. Mohon bantuan konfirmasinya.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2.5 w-full bg-[#25D366] text-white p-4 rounded-2xl font-bold shadow-md shadow-green-900/10 transition-all hover:bg-[#1fb85e] active:scale-[0.98] text-sm"
              >
                <MessageCircle size={18} />
                Konfirmasi via WhatsApp
              </a>
              <button
                onClick={handleFinish}
                className="flex items-center justify-center gap-2 w-full text-gray-500 font-bold py-3 hover:text-[#111] transition-colors text-sm"
              >
                <Home size={18} />
                Kembali ke Beranda
              </button>
            </div>
          )}

          {/* Polling progress indicator for QRIS / Gateway */}
          {method !== "transfer" && method !== "cash" && method !== "bayar_di_tempat" && !pollingExhausted && (
            <div className="space-y-2">
              <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-1.5 bg-orange-400 rounded-full transition-all duration-500"
                  style={{ width: `${pollProgress}%` }}
                />
              </div>
              <p className="text-[10px] text-gray-400 font-bold">
                Memeriksa status... ({pollCount}/{MAX_POLL_ATTEMPTS})
              </p>
            </div>
          )}

          {/* ✅ Polling Exhausted — Render Manual Check Button */}
          {pollingExhausted && (
            <div className="bg-amber-50 border border-amber-100 rounded-[24px] p-5 space-y-4 animate-in fade-in duration-300">
              <div className="flex items-center justify-center gap-2 text-amber-600">
                <WifiOff size={18} />
                <p className="text-sm font-bold">Batas pemeriksaan otomatis tercapai</p>
              </div>
              <p className="text-xs text-amber-700/80 leading-relaxed">
                Status pembayaran belum dikonfirmasi setelah 3 menit. Klik tombol di bawah untuk memperbarui secara manual.
              </p>
              <button
                onClick={handleManualCheck}
                disabled={isManualChecking}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                {isManualChecking ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <>
                    <RefreshCw size={18} />
                    Cek Status Pembayaran
                  </>
                )}
              </button>
            </div>
          )}

          {/* Contact Admin fallback for gateway */}
          {method !== "transfer" && method !== "cash" && method !== "bayar_di_tempat" && (
            <a
              href="https://wa.me/628123456789"
              className="inline-flex items-center justify-center gap-2 text-sm text-gray-400 font-bold hover:text-[#25D366] transition-colors"
            >
              <MessageCircle size={16} />
              Sudah bayar tapi status belum berubah?
            </a>
          )}
        </div>
      )}

      {/* ── SUCCESS STATE ── */}
      {status === "success" && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500 w-full max-w-sm">
          <div className="w-24 h-24 rounded-[32px] bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#111]">Pembayaran Berhasil!</h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm">
              Selamat! Pembayaran Anda telah kami terima. Detail keberangkatan dan tiket QR telah dikirim ke WhatsApp Anda.
            </p>
          </div>

          <div className="pt-4 space-y-3 w-full">
            {/* QR check-in hanya aktif jika sudah fully paid — diarahkan ke CheckInPage  */}
            <Link
              to="/check-in"
              className="flex items-center justify-between w-full bg-[#8B1E3F] text-white p-5 rounded-[28px] font-bold shadow-xl shadow-rose-900/10 transition-all hover:bg-[#7a1835] active:scale-[0.98]"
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

      {/* ── FAILED STATE ── */}
      {status === "failed" && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500 w-full max-w-sm">
          <div className="w-24 h-24 rounded-[32px] bg-red-50 text-red-500 flex items-center justify-center mx-auto">
            <XCircle size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#111]">Pembayaran Gagal</h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm">
              Maaf, terjadi kendala saat memproses pembayaran Anda. Silakan hubungi admin kami.
            </p>
          </div>
          <div className="pt-2 space-y-3 w-full">
            <a
              href="https://wa.me/628123456789"
              className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white p-5 rounded-[28px] font-bold shadow-xl shadow-green-900/10 transition-all hover:bg-[#1fb85e] active:scale-[0.98]"
            >
              <MessageCircle size={20} />
              Hubungi WhatsApp Admin
            </a>
            <button
              onClick={() => navigate("/jadwal-bus")}
              className="flex items-center justify-center gap-2 w-full text-gray-400 font-bold py-4 hover:text-[#111] transition-colors"
            >
              <Home size={18} />
              Kembali ke Jadwal Bus
            </button>
          </div>
        </div>
      )}

      {/* ── EXPIRED STATE ── */}
      {status === "expired" && (
        <div className="space-y-6 animate-in fade-in zoom-in duration-500 w-full max-w-sm">
          <div className="w-24 h-24 rounded-[32px] bg-gray-50 text-gray-400 flex items-center justify-center mx-auto">
            <AlertCircle size={48} />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#111]">Sesi Pembayaran Kedaluwarsa</h2>
            <p className="text-gray-500 max-w-xs mx-auto text-sm">
              Waktu pembayaran habis. Silakan mulai ulang proses pembayaran dengan menggunakan nomor invoice yang sama.
            </p>
          </div>
          <div className="pt-2 space-y-3 w-full">
            <a
              href="https://wa.me/628123456789"
              className="flex items-center justify-center gap-3 w-full bg-[#25D366] text-white p-5 rounded-[28px] font-bold shadow-xl shadow-green-900/10"
            >
              <MessageCircle size={20} />
              Hubungi WhatsApp Admin
            </a>
            <button
              onClick={() => navigate("/")}
              className="flex items-center justify-center gap-2 w-full text-gray-400 font-bold py-4 hover:text-[#111] transition-colors"
            >
              <Home size={18} />
              Kembali ke Beranda
            </button>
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
